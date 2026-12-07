/* global AGENT_HUB_DATA, AGENT_HUB_THEMES */
(() => {
  function detectPageKind(doc) {
    if (!doc?.body) return null;
    const view = doc.body.dataset?.view;
    if (view === 'rank') return 'rank';
    if (view === 'digest') return 'daily';
    const page = doc.body.dataset?.page;
    if (!page) return 'daily';
    if (['library', 'glossary', 'search', 'agents'].includes(page)) return page;
    return 'weekly';
  }

  function supportsTarget(plugin, pageKind) {
    if (!plugin || !pageKind || !Array.isArray(plugin.targets) || !plugin.targets.length) return true;
    return plugin.targets.includes(pageKind);
  }

  function selectSkin({ plugins = [], campaigns = [], editions = {} }, preview, now = Date.now(), context = {}) {
    if (preview === 'default') return null;
    const pageKind = context?.pageKind || null;
    const explicit = plugins.find(plugin => plugin.id === preview);
    if (explicit) return explicit;
    const active = campaigns.find(campaign => Date.parse(campaign.startsAt) <= now && now < Date.parse(campaign.endsAt));
    if (active) {
      const matched = plugins.find(plugin => plugin.id === active.skin);
      if (matched && supportsTarget(matched, pageKind)) return matched;
    }
    const editionDate = context?.editionDate;
    if (editionDate && editions && editions[editionDate]) {
      const bound = plugins.find(plugin => plugin.id === editions[editionDate]);
      if (bound && supportsTarget(bound, pageKind)) return bound;
    }
    return null;
  }

  const rootMeta = () => document.querySelector?.('meta[name="agenthub-root"]')?.getAttribute('content') || './';
  const resolveAsset = file => {
    if (!file) return '';
    if (window.AgentHubRoutes?.asset) return window.AgentHubRoutes.asset(file);
    if (/^(?:https?:|\/|#)/i.test(file)) return file;
    return `${rootMeta()}${file.replace(/^(?:\.\/)+/, '')}`;
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.AgentHubSkins = { selectSkin };

  const config = window.AGENT_HUB_DATA?.skins || window.AGENT_HUB_THEMES;
  const masthead = document.querySelector('.masthead');
  if (!config || !masthead) return;

  const overrideKey = 'agenthub-theme-override';
  function readStoredPreview() {
    try { return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(overrideKey) : null; }
    catch { return null; }
  }
  function writeStoredPreview(val) {
    try {
      if (typeof sessionStorage === 'undefined') return;
      if (!val || val === 'auto') sessionStorage.removeItem(overrideKey);
      else sessionStorage.setItem(overrideKey, val);
    } catch {}
  }

  const params = new URLSearchParams(location.search);
  const urlPreview = params.get('theme') ?? params.get('skin');
  if (urlPreview === 'auto') writeStoredPreview(null);
  else if (urlPreview) writeStoredPreview(urlPreview);
  let preview = urlPreview === 'auto' ? null : (urlPreview || readStoredPreview());

  // Ensure masthead slots exist on both the daily SPA and static pages (weekly, library, glossary, search, agents).
  let brand = masthead.querySelector('.masthead-brand');
  if (!brand) {
    brand = document.createElement('div');
    brand.className = 'masthead-brand';
    while (masthead.firstChild) brand.append(masthead.firstChild);
    masthead.append(brand);
  }
  let top = brand.querySelector('.masthead-top');
  if (!top) {
    top = document.createElement('div');
    top.className = 'masthead-top';
    top.append(document.createElement('span'));
    brand.prepend(top);
  }
  let eyebrow = top.querySelector('span');
  if (!eyebrow) {
    eyebrow = document.createElement('span');
    top.append(eyebrow);
  }
  const originalEyebrow = eyebrow.textContent;

  const ensureSlot = (selector, tag, className, attrs = {}) => {
    let el = brand.querySelector(selector);
    if (!el) {
      el = document.createElement(tag);
      el.className = className;
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
      el.hidden = true;
      brand.append(el);
    }
    return el;
  };
  const art = ensureSlot('.skin-art', 'img', 'skin-art', { alt: '' });
  const flora = ensureSlot('.skin-flora', 'img', 'skin-flora', { alt: '' });
  const note = ensureSlot('.skin-note', 'div', 'skin-note');
  if (!note.querySelector('.skin-label')) {
    const labelEl = document.createElement('span');
    labelEl.className = 'skin-label';
    const messageEl = document.createElement('span');
    messageEl.className = 'skin-message';
    note.append(labelEl, messageEl);
  }

  let sealEl = note.querySelector('.skin-seal');
  if (!sealEl) {
    sealEl = document.createElement('span');
    sealEl.className = 'skin-seal';
    sealEl.hidden = true;
    note.append(sealEl);
  }
  let storyBtn = note.querySelector('.skin-story-trigger');
  if (!storyBtn) {
    storyBtn = document.createElement('button');
    storyBtn.type = 'button';
    storyBtn.className = 'skin-story-trigger';
    storyBtn.hidden = true;
    storyBtn.textContent = '事件速览 ↗';
    note.append(storyBtn);
  }

  let activeSkin = null;
  let activeWidgetCleanup = null;
  const widgetLoads = new Map();
  let lastBannerKey = '';
  let lastHighlightKey = '';
  let lastChromeKey = '';
  let switchFrame = 0;
  let currentContext = {
    pageKind: detectPageKind(document),
    editionDate: null,
    pageId: document.body?.dataset?.page || document.querySelector?.('#reading')?.dataset?.page || null,
  };
  let timer;

  function isOverviewContext(ctx) {
    const pageId = ctx?.pageId || document.body?.dataset?.page || document.querySelector?.('#reading')?.dataset?.page || null;
    if (pageId) return pageId === 'overview';
    // Before app.js hydrates on SPA root /daily/<date>/overview/, fall back to pathname.
    return /\/overview\/?$/.test(location.pathname || '');
  }

  function dismissKey(id) { return `agenthub-theme-banner-dismissed:${id}`; }
  function isBannerDismissed(id) {
    try { return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(dismissKey(id)) === '1'; }
    catch { return false; }
  }
  function setBannerDismissed(id) {
    try { if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(dismissKey(id), '1'); }
    catch {}
  }

  function resetPreviewHref() {
    try {
      const next = new URLSearchParams(location.search);
      next.delete('skin');
      next.set('theme', 'default');
      return `${location.pathname || ''}?${next.toString()}${location.hash || ''}`;
    } catch {
      return '?theme=default';
    }
  }

  const formatShortDate = date => String(date || '').slice(5).replace('-', '.');
  const resolveThemeHref = href => {
    const resolved = resolveAsset(href);
    if (!preview || /^(?:https?:|#)/i.test(href)) return resolved;
    const [base, hash = ''] = resolved.split('#');
    const sep = base.includes('?') ? '&' : '?';
    const key = params.has('theme') ? 'theme' : 'skin';
    return `${base}${sep}${key}=${encodeURIComponent(preview)}${hash ? `#${hash}` : ''}`;
  };

  function loadWidgetModule(skin) {
    const registry = window.AgentHubThemeWidgets || (window.AgentHubThemeWidgets = {});
    if (registry[skin.id]) return Promise.resolve(registry[skin.id]);
    if (!skin.widget?.file) return Promise.resolve(null);
    if (!widgetLoads.has(skin.id)) {
      widgetLoads.set(skin.id, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = resolveAsset(skin.widget.file);
        script.onload = () => resolve(registry[skin.id] || null);
        script.onerror = () => { widgetLoads.delete(skin.id); script.remove(); reject(new Error('Widget load failed')); };
        document.head.append(script);
      }));
    }
    return widgetLoads.get(skin.id);
  }

  function unmountActiveWidget() {
    if (typeof activeWidgetCleanup === 'function') {
      try { activeWidgetCleanup(); } catch {}
    }
    activeWidgetCleanup = null;
  }

  function openStoryDialog(skin) {
    if (!skin?.story || !document.body) return;
    let dialog = document.getElementById('theme-story-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'theme-story-dialog';
      dialog.setAttribute('aria-labelledby', 'theme-story-title');
      dialog.addEventListener('close', unmountActiveWidget);
      dialog.addEventListener('click', event => {
        if (event.target !== dialog || !dialog.getBoundingClientRect) return;
        const r = dialog.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
          dialog.close();
        }
      });
      document.body.append(dialog);
    }
    unmountActiveWidget();
    const { story } = skin;
    const factsHtml = story.facts?.length
      ? `<dl class="theme-story-facts">${story.facts.map(f => `<div class="theme-story-fact"><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}</dl>`
      : '';
    const relatedItems = skin.knowledge?.relatedItems || [];
    const hasCurrentRelated = relatedItems.some(item => item.current);
    const relatedHeading = hasCurrentRelated
      ? '各群相关讨论'
      : (skin.knowledge?.related?.heading || '各群相关讨论');
    const linksHtml = story.links?.length
      ? `<div class="theme-story-links">${story.links.map(l => {
        const href = resolveThemeHref(l.href);
        const external = /^https?:\/\//i.test(l.href);
        return `<a href="${esc(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(l.label)} <span aria-hidden="true">→</span></a>`;
      }).join('')}</div>`
      : '';
    const relatedHtml = relatedItems.length
      ? `<section class="theme-story-related" aria-label="${esc(relatedHeading)}">` +
        `<div class="theme-story-related-head"><h3>${esc(relatedHeading)}</h3>${linksHtml}</div>` +
        `<ul>${relatedItems.map(item => `<li><a href="${esc(resolveThemeHref(item.href))}"><span class="theme-related-meta">${esc(item.groupLabel)} · ${esc(formatShortDate(item.date))}</span><span class="theme-related-title">${esc(item.title)}</span><span class="theme-related-arrow" aria-hidden="true">→</span></a></li>`).join('')}</ul>` +
        `</section>`
      : (linksHtml ? `<div class="theme-story-links-standalone">${linksHtml}</div>` : '');
    const widgetHtml = skin.widget
      ? `<section class="theme-story-widget-wrap" aria-label="${esc(skin.widget.title)}">` +
        `<div class="theme-story-widget-slot" data-widget-slot="${esc(skin.id)}"><p class="theme-widget-loading">正在加载互动彩蛋…</p></div>` +
        `${skin.widget.hint ? `<p class="theme-widget-hint">${esc(skin.widget.hint)}</p>` : ''}</section>`
      : '';
    const artHtml = skin.image
      ? `<img class="theme-story-art" src="${esc(resolveAsset(skin.image))}" alt="${esc(skin.artAlt || '')}">`
      : '';
    const sealHtml = skin.seal
      ? `<span class="theme-story-seal">${esc(skin.seal.text)}${skin.seal.caption ? ` · ${esc(skin.seal.caption)}` : ''}</span>`
      : '';
    const ambientAttr = skin.ambient?.preset ? ` data-ambient="${esc(skin.ambient.preset)}"` : '';
    dialog.innerHTML =
      `<div class="theme-story-head"${ambientAttr}><div class="theme-story-head-main"><div class="theme-story-head-meta"><span class="theme-story-kicker">${esc(story.kicker)}</span>${sealHtml}</div><h2 id="theme-story-title">${esc(story.title)}</h2></div>` +
      `${artHtml}<button type="button" class="theme-story-close" aria-label="关闭说明" title="关闭">×</button></div>` +
      `<div class="theme-story-body"><div class="theme-story-spread${skin.widget ? '' : ' is-single'}">` +
      `<div class="theme-story-copy">${story.body.map(p => `<p>${esc(p)}</p>`).join('')}${factsHtml}</div>` +
      `${widgetHtml ? `<div class="theme-story-aside">${widgetHtml}</div>` : ''}</div>` +
      `${relatedHtml}` +
      `<div class="theme-story-foot"><span>Agent Hub 特别主题 · ${esc(skin.name)}</span><div class="theme-story-foot-links"><a href="${esc(resolveAsset('themes/'))}">主题档案馆 →</a><a href="${esc(resetPreviewHref())}" data-theme-switch="default">切回常规样式</a></div></div></div>`;
    dialog.querySelector('.theme-story-close')?.addEventListener('click', () => dialog.close());
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');

    if (skin.widget) {
      const slot = dialog.querySelector('[data-widget-slot]');
      const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      loadWidgetModule(skin).then(mod => {
        if (!mod?.mount || !slot || !dialog.open) return;
        activeWidgetCleanup = mod.mount(slot, { skin, reducedMotion });
      }).catch(() => {
        if (slot) slot.innerHTML = '';
      });
    }
  }

  storyBtn.addEventListener('click', () => openStoryDialog(activeSkin));
  art.addEventListener('click', () => { if (activeSkin?.story) openStoryDialog(activeSkin); });

  function syncKnowledgeBanner(skin) {
    let banner = document.getElementById('theme-knowledge-banner');
    const spec = skin?.knowledge?.banner;
    const allowedHere = Boolean(spec && (spec.placement === 'all' || isOverviewContext(currentContext)));
    const dismissed = Boolean(spec?.dismissible && isBannerDismissed(skin.id));
    const key = `${skin?.id || 'default'}|${allowedHere ? 1 : 0}|${dismissed ? 1 : 0}|${preview || ''}`;
    if (!allowedHere || dismissed) {
      if (banner) banner.hidden = true;
      lastBannerKey = key;
      return;
    }
    if (banner && lastBannerKey === key) {
      banner.hidden = false;
      return;
    }
    lastBannerKey = key;
    if (!banner) {
      banner = document.createElement('aside');
      banner.id = 'theme-knowledge-banner';
      banner.className = 'theme-knowledge-banner';
      banner.setAttribute('aria-label', '专题导读');
      const anchor = masthead.nextElementSibling?.classList?.contains('edition-nav')
        ? masthead.nextElementSibling
        : masthead;
      anchor.after(banner);
    }
    const actionsHtml = (spec.links || []).map((link, index) => link.action === 'open-story'
      ? `<button type="button" class="theme-banner-link" data-theme-action="open-story">${esc(link.label)}</button>`
      : `<a class="theme-banner-link" href="${esc(resolveThemeHref(link.href))}"${/^https?:\/\//i.test(link.href) ? ' target="_blank" rel="noopener noreferrer"' : ''} data-banner-idx="${index}">${esc(link.label)} ↗</a>`
    ).join('');
    const relatedItems = (skin.knowledge?.relatedItems || []).slice(0, 4);
    const bannerRelatedHeading = relatedItems.some(item => item.current)
      ? '各群相关讨论'
      : (skin.knowledge?.related?.heading || '各群相关讨论');
    const relatedStrip = relatedItems.length
      ? `<div class="theme-banner-related" aria-label="${esc(bannerRelatedHeading)}">` +
        `<span class="theme-banner-related-label">${esc(bannerRelatedHeading)}</span>` +
        `<div class="theme-banner-related-list">${relatedItems.map(item =>
          `<a class="theme-related-chip" href="${esc(resolveThemeHref(item.href))}" title="${esc(item.title)}"><span class="theme-related-chip-group">${esc(item.groupLabel)} · ${esc(formatShortDate(item.date))}</span><span class="theme-related-chip-title">${esc(item.title)}</span></a>`
        ).join('')}</div></div>`
      : '';
    banner.innerHTML =
      `<div class="theme-banner-top"><div class="theme-banner-main"><span class="theme-banner-kicker">${esc(spec.kicker)}</span><span class="theme-banner-text">${esc(spec.text)}</span></div>` +
      `<div class="theme-banner-actions">${actionsHtml}${spec.dismissible ? '<button type="button" class="theme-banner-close" aria-label="收起专题导读" title="收起">×</button>' : ''}</div></div>` +
      relatedStrip;
    banner.hidden = false;
    banner.querySelector('[data-theme-action="open-story"]')?.addEventListener('click', () => openStoryDialog(skin));
    banner.querySelector('.theme-banner-close')?.addEventListener('click', () => {
      setBannerDismissed(skin.id);
      banner.hidden = true;
    });
  }

  function syncStoryHighlights(skin, force = false) {
    const highlight = skin?.knowledge?.highlight;
    const cards = document.querySelectorAll('article.brief, article.story, li.entry');
    const key = `${skin?.id || 'default'}|${cards.length}|${currentContext.editionDate || ''}|${currentContext.pageId || ''}`;
    if (!force && lastHighlightKey === key) return;
    lastHighlightKey = key;
    for (const existing of document.querySelectorAll('.theme-story-badge')) existing.remove();
    if (!highlight?.keywords?.length || !highlight.badge) return;
    const needles = highlight.keywords.map(k => k.toLowerCase());
    for (const card of cards) {
      const text = (card.textContent || '').toLowerCase();
      if (!needles.some(needle => text.includes(needle))) continue;
      const target = card.querySelector('.brief-category, .story-number, .entry-meta');
      if (!target) continue;
      const badge = document.createElement('span');
      badge.className = 'theme-story-badge';
      badge.textContent = highlight.badge;
      target.append(badge);
    }
  }

  const footerNoteEl = document.querySelector('#footer-note, .footer > span:last-child');
  const originalFooterNote = footerNoteEl?.textContent || '';
  const searchInputEl = document.querySelector('#site-search');
  const originalSearchPlaceholder = searchInputEl?.getAttribute('placeholder') || '';

  function syncArchiveGalleryState(skin) {
    const id = skin?.id || 'default';
    for (const card of document.querySelectorAll('[data-theme-card]')) {
      const active = card.dataset.themeCard === id;
      card.classList.toggle('is-active-theme', active);
      const btn = card.querySelector('[data-theme-switch]');
      if (btn) {
        btn.classList.toggle('is-current', active);
        btn.setAttribute('aria-pressed', String(active));
        btn.textContent = active ? '当前已穿戴 ✓' : '本页试穿';
      }
    }
  }

  function syncChromeTouchpoints(skin, force = false) {
    const id = skin?.id || 'default';
    const archiveRows = document.querySelectorAll('#archive-list .issue-row[data-id]');
    const key = `${id}|${archiveRows.length}`;
    if (!force && lastChromeKey === key) return;
    lastChromeKey = key;
    if (footerNoteEl) {
      footerNoteEl.textContent = skin?.footerNote || originalFooterNote;
    }
    if (searchInputEl) {
      const examples = skin?.knowledge?.searchExamples;
      searchInputEl.setAttribute('placeholder', examples?.length
        ? `搜话题、模型或资料，比如 ${examples.join('、')}`
        : originalSearchPlaceholder);
    }
    // Tag special-edition dates inside the archive dialog when editions bindings exist.
    const editions = config.editions || {};
    for (const row of archiveRows) {
      const date = row.dataset.id;
      const boundId = editions[date];
      if (!boundId || row.querySelector('.archive-theme-badge')) continue;
      const boundPlugin = (config.plugins || []).find(p => p.id === boundId);
      const target = row.querySelector('.issue-row-groups');
      if (boundPlugin && target) {
        const badge = document.createElement('span');
        badge.className = 'archive-theme-badge';
        badge.textContent = boundPlugin.label;
        target.append(badge);
      }
    }
    syncArchiveGalleryState(skin);
  }

  function applySkin(skin, { forceContent = false, instant = false } = {}) {
    activeSkin = skin;
    const id = skin?.id || 'default';
    const root = document.documentElement;
    const changed = masthead.dataset.skin !== id;
    if (changed) {
      if (instant && root?.classList && typeof requestAnimationFrame === 'function') {
        if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(switchFrame);
        root.classList.add('is-changing-scheme');
      }
      masthead.dataset.skin = id;
      document.body.dataset.skin = id;
      if (root?.dataset) {
        if (id === 'default') delete root.dataset.skinPre;
        else root.dataset.skinPre = id;
      }
      if (skin?.version === 2) masthead.dataset.themeVersion = '2';
      else delete masthead.dataset.themeVersion;

      if (skin?.ambient?.preset) brand.dataset.ambient = skin.ambient.preset;
      else delete brand.dataset.ambient;

      eyebrow.textContent = skin?.eyebrow || originalEyebrow;
      note.hidden = !skin;
      art.hidden = !skin?.image;
      flora.hidden = !skin?.ornament;

      if (skin?.ornament) {
        flora.decoding = 'async';
        flora.src = resolveAsset(skin.ornament);
      } else {
        flora.removeAttribute('src');
      }

      if (skin) {
        note.querySelector('.skin-label').textContent = skin.label;
        const messageEl = note.querySelector('.skin-message');
        messageEl.textContent = skin.message || '';
        messageEl.hidden = !skin.message;
        if (skin.image) {
          art.decoding = 'async';
          if (skin.artStyle === 'vector') {
            art.width = 176;
            art.height = 94;
          } else {
            art.width = 98;
            art.height = 98;
          }
          art.src = resolveAsset(skin.image);
          art.alt = skin.artAlt || '';
          if (skin.artStyle) art.dataset.artStyle = skin.artStyle;
          else delete art.dataset.artStyle;
          if (skin.story) {
            art.dataset.interactive = 'true';
            art.title = `${skin.label} · 点击查看事件速览`;
          } else {
            delete art.dataset.interactive;
            art.removeAttribute('title');
          }
        } else {
          art.removeAttribute('src');
          delete art.dataset.artStyle;
          delete art.dataset.interactive;
        }
        if (skin.seal) {
          sealEl.innerHTML = `${esc(skin.seal.text)}${skin.seal.caption ? `<small>${esc(skin.seal.caption)}</small>` : ''}`;
          sealEl.hidden = false;
        } else {
          sealEl.textContent = '';
          sealEl.hidden = true;
        }
        storyBtn.hidden = !skin.story;
      } else {
        art.removeAttribute('src');
        delete art.dataset.artStyle;
        delete art.dataset.interactive;
        art.removeAttribute('title');
        sealEl.textContent = '';
        sealEl.hidden = true;
        storyBtn.hidden = true;
        const dialog = document.getElementById('theme-story-dialog');
        if (dialog?.open) dialog.close();
      }
      if (instant && root?.classList && typeof requestAnimationFrame === 'function') {
        void root.offsetHeight;
        switchFrame = requestAnimationFrame(() => {
          root.classList.remove('is-changing-scheme');
          switchFrame = 0;
        });
      }
    }
    syncKnowledgeBanner(skin);
    syncStoryHighlights(skin, forceContent || changed);
    syncChromeTouchpoints(skin, forceContent || changed);
  }

  function update(nextContext, options = {}) {
    clearTimeout(timer);
    if (nextContext) currentContext = { ...currentContext, ...nextContext };
    else currentContext.pageKind = detectPageKind(document);
    const skin = selectSkin(config, preview, Date.now(), currentContext);
    applySkin(skin, options);
    const next = (config.campaigns || []).flatMap(c => [Date.parse(c.startsAt), Date.parse(c.endsAt)])
      .filter(time => time > Date.now()).sort((a, b) => a - b)[0];
    if (next) timer = setTimeout(() => update(), Math.min(next - Date.now() + 20, 2147483647));
  }

  function setPreview(nextId) {
    const normalized = !nextId || nextId === 'auto' ? null : String(nextId);
    preview = normalized;
    writeStoredPreview(normalized);
    try {
      const next = new URLSearchParams(location.search);
      next.delete('skin');
      if (normalized) next.set('theme', normalized);
      else next.delete('theme');
      const qs = next.toString();
      const url = `${location.pathname || ''}${qs ? `?${qs}` : ''}${location.hash || ''}`;
      if (typeof history !== 'undefined' && history.replaceState) history.replaceState(history.state, '', url);
    } catch {}
    update(null, { forceContent: true, instant: true });
    try { window.dispatchEvent(new Event('agenthub:skin-change')); } catch {}
  }

  document.addEventListener('click', event => {
    const trigger = event.target?.closest?.('[data-theme-switch]');
    if (!trigger) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setPreview(trigger.dataset.themeSwitch);
  });

  window.AgentHubSkins = {
    selectSkin,
    active() { return activeSkin; },
    setPreview,
    sync(context) { update(context, { forceContent: true }); },
    syncContent() { syncStoryHighlights(activeSkin, true); syncChromeTouchpoints(activeSkin, true); },
    openStory() { openStoryDialog(activeSkin); },
  };

  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  window.addEventListener('pageshow', () => update());
  update();
})();
