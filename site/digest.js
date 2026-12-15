/* global lucide */
(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const routes = window.AgentHubRoutes;
  const asset = file => window.AgentHubRoutes?.asset(file) || file;
  const isTopicalGroup = id => ['group-6', 'group-7', 'group-8', 'group-10', 'group-11'].includes(String(id || ''));
  const scriptLoads = new Map();
  function loadLazyScript(name, version) {
    if (!scriptLoads.has(name)) {
      scriptLoads.set(name, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = asset(`${name}${version ? `?v=${version}` : ''}`);
        script.onload = () => resolve();
        script.onerror = () => { scriptLoads.delete(name); script.remove(); reject(new Error(`${name} unavailable`)); };
        document.head.append(script);
      }));
    }
    return scriptLoads.get(name);
  }
  const msgIcon = '<svg class="discussion-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/></svg>';
  const rightIcon = '<svg class="discussion-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  function resourceKind(resource) {
    if (window.AgentHubDiscussion?.resourceKind) return window.AgentHubDiscussion.resourceKind(resource);
    let host = '';
    try { host = new URL(resource.url).hostname.replace(/^www\./, ''); } catch {}
    if (host === 'github.com') return 'code';
    if (host === 'arxiv.org') return 'paper';
    return { paper: 'paper', arxiv: 'paper', article: 'article', wechat: 'article', official: 'article', code: 'code',
      github: 'code', repo: 'code', demo: 'demo', discussion: 'messages' }[resource.kind] || 'link';
  }
  const readMoreIcon = '<svg class="discussion-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>';
  function discussionTrigger(messagesOrMeta, index, hasTldr = false) {
    if (window.AgentHubDiscussion?.trigger && !hasTldr) return window.AgentHubDiscussion.trigger(messagesOrMeta, index);
    const count = Array.isArray(messagesOrMeta) ? messagesOrMeta.length : messagesOrMeta.count;
    const speakers = Array.isArray(messagesOrMeta) ? new Set(messagesOrMeta.map(m => m.speaker)).size : messagesOrMeta.speakers;
    const label = hasTldr ? '展开全文' : '原始讨论';
    return `<button type="button" class="discussion-trigger${hasTldr ? ' is-detail-trigger' : ''}" id="discussion-${index + 1}" data-discussion-index="${index}" aria-haspopup="dialog" aria-label="查看原始讨论，${count} 条消息，${speakers} 位群友">${msgIcon}<span class="discussion-trigger-label">${label}</span><span class="discussion-trigger-meta">${count} 条 · ${speakers} 人</span>${rightIcon}</button>`;
  }
  function externalTrigger(story, index) {
    const srcCount = Array.isArray(story.sources) ? story.sources.length : 0;
    const linkCount = Array.isArray(story.resources) ? story.resources.length : 0;
    const meta = srcCount ? `${srcCount} 篇一手来源` : linkCount ? `${linkCount} 个来源` : '深度详读';
    return `<button type="button" class="discussion-trigger is-detail-trigger is-external-trigger" id="discussion-${index + 1}" data-discussion-index="${index}" aria-haspopup="dialog" aria-label="展开详读，${esc(story.title)}">${readMoreIcon}<span class="discussion-trigger-label">展开详读与来源</span><span class="discussion-trigger-meta">${esc(meta)}</span>${rightIcon}</button>`;
  }
  function storyPoints(story, index, external) {
    if (!Array.isArray(story.points) || !story.points.length) return '';
    return `<ul class="brief-points" aria-label="核心要点">${story.points.map(point => {
      const text = typeof point === 'string' ? point : point?.text;
      if (!text) return '';
      const refs = !external && Array.isArray(point?.refs) && hasDiscussion(story) ? point.refs : [];
      const chips = refs.slice(0, 3).map(ref =>
        `<button type="button" class="brief-cite-chip" data-discussion-index="${index}" data-cite-index="${ref}" title="跳到原讨论第 ${ref} 条">↗ #${ref}</button>`
      ).join('');
      return `<li><span class="brief-point-text">${esc(text)}</span>${chips ? `<span class="brief-cite-list">${chips}</span>` : ''}</li>`;
    }).join('')}</ul>`;
  }
  function storyResources(story) {
    const icons = { paper: 'file-text', article: 'book-open', code: 'code-xml', demo: 'play', discussion: 'messages-square' };
    const lucideNames = { ...icons, messages: 'messages-square', link: 'link' };
    const seen = new Set();
    const links = (Array.isArray(story.resources) ? story.resources : []).flatMap(resource => {
      try {
        const url = new URL(resource.url);
        const publicDiscussionQuery = url.hostname === 'news.ycombinator.com' &&
          url.pathname === '/item' && /^\?id=\d+$/.test(url.search);
        if (url.protocol !== 'https:' || url.username || url.password ||
            (url.search && !publicDiscussionQuery) ||
            !icons[resource.kind] || typeof resource.label !== 'string' || !resource.label.trim() ||
            seen.has(url.href)) return [];
        seen.add(url.href);
        return [{ ...resource, url: url.href }];
      } catch { return []; }
    });
    if (!links.length) return '';
    return `<ul class="brief-resources" aria-label="相关资料">${links.map(resource =>
      `<li><a href="${esc(resource.url)}" target="_blank" rel="noopener noreferrer">
        <span class="resource-icon"><i data-lucide="${lucideNames[resourceKind(resource)]}"></i></span><span class="resource-copy"><span class="resource-label">${esc(resource.label)}</span> <span class="resource-address">${esc(new URL(resource.url).hostname.replace(/^www\./, ''))}</span></span>
        <i class="resource-external" data-lucide="arrow-up-right"></i>
      </a></li>`).join('')}</ul>`;
  }
  function briefText(story) {
    const text = String(story.text ?? '');
    const candidates = [...new Set(Array.isArray(story.emphasis) ? story.emphasis : [])]
      .filter(phrase => typeof phrase === 'string' && phrase.length >= 2 && phrase.trim() === phrase &&
        !/\n\s*\n/.test(phrase) && text.indexOf(phrase) === text.lastIndexOf(phrase))
      .map(phrase => ({ start: text.indexOf(phrase), length: phrase.length }))
      .filter(r => r.start >= 0).sort((a, b) => a.start - b.start);
    const ranges = candidates.filter((r, i) => !candidates.slice(0, i).some(previous =>
      previous.start + previous.length > r.start));
    if (ranges.reduce((sum, r) => sum + r.length, 0) * 10 > text.length * 3) return esc(text);
    let end = 0, html = '';
    for (const range of ranges) {
      if (range.start < end) continue;
      html += esc(text.slice(end, range.start));
      end = range.start + range.length;
      html += `<strong class="brief-emphasis">${esc(text.slice(range.start, end))}</strong>`;
    }
    return html + esc(text.slice(end));
  }
  const hasDiscussion = story => Boolean(story?.discussion?.length || story?.discussionMeta?.count);
  const discussionLoads = new Map();
  function loadIssueDiscussions(issue) {
    const cache = window.AGENT_HUB_DISCUSSIONS || (window.AGENT_HUB_DISCUSSIONS = {});
    if (cache[issue.date]) return Promise.resolve(cache[issue.date]);
    if (!issue.discussionVersion) return Promise.resolve(null);
    if (!discussionLoads.has(issue.date)) {
      discussionLoads.set(issue.date, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = asset(`issues/${issue.date}.discussions.js?v=${issue.discussionVersion}`);
        script.onload = () => resolve(cache[issue.date] || null);
        script.onerror = () => { discussionLoads.delete(issue.date); script.remove(); reject(new Error('Discussions unavailable')); };
        document.head.append(script);
      }));
    }
    return discussionLoads.get(issue.date);
  }
  let pageIndex = 0;
  // Index entries carry a precomputed flag until their issue script has loaded (build.mjs).
  const hasContent = page => typeof page?.hasContent === 'boolean' ? page.hasContent
    : [page?.stories, page?.papers, page?.id === 'external' ? page.trends : []]
      .some(items => items?.some(entry => typeof entry.text === 'string' && entry.text.trim()));
  window.digestPageHasContent = hasContent;
  let topicObserver;
  window.renderDigest = (issue, navigate, archive, pageId, mode = 'digest') => {
    const weekly = mode === 'weekly';
    if (!weekly) {
      const readablePages = issue.pages.filter(hasContent);
      issue = {
        ...issue,
        pages: readablePages.length ? readablePages : issue.pages.slice(0, 1),
      };
    }
    const availablePages = issue.pages.flatMap((page, index) => hasContent(page) ? [index] : []);
    const isOverview = !weekly && pageId === 'overview' && availablePages.length > 0;
    pageIndex = isOverview ? -1 : Math.max(0, issue.pages.findIndex(page => page.id === pageId));
    const page = isOverview ? { id: 'overview', label: '总览', section: '本日全版总览' } : issue.pages[pageIndex] || { id: pageId || 'group-1', label: '本版', stories: [] };
    const external = page.id === 'external';
    const stories = page.stories?.filter(story => typeof story.text === 'string' && story.text.trim()) || [];
    const papers = page.papers?.filter(paper => typeof paper.text === 'string' && paper.text.trim()) || [];
    const noteParts = String(page.note || '').split(' · ')
      .filter(part => !['当日本地记录', '无本地可读记录'].includes(part.trim()));
    const note = noteParts.some(part => part.trim() && part.trim() !== issue.date) ? noteParts.join(' · ') : '';
    const activity = archive.activity;
    const groupActivity = activity?.groups.find(g => g.id === page.id);
    const daily = groupActivity?.daily[issue.date];
    const avatar = member => activity?.avatars?.[member.key]
      ? `<img src="${esc(asset(activity.avatars[member.key]))}${archive.avatarVersion ? `?v=${esc(archive.avatarVersion)}` : ''}" alt="第 ${esc(member.rank)} 名成员头像" width="28" height="28" loading="lazy" decoding="async">`
      : '<span class="avatar-missing" aria-label="头像未获取"><i data-lucide="user-round"></i></span>';
    const main = document.querySelector('#reading');
    const rankingHref = routes?.href
      ? routes.href('rank', 'week', external || isOverview ? undefined : page.id)
      : `#/rank/week/${external || isOverview ? '' : `${encodeURIComponent(page.id)}/`}`;
    const loc = typeof location !== 'undefined' ? location : window.location || { protocol: 'http:', pathname: '', search: '' };
    const pageHref = (targetPage, anchor = '') => routes?.href && loc.protocol !== 'file:'
      ? `${routes.href(mode, issue.id, targetPage)}${loc.search || ''}${anchor}`
      : `${loc.pathname || ''}${loc.search || ''}#${mode}/${encodeURIComponent(issue.id)}/${encodeURIComponent(targetPage)}${anchor}`;

    let overviewBody = '';
    let overviewDeck = '';
    if (isOverview) {
      const groupPages = issue.pages.filter(p => p.id.startsWith('group-') && hasContent(p));
      const mainGroupPages = groupPages.filter(p => !isTopicalGroup(p.id));
      const topicalGroupPages = groupPages.filter(p => isTopicalGroup(p.id));
      const externalPage = issue.pages.find(p => p.id === 'external' && hasContent(p));
      const totalGroupTopics = groupPages.reduce((sum, p) =>
        sum + (p.stories?.filter(s => typeof s.text === 'string' && s.text.trim()).length || 0), 0);
      const externalStories = externalPage?.stories?.filter(s => typeof s.text === 'string' && s.text.trim()) || [];
      const externalPapers = externalPage?.papers?.filter(p => typeof p.text === 'string' && p.text.trim()) || [];
      const externalCount = externalStories.length + externalPapers.length;
      overviewDeck = [
        groupPages.length ? `${groupPages.map(p => p.label).join(' · ')} 共 ${totalGroupTopics} 个话题` : '',
        externalCount ? `外部资讯 ${externalCount} 条${externalPage?.trends?.length ? ` · ${externalPage.trends.length} 条动向` : ''}` : '',
      ].filter(Boolean).join(' · ');
      const renderGroupCard = p => {
        const pStories = p.stories?.filter(s => typeof s.text === 'string' && s.text.trim()) || [];
        return `<article class="daily-overview-card${isTopicalGroup(p.id) ? ' is-topical' : ''}" data-overview-page="${esc(p.id)}">
          <div class="daily-overview-top">
            <div class="daily-overview-meta">
              <a class="daily-overview-badge" href="${esc(pageHref(p.id))}" data-overview-target="${esc(p.id)}">${esc(p.label)}</a>
              <span class="daily-overview-count">${pStories.length} 个话题</span>
            </div>
          </div>
          <h2><a href="${esc(pageHref(p.id))}" data-overview-target="${esc(p.id)}">${esc(p.heading || p.label)}</a></h2>
          ${p.theme ? `<p class="daily-overview-theme">${esc(p.theme)}</p>` : ''}
          <ol class="daily-overview-topics" aria-label="${esc(p.label)}话题列表">${pStories.map((s, idx) =>
            `<li><a href="${esc(pageHref(p.id, `#topic-${idx + 1}`))}" data-overview-target="${esc(p.id)}" data-overview-topic="topic-${idx + 1}"><span class="overview-topic-num">${String(idx + 1).padStart(2, '0')}</span><span class="overview-topic-title">${esc(s.title)}</span>${s.category ? `<span class="overview-topic-cat">${esc(s.category)}</span>` : ''}</a></li>`).join('')}</ol>
          <a class="daily-overview-enter" href="${esc(pageHref(p.id))}" data-overview-target="${esc(p.id)}">阅读${esc(p.label)}全文 (${pStories.length}) <span aria-hidden="true">→</span></a>
        </article>`;
      };
      const externalCard = externalPage ? `<article class="daily-overview-card daily-overview-external" data-overview-page="external">
        <div class="daily-overview-top">
          <div class="daily-overview-meta">
            <a class="daily-overview-badge" href="${esc(pageHref('external'))}" data-overview-target="external">${esc(externalPage.label)}</a>
            <span class="daily-overview-count">${externalCount} 条资讯${externalPage.trends?.length ? ` · ${externalPage.trends.length} 条动向` : ''}</span>
          </div>
        </div>
        <h2><a href="${esc(pageHref('external'))}" data-overview-target="external">${esc(externalPage.heading || externalPage.label)}</a></h2>
        ${externalPage.theme ? `<p class="daily-overview-theme">${esc(externalPage.theme)}</p>` : ''}
        <ol class="daily-overview-topics daily-overview-external-list" aria-label="外部资讯列表">${(externalStories.length ? externalStories : externalPapers).map((s, idx) =>
          `<li><a href="${esc(pageHref('external', externalStories.length ? `#topic-${idx + 1}` : ''))}" data-overview-target="external"${externalStories.length ? ` data-overview-topic="topic-${idx + 1}"` : ''}><span class="overview-topic-num">${String(idx + 1).padStart(2, '0')}</span><span class="overview-topic-title">${esc(s.title)}</span></a></li>`).join('')}</ol>
        ${externalPage.trends?.length ? `<div class="daily-overview-trends" aria-label="动向观察概览"><span class="overview-trends-label">动向观察</span><div class="overview-trends-items">${externalPage.trends.map(t => `<span class="overview-trend-chip">${esc(t.title)}</span>`).join('')}</div></div>` : ''}
        <a class="daily-overview-enter" href="${esc(pageHref('external'))}" data-overview-target="external">阅读外部资讯全文 (${externalCount}) <span aria-hidden="true">→</span></a>
      </article>` : '';
      const front = window.DailyFront?.render(groupPages, externalCard, pageHref, esc, issue.desk, externalPage);
      overviewBody = `${front || ''}<div class="daily-overview-grid" aria-label="本日各版概览">
        ${mainGroupPages.map(renderGroupCard).join('')}
        ${topicalGroupPages.map(renderGroupCard).join('')}
        ${front ? '' : externalCard}
      </div>`;
    }

    const firstReadableId = issue.pages[availablePages[0]]?.id || issue.pages[0]?.id;
    const totalCount = availablePages.reduce((sum, idx) => {
      const sec = issue.pages[idx];
      return sum + (sec.stories?.filter(s => typeof s.text === 'string' && s.text.trim()).length || 0) +
        (sec.papers?.filter(p => typeof p.text === 'string' && p.text.trim()).length || 0);
    }, 0);
    const relaySequence = [
      ...(!weekly && availablePages.length > 1 ? [{ id: 'overview', label: '总览', title: `${issue.date.replaceAll('-', '.')} 各群与外部资讯总览`, count: `${availablePages.length} 个版面` }] : []),
      ...availablePages.map(idx => {
        const sec = issue.pages[idx];
        const secStories = sec.stories?.filter(s => typeof s.text === 'string' && s.text.trim()) || [];
        const secPapers = sec.papers?.filter(p => typeof p.text === 'string' && p.text.trim()) || [];
        const count = sec.id === 'external' ? `${secStories.length + secPapers.length} 条资讯` : `${secStories.length} 个话题`;
        return { id: sec.id, label: sec.label, title: sec.heading || sec.label, count };
      }),
    ];
    const relayIndex = relaySequence.findIndex(item => item.id === page.id);
    const prevRelay = relaySequence.length > 1 && relayIndex >= 0 ? relaySequence[(relayIndex - 1 + relaySequence.length) % relaySequence.length] : null;
    const nextRelay = relaySequence.length > 1 && relayIndex >= 0 ? relaySequence[(relayIndex + 1) % relaySequence.length] : null;
    const relayNav = prevRelay && nextRelay ? `<nav class="section-relay" aria-label="相邻版面切换">
      <a class="relay-card is-prev" href="${esc(pageHref(prevRelay.id))}" data-overview-target="${esc(prevRelay.id)}" data-relay="prev"><span class="relay-dir">← 上一版 · ${esc(prevRelay.label)}（${esc(prevRelay.count)}）</span><strong class="relay-title">${esc(prevRelay.title)}</strong></a>
      <a class="relay-card is-next" href="${esc(pageHref(nextRelay.id))}" data-overview-target="${esc(nextRelay.id)}" data-relay="next"><span class="relay-dir">下一版 · ${esc(nextRelay.label)}（${esc(nextRelay.count)}） →</span><strong class="relay-title">${esc(nextRelay.title)}</strong></a>
    </nav>` : '';
    // Turning to the day before or after keeps the reader on the same group when that day has it.
    const days = weekly ? [] : (archive.digests || []).filter(entry => entry.pages.some(hasContent));
    const dayIndex = days.findIndex(entry => entry.date === issue.date);
    const dayLink = (entry, direction) => {
      if (!entry) return `<span class="day-link is-${direction} is-empty" aria-hidden="true"></span>`;
      const target = !isOverview && entry.pages.some(other => other.id === page.id && hasContent(other)) ? page.id : 'overview';
      const href = window.AgentHubRoutes?.href('digest', entry.date, target) || '';
      const date = esc(entry.date.replaceAll('-', '.'));
      return `<a class="day-link is-${direction}" href="${esc(href)}" data-jump="digest" data-id="${esc(entry.date)}" data-jump-page="${esc(target)}">` +
        (direction === 'prev' ? `<span class="day-dir">← 上一期</span><span class="day-date">${date}</span>` : `<span class="day-date">${date}</span><span class="day-dir">下一期 →</span>`) + '</a>';
    };
    const dayNav = dayIndex >= 0 && days.length > 1
      ? `<nav class="day-pager" aria-label="相邻日期">${dayLink(days[dayIndex - 1], 'prev')}${dayLink(days[dayIndex + 1], 'next')}</nav>` : '';
    const navGroup = p => p.id === 'external' ? 'meta' : isTopicalGroup(p.id) ? 'topical' : 'main';
    const switcherPages = availablePages.map(idx => issue.pages[idx]);
    const switcherMain = switcherPages.filter(sec => sec.id !== 'external' && !isTopicalGroup(sec.id));
    const switcherTopical = switcherPages.filter(sec => isTopicalGroup(sec.id));
    const switcherExternal = switcherPages.find(sec => sec.id === 'external');
    const switcherCard = (targetId, label, meta, title) =>
      `<a class="switcher-item" href="${esc(pageHref(targetId))}" data-overview-target="${esc(targetId)}" ${targetId === page.id ? 'aria-current="page"' : ''}>` +
      `<div class="switcher-item-top"><strong>${esc(label)}</strong><span>${esc(meta)}</span></div>` +
      (title ? `<p>${esc(title)}</p>` : '') +
      `</a>`;
    const switcherDialog = !weekly && availablePages.length > 1 ? `<dialog class="share section-switcher" id="section-switcher" aria-labelledby="switcher-title">
      <div class="switcher-header"><h2 id="switcher-title">全部版面速跳</h2><button type="button" class="switcher-close" id="close-switcher">关闭</button></div>
      <div class="switcher-body">
        <div class="switcher-group"><h3 class="switcher-group-title">全刊导览与资讯</h3><div class="switcher-grid">
          ${switcherCard('overview', '本日总览', `${availablePages.length} 个版面 · ${totalCount} 条`, '一页速览各群与外部资讯重点')}
          ${switcherExternal ? switcherCard('external', switcherExternal.label, `${(switcherExternal.stories?.length || 0) + (switcherExternal.papers?.length || 0)} 条资讯`, switcherExternal.heading || switcherExternal.label) : ''}
        </div></div>
        ${switcherMain.length ? `<div class="switcher-group"><h3 class="switcher-group-title">综合讨论群</h3><div class="switcher-grid">
          ${switcherMain.map(sec => switcherCard(sec.id, sec.label, `${sec.stories?.length || 0} 个话题`, sec.heading || sec.label)).join('')}
        </div></div>` : ''}
        ${switcherTopical.length ? `<div class="switcher-group"><h3 class="switcher-group-title">垂类专项群</h3><div class="switcher-grid">
          ${switcherTopical.map(sec => switcherCard(sec.id, sec.label, `${sec.stories?.length || 0} 个话题`, sec.heading || sec.label)).join('')}
        </div></div>` : ''}
      </div>
    </dialog>` : '';
    const hasTldr = !isOverview && !weekly && stories.some(s => typeof s.tldr === 'string' && s.tldr.trim());
    const hasReader = !isOverview && !weekly && stories.length > 0;
    const leadIndex = window.history?.state?.lead;
    const feature = hasReader && Number.isInteger(leadIndex) ? issue.desk?.features.filter(f=>f.art)[leadIndex] : null;
    const [leadPage,leadNumber] = feature?.refs[0] || [];
    const lead = leadPage===page.id && stories[leadNumber-1] ? feature : null;
    const readerLabel = external ? '外部资讯' : page.label;
    const tldrStrip = hasReader ? `<nav class="digest-tldr-strip${hasTldr ? ' has-tldr' : ''}" aria-label="本版速览目录">
      <div class="tldr-strip-head">
        ${availablePages.length>1 ? `<a class="reader-return" href="${esc(pageHref('overview'))}" data-overview-target="overview" aria-label="返回本日总览">← 总览</a>` : ''}
        <span class="tldr-strip-title">${esc(readerLabel)} · ${stories.length} ${external ? '条资讯' : '个话题'}</span>
        <label class="reader-picker">
          <span>${esc(readerLabel)} · <span data-topic-position>1</span>/${stories.length} ﹀</span>
          <select aria-label="跳转到本版话题">${stories.map((story, index) => `<option value="${index}">${index + 1}  ${esc(story.title)}</option>`).join('')}</select>
        </label>
        ${hasTldr ? `<div class="tldr-mode-switch" role="group" aria-label="阅读模式">
          <button type="button" class="tldr-mode-btn" data-view-mode="tldr" aria-pressed="true">速览</button>
          <button type="button" class="tldr-mode-btn" data-view-mode="full" aria-pressed="false">全文</button>
        </div>` : ''}
      </div>
      <ol class="tldr-strip-list">${stories.map((s, i) => `<li><a href="#topic-${i + 1}" data-topic-jump="topic-${i + 1}"><span class="tldr-strip-num">${String(i + 1).padStart(2, '0')}</span><span class="tldr-strip-text">${esc(s.title)}</span></a></li>`).join('')}</ol>
    </nav>` : '';
    main.innerHTML = `
      <nav class="group-nav" aria-label="本期版面" data-page-count="${issue.pages.length}">
        ${!weekly && availablePages.length > 1 ? `<a class="overview-pill" href="${esc(pageHref('overview'))}" ${isOverview ? 'aria-current="page"' : ''} title="查看本日各群与外部资讯总览">总览</a>` : ''}
        <div class="page-links" role="tablist" aria-label="群聊与外部资讯">${issue.pages.map((p, i) => `<button role="tab" id="group-${i}" data-nav-group="${navGroup(p)}" ${hasContent(p) ? '' : `disabled title="${esc(p.label)}暂无稿件" aria-label="${esc(p.label)}，暂无稿件"`} aria-selected="${!isOverview && i === pageIndex}" ${!isOverview && i === pageIndex ? 'aria-current="page"' : ''} aria-controls="digest-panel" tabindex="${!isOverview && i === pageIndex && hasContent(p) ? 0 : isOverview && i === availablePages[0] ? 0 : -1}" data-page="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(p.label)}</button>`).join('')}</div>
        <div class="group-tools">
          ${!weekly && availablePages.length > 1 ? `<button type="button" class="switcher-toggle" id="switcher-toggle" aria-haspopup="dialog" aria-controls="section-switcher" title="查看全部版面与主题"><i data-lucide="layout-grid"></i><span>版面</span></button>` : ''}
          <button type="button" class="save-image" aria-label="保存图片" aria-haspopup="dialog" aria-controls="share-dialog" title="把这一版保存为长图"><i data-lucide="image-down"></i><span>保存图片</span></button>
        </div>
      </nav>
      <section id="digest-panel" role="tabpanel"${isOverview ? ' aria-label="本日总览"' : ` aria-labelledby="group-${pageIndex}"`}>
        ${lead ? `<div class="front lead-reader">
          <div class="front-lead">
            <div class="front-copy">
              <div class="front-meta"><a href="${esc(pageHref('overview'))}" data-overview-target="overview">← 返回头版</a><span>／</span><b>${esc(lead.category)}</b>${esc(page.label)}原文</div>
              <h1>${esc(lead.title)}</h1>
            </div>
            ${lead.art==='tests'?window.DailyFront.scorecard():window.DailyFront.artwork(lead.art==='optics')}
          </div>
        </div>` : ''}
        ${isOverview ? `<header class="digest-heading is-overview-heading">
          <div class="overview-bar">
            <div class="overview-bar-main">
              <h1>本日全版导览</h1>
              <p class="digest-deck">${esc(overviewDeck)}</p>
            </div>
            <a class="overview-inline-switch" href="${esc(pageHref(firstReadableId))}" data-overview-target="${esc(firstReadableId)}">单群详读 →</a>
          </div>
        </header>` : `<header class="digest-heading">
          <div class="digest-heading-top">
            <p class="digest-kicker">${hasReader ? `<strong class="reader-name">${esc(readerLabel)}</strong>` : esc(page.section)}${!weekly && availablePages.length > 1 ? `<a class="overview-inline-switch" href="${esc(pageHref('overview'))}" data-overview-target="overview">本日总览 ↗</a>` : ''}</p>
            ${weekly ? `<a class="ranking-link" href="${esc(rankingHref)}" aria-label="打开${external ? '社区' : page.label}周榜">${external ? '社区周榜' : '本群周榜'}<i data-lucide="arrow-up-right"></i></a>` : ''}
            ${weekly || page.papers || external || (!daily && isTopicalGroup(page.id)) ? '' : `<div class="daily-ranking" aria-label="${esc(issue.date)} ${esc(page.label)}活跃榜" data-group="${esc(page.id)}">
              <span id="daily-ranking-title">本群活跃榜</span>
              ${daily?.leaders.length ? `<ol class="daily-leaders" aria-label="本群 Top 3">${daily.leaders.slice(0, 3).map(m => `<li><span class="rank-number">${m.rank}</span>${avatar(m)}</li>`).join('')}</ol>` : '<span class="daily-rank-empty">暂无数据</span>'}
            </div>`}
          </div>
          <h1>${esc(page.heading)}</h1>
          <p class="digest-deck">${esc(page.theme || '等待收录')}</p>
        </header>`}
        ${hasReader ? '<div class="reader-spread">' : ''}
        ${tldrStrip}
        ${isOverview ? overviewBody : stories.length ? `<section class="digest-stories${!external && !weekly ? ' discussion-stories' : ''}${hasTldr ? ' is-tldr-mode' : ''}" aria-label="${external ? '本期外部资讯' : '本期讨论观点'}">${stories.map((s, i) => {
          const storyHasTldr = Boolean(typeof s.tldr === 'string' && s.tldr.trim());
          const canOpenDetail = (!external && !weekly && hasDiscussion(s)) || (external && !weekly);
          return `<article class="brief${lead && i===leadNumber-1?' lead-story':''}${storyHasTldr ? ' has-tldr' : ''}" id="topic-${i + 1}">
          <div class="brief-copy"><header class="brief-title"><div class="brief-category"><span>${String(i + 1).padStart(2, '0')}</span>${esc(external ? s.sources?.[0]?.publisher || s.category : s.category)}</div>
          <h2>${canOpenDetail && hasTldr ? `<button type="button" class="brief-title-btn" data-discussion-index="${i}">${esc(s.title)}</button>` : esc(s.title)}</h2></header><div class="brief-body">
          ${storyHasTldr ? `<p class="brief-tldr"><span class="brief-tldr-tag">TL;DR</span>${esc(s.tldr)}</p>` : ''}
          ${storyPoints(s, i, external)}
          <div class="brief-full-text"><p>${briefText(s)}</p></div>
          ${s.takeaway ? `<p class="brief-takeaway"><span>讨论摘记</span>${esc(s.takeaway)}</p>` : ''}
          ${storyResources(s)}
          ${s.aiComment ? `<aside class="brief-comment" aria-label="Bot 锐评"><span class="brief-comment-label">Bot 锐评</span><p>${esc(s.aiComment)}</p></aside>` : ''}
          <div class="brief-actions">${!external && !weekly && hasDiscussion(s) ? discussionTrigger(s.discussion || s.discussionMeta, i, storyHasTldr) : external && !weekly ? externalTrigger(s, i) : ''}</div></div></div>
        </article>`;
        }).join('')}
        </section>
          ${hasReader ? '</div>' : ''}
          ${page.figure ? `<figure class="lead-figure" aria-labelledby="evidence-heading"><figcaption><h2 id="evidence-heading">论文依据</h2><a href="${esc(page.figure.url)}" target="_blank" rel="noopener noreferrer">${esc(page.figure.credit)}<i data-lucide="arrow-up-right"></i></a></figcaption><div class="evidence-body">${page.figure.src ? `<a href="${esc(page.figure.url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(page.figure.src)}" alt="${esc(page.figure.alt)}" width="4086" height="1930" loading="lazy" decoding="async"></a>` : `<p>${esc(page.figure.alt)}</p>`}<p class="evidence-note">${esc(page.figure.caption)}</p></div></figure>` : ''}
        ` : papers.length ? `<div class="paper-list">${papers.map((p, i) => `<article>
          <div class="brief-category"><span>${String(i + 1).padStart(2, '0')}</span>${esc(p.topic)}</div>
          <h2><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}<i data-lucide="arrow-up-right"></i></a></h2>
          <p>${esc(p.text)}</p><a class="paper-source" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">arXiv: ${esc(p.id)}<i data-lucide="arrow-up-right"></i></a>
        </article>`).join('')}</div>` : hasContent(page) ? '' : `<div class="digest-empty"><i data-lucide="newspaper"></i><h2>${esc(issue.date)} · ${esc(page.label || '本版')}暂无稿件</h2>${note ? `<p>${esc(note)}</p>` : ''}<span class="digest-empty-status">本期暂无可阅读的版面</span></div>`}
        ${!isOverview && external && page.trends?.length ? `<section class="external-trends" aria-labelledby="trends-heading"><h2 id="trends-heading">动向观察</h2><div>${page.trends.map(trend => `<article><h3>${esc(trend.title)}</h3><p>${esc(trend.text)}</p></article>`).join('')}</div></section>` : ''}
        ${!isOverview && note && hasContent(page) ? `<div class="digest-source">${esc(note)}</div>` : ''}
        ${relayNav}
        ${dayNav}
      </section>
      ${switcherDialog}`;
    if (isOverview) window.DailyFront?.bind(main, issue.desk);

    for (const image of main.querySelectorAll('.lead-figure img')) image.src = asset(image.getAttribute('src'));
    const storyMessages = index => {
      const story = stories[index];
      if (!story) return null;
      if (story.discussion?.length) return story.discussion;
      const loaded = window.AGENT_HUB_DISCUSSIONS?.[issue.date]?.[page.id]?.[index];
      if (loaded?.length) { story.discussion = loaded; return loaded; }
      return null;
    };
    const needsLazyDiscussions = Boolean(!isOverview && !external && !weekly && issue.discussionVersion && stories.some(s => hasDiscussion(s) && !s.discussion?.length));
    const hasReaderPanel = (!isOverview && !external && !weekly && stories.some(hasDiscussion)) || (!isOverview && external && !weekly && stories.length > 0);
    const discussionConfig = hasReaderPanel ? {
      mode: external ? 'external' : 'group',
      section: page.label, back: page.label, total: stories.length,
      ...(external && page.trends?.length ? { trends: page.trends } : {}),
      ...(needsLazyDiscussions ? {
        prefetch: () => loadIssueDiscussions(issue).catch(() => {}),
        ensureLoaded: () => loadIssueDiscussions(issue),
      } : {}),
      topic: index => {
        const story = stories[index];
        if (!story) return null;
        if (!external && !hasDiscussion(story)) return null;
        const messages = external ? [] : storyMessages(index);
        return {
          title: story.title, messages, pending: !external && !messages, category: story.category,
          tldr: story.tldr, points: story.points,
          text: story.text, emphasis: story.emphasis, comment: story.aiComment,
          resources: story.resources, sources: story.sources, feedbackId: story.feedbackId,
        };
      },
    } : null;
    const mountedPanel = main.querySelector('#digest-panel');
    if (window.AgentHubDiscussion?.configure) {
      window.AgentHubDiscussion.configure(discussionConfig);
    } else if (discussionConfig) {
      let panelPromise = null;
      const warmPanel = () => {
        if (!panelPromise) {
          const panelVer = archive.lazyAssets?.['discussion-panel.js'];
          const loads = [loadLazyScript('discussion-panel.js', panelVer)];
          if (needsLazyDiscussions) loads.push(loadIssueDiscussions(issue).catch(() => {}));
          panelPromise = Promise.all(loads).then(() => {
            if (mountedPanel?.isConnected) window.AgentHubDiscussion?.configure(discussionConfig);
          }).catch(() => { panelPromise = null; });
        }
        return panelPromise;
      };
      if (/^#discussion-\d+$/.test(loc.hash || '')) warmPanel();
      for (const btn of main.querySelectorAll('[data-discussion-index]')) {
        btn.addEventListener('pointerenter', warmPanel, { passive: true, once: true });
        btn.addEventListener('focusin', warmPanel, { once: true });
        btn.addEventListener('click', event => {
          if (window.AgentHubDiscussion?.open) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          const idx = Number(btn.dataset.discussionIndex);
          const citeIdx = btn.dataset.citeIndex ? Number(btn.dataset.citeIndex) : null;
          warmPanel().then(() => { if (btn.isConnected) window.AgentHubDiscussion?.open(idx, 'push', citeIdx); });
        });
      }
    }
    const storiesContainer = main.querySelector('.digest-stories');
    topicObserver?.disconnect();
    const picker = main.querySelector('.reader-picker select');
    const jumps = [...main.querySelectorAll('[data-topic-jump]')];
    let activeIndex = 0;
    if (picker) {
      picker.onchange = () => jumps[picker.selectedIndex]?.click();
      const list = main.querySelector('.tldr-strip-list');
      const position = main.querySelector('[data-topic-position]');
      const cards = [...storiesContainer.querySelectorAll('.brief')];
      function highlight(index) {
        jumps[activeIndex].removeAttribute('aria-current');
        activeIndex = index;
        const link = jumps[index];
        link.setAttribute('aria-current', 'location');
        picker.selectedIndex = index;
        position.textContent = String(index + 1);
        // Scroll only the index. scrollIntoView here would also move the reading column.
        if (list.clientHeight) {
          const row = link.getBoundingClientRect(), bounds = list.getBoundingClientRect();
          if (row.top < bounds.top || row.bottom > bounds.bottom) list.scrollTop += row.top - bounds.top - 8;
        }
      }
      highlight(lead ? leadNumber-1 : 0);
      if (window.IntersectionObserver) {
        topicObserver = new window.IntersectionObserver(() => {
          if (!picker.isConnected) return;
          const next = cards.findIndex(card => card.getBoundingClientRect().bottom > 100);
          if (next >= 0 && next !== activeIndex) highlight(next);
        }, { rootMargin: '-100px 0px 0px 0px' });
        cards.forEach(card => topicObserver.observe(card));
      }
    }
    for (const modeBtn of main.querySelectorAll('[data-view-mode]')) {
      modeBtn.addEventListener('click', () => {
        const isTldr = modeBtn.dataset.viewMode === 'tldr';
        const current = storiesContainer?.children[activeIndex];
        const before = current?.getBoundingClientRect().top;
        storiesContainer?.classList.toggle('is-tldr-mode', isTldr);
        if (current && activeIndex) window.scrollBy({top: current.getBoundingClientRect().top - before, behavior: 'instant'});
        for (const other of main.querySelectorAll('[data-view-mode]')) {
          other.setAttribute('aria-pressed', String(other === modeBtn));
        }
      });
    }
    if (lead && !window.history.state?.place) main.querySelector('[data-view-mode="full"]')?.click();
    for (const expandBtn of main.querySelectorAll('[data-expand-story]')) {
      expandBtn.addEventListener('click', () => {
        const card = expandBtn.closest('.brief');
        if (!card) return;
        const expanded = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', expanded);
        expandBtn.setAttribute('aria-expanded', String(expanded));
        expandBtn.textContent = expanded ? '收起正文' : '本页展开全文';
      });
    }
    // content-visibility:auto uses estimated heights for offscreen stories.
    // Resolve those heights before measuring an anchor, including earlier grid rows.
    function layoutStories() {
      for (const story of main.querySelectorAll('.digest-stories .brief')) story.style.contentVisibility = 'visible';
    }
    if (hasReader) layoutStories();
    for (const jumpLink of main.querySelectorAll('[data-topic-jump]')) {
      jumpLink.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        const target = document.getElementById(jumpLink.dataset.topicJump);
        if (!target) return;
        if (target.classList.contains('lead-story')) {
          target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
          return;
        }
        if (lead) {
          main.querySelector('.lead-reader')?.remove();
          main.querySelector('.lead-story')?.classList.remove('lead-story');
        }
        layoutStories();
        if (routes && loc.protocol !== 'file:') {
          const {place, directReturn, lead:previousLead, ...entry} = window.history.state || {};
          routes.write(mode, issue.id, page.id, { replace:true, anchor:'#' + target.id, state:{...entry,directReturn} });
        }
        target.scrollIntoView({ block: 'start', behavior:'instant' });
      });
    }
    const sections = document.querySelector('#edition-sections');
    sections.replaceChildren(main.querySelector('.group-nav'));
    function flip(index, focus = false) {
      if (!availablePages.includes(index)) return;
      navigate(mode, issue.id, true, issue.pages[index].id);
      if (focus) document.querySelector(`#group-${index}`)?.focus({preventScroll:true});
    }
    window.flipDigestPage = delta => flip(isOverview
      ? (delta < 0 ? availablePages.at(-1) : availablePages[0])
      : (delta < 0
          ? availablePages.findLast(index => index < pageIndex)
          : availablePages.find(index => index > pageIndex)));
    for (const button of sections.querySelectorAll('[data-page]')) {
      button.onclick = () => flip(Number(button.dataset.page), true);
      button.onkeydown = e => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        const index = availablePages.indexOf(Number(button.dataset.page));
        if (index < 0) return;
        let next;
        if (e.key === 'ArrowRight') next = availablePages[(index + 1) % availablePages.length];
        if (e.key === 'ArrowLeft') next = availablePages[(index - 1 + availablePages.length) % availablePages.length];
        if (e.key === 'Home') next = availablePages[0];
        if (e.key === 'End') next = availablePages.at(-1);
        if (next === undefined) return;
        e.preventDefault(); e.stopPropagation(); flip(next, true);
      };
    }
    const overviewPill = sections.querySelector('.overview-pill');
    if (overviewPill) {
      overviewPill.onclick = e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        navigate(mode, issue.id, true, 'overview');
      };
    }
    const switcher = main.querySelector('#section-switcher');
    const switcherOpener = sections.querySelector('#switcher-toggle');
    if (switcher && switcherOpener) {
      switcherOpener.onclick = () => switcher.showModal();
      switcher.querySelector('#close-switcher')?.addEventListener('click', () => switcher.close());
      switcher.addEventListener('close', () => switcherOpener.focus({ preventScroll: true }));
      switcher.addEventListener('click', e => {
        if (e.target !== switcher) return;
        const r = switcher.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) switcher.close();
      });
    }
    for (const link of main.querySelectorAll('[data-overview-target]')) {
      link.onclick = e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        if (switcher?.open) switcher.close();
        const targetPage = link.dataset.overviewTarget;
        const targetTopic = link.dataset.overviewTopic;
        const leadCard = link.closest('.front-read,h1')?.closest('[data-lead]');
        const leadIndex = leadCard && loc.protocol !== 'file:' ? Number(leadCard.dataset.lead) : null;
        navigate(mode, issue.id, !targetTopic, targetPage, targetTopic ? '#' + targetTopic : '', leadIndex);
        // The offline viewer uses its hash for the route itself.
        if (targetTopic && loc.protocol === 'file:') {
          document.getElementById(targetTopic)?.scrollIntoView({ behavior: 'instant' });
        }
      };
    }
    const activeTab = sections.querySelector('.page-links [aria-selected="true"]');
    if (activeTab && activeTab.parentElement.scrollWidth > activeTab.parentElement.clientWidth) {
      const bar = activeTab.parentElement;
      bar.scrollLeft = Math.max(0, activeTab.offsetLeft - (bar.clientWidth - activeTab.offsetWidth) / 2);
    }
    // The toolbar button and the compact header's copy save the same page; share-image.js loads on demand.
    for (const button of document.querySelectorAll('.save-image')) button.onclick = () => {
      const run = () => window.AgentHubShare.save(`${issue.label} ${page.label}`, `AgentHub日报-${issue.date}-${page.label}.png`);
      if (window.AgentHubShare?.save) run();
      else loadLazyScript('share-image.js', archive.lazyAssets?.['share-image.js']).then(run).catch(() => {});
    };
    main.dataset.page = page.id;
    window.lucide.createIcons({ root: main, attrs: { 'aria-hidden': 'true', 'stroke-width': 1.6 } });
    window.lucide.createIcons({ root: sections, attrs: { 'aria-hidden': 'true', 'stroke-width': 1.6 } });
  };
})();
