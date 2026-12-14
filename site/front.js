// Build the front page from the same readable stories and indices as the group reader.
(() => {
  function identity(resource) {
    try {
      const { hostname, pathname } = new URL(resource.url);
      const path = pathname.replace(/\/$/, '');
      if (hostname === 'github.com' && /^\/[^/]+\/[^/]+$/.test(path)) return 'repo:' + path.toLowerCase();
      if (['arxiv.org', 'huggingface.co'].includes(hostname)) {
        const paper = path.match(/^\/(?:papers|abs|pdf)\/(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?$/);
        if (paper) return 'paper:' + paper[1];
      }
    } catch { return null; }
  }

  function clusters(pages, extraKeys) {
    const groups = [];
    for (const page of pages) {
      (page.stories || []).filter(s => s.text?.trim()).forEach((story, index) => {
        const keys = (story.resources || []).map(identity).filter(Boolean);
        if(extraKeys)keys.push(...extraKeys(story));
        // Require a shared reference across every member, avoiding transitive merges.
        let group = groups.find(g => g.keys.some(k => keys.includes(k)) && !g.items.some(i => i.page.id === page.id));
        if (!group) {
          group = { items: [], keys, count: 0 };
          groups.push(group);
        }
        group.keys = group.keys.filter(k => keys.includes(k));
        group.items.push({ page, story, index });
        group.count += story.discussionMeta?.count || story.discussion?.length || 0;
      });
    }
    return groups.sort((a, b) => b.items.length - a.items.length || b.count - a.count);
  }

  function artwork(optics) {
    const spectrum = ['#e36338','#f39b36','#f6cf50','#80caa3','#21acbd','#347ad0','#7771ce'];
    const drawing = optics ? `
      <path d="M0 175L153 135" stroke="#50779c" stroke-width="5"/>
      <path d="M0 175L153 135" stroke="white" stroke-width="2"/>
      <path d="M213 39L285 16L404 211L332 234Z" fill="#79a9d2" fill-opacity=".55"/>
      <path d="M95 234L167 211H404L332 234Z" fill="#365e88" fill-opacity=".5"/>
      <path d="M95 234L167 211L285 16" stroke-dasharray="4 4"/>
      <path d="M213 39L332 234H95Z" fill="url(#glass)"/>
      ${spectrum.map((color,i) => `<path d="M153 135L${273+i*4} ${137+i*6}L510 ${86+i*33}L510 ${96+i*33}L${276+i*4} ${142+i*6}Z" fill="${color}" stroke="none" opacity=".93"/>`).join('')}
      <path d="M213 42L328 232H99Z" stroke="white" stroke-width="2"/>
      <path d="M153 91V179M114 135H191M263 155H321" stroke-dasharray="3 4"/>
      <circle cx="153" cy="135" r="4" fill="white"/>`
      : Array.from({length:36},(_,i)=>`<ellipse cx="240" cy="132" rx="176" ry="62" transform="rotate(${i*3-54} 240 132)" opacity=".65"/>`).join('');
    return `<svg class="front-art" viewBox="0 0 480 264" fill="none" stroke="currentColor" aria-hidden="true">
      <defs><linearGradient id="glass" x2=".8" y2="1"><stop stop-color="#fff"/><stop offset=".6" stop-color="#aecfe9" stop-opacity=".6"/><stop offset="1" stop-color="#5179a0" stop-opacity=".85"/></linearGradient></defs>
      ${drawing}</svg>`;
  }

  function scorecard() {
    return `<figure class="score" aria-label="同一告警项目按测试与功能验收的差别">
      <figcaption>Spec2Repo <span>告警项目 · 示意</span></figcaption>
      ${[['单项测试','69 / 72',69,72],['完整功能','0 / 3',0,3]].map(([label,value,passed,total])=>
      `<div class="score-label">${label}<b>${value}</b></div><div class="score-grid" aria-hidden="true">${Array.from({length:total},(_,i)=>`<i class="${i<passed?'pass':'fail'}"></i>`).join('')}</div>`).join('')}
      <small>3 个失败的测试，分属 3 项功能</small>
    </figure>`;
  }

  function editionDesk(pages, external, href, esc, desk, news) {
    const link = (page, n, label) => `<a href="${esc(href(page.id,'#topic-'+n))}" data-overview-target="${esc(page.id)}" data-overview-topic="topic-${n}">${esc(label)}</a>`;
    const entry = (feature, i) => {
      const { title, category, summary, note, related, refs, art } = feature;
      const sources = refs.map(([id,n]) => {
        const page = pages.find(p=>p.id===id);
        return { page, n, story:page.stories.filter(s=>s.text?.trim())[n-1] };
      });
      const first = sources[0], lead = Boolean(art);
      const labels = [...new Set(sources.map(s=>s.page.label))];
      const tag = lead ? 'h1' : 'h2';
      return `<article class="${lead?'front-lead':'front-row'}" ${lead?'data-lead="'+i+'"':''} ${i && lead?'hidden':''} ${labels.length>1?'data-multi':''}>
        <div class="front-copy">
          <div class="front-meta"><b>${esc(category)}</b>${labels.length>2 ? labels.length+' 个群' : esc(labels.join('、'))} · ${sources.length} 条群稿</div>
          <${tag}>${sources.length>1 ? `<button class="open-feature" aria-expanded="false">${esc(title)}</button>` : link(first.page,first.n,title)}</${tag}>
          <p>${esc(summary)}</p>
          <details><summary>看讨论与出处</summary>
            ${note ? `<p class="desk-note">${esc(note)}</p>` : ''}
            ${sources.map(({page,n,story})=>`<div class="front-source"><span>${esc(page.label)}</span>${link(page,n,story.title)}${!note && sources.length>1 && story.tldr ? `<p>${esc(story.tldr)}</p>`:''}</div>`).join('')}
            ${related.map(n=>`<div class="front-source"><span>外部资讯</span>${link(news,n,news.stories[n-1].title)}</div>`).join('')}
          </details>
          ${lead ? `<div class="front-read">${link(first.page,first.n,'读'+first.page.label+'原文 →')}</div>`:''}
        </div>
        ${art==='tests'?scorecard():lead?artwork(art==='optics'):''}
      </article>`;
    };
    const leads = desk.features.filter(f=>f.art);
    const rest = desk.features.filter(f=>!f.art);
    return `<div class="front desk">
      <nav class="desk-leads" aria-label="今日头条">${leads.map((f,i)=>`<button data-pick="${i}" aria-pressed="${!i}"><span>0${i+1}</span>${esc(f.short)}</button>`).join('')}</nav>
      <div aria-live="polite">${leads.map(entry).join('')}</div>
      <div class="desk-jumps"><button data-scroll=".front-feed">专题 ${rest.length}</button>${news ? `<button data-scroll=".front-news">资讯 ${news.stories?.length || news.papers?.length || 0}</button>` : ''}<button data-scroll=".daily-overview-grid">按群看</button></div>
      <div class="front-body">
        <div class="front-feed">
          <div class="front-head"><h2>更多专题 <small>${rest.length}</small></h2>
            <div class="front-tabs"><button aria-pressed="true" data-feed="all">全部</button>${rest.some(f=>new Set(f.refs.map(r=>r[0])).size>1) ? '<button aria-pressed="false" data-feed="multi">跨群</button>' : ''}<button aria-pressed="false" data-feed="groups">按群看</button></div>
          </div>
          <div class="front-list">${rest.map(entry).join('')}</div>
        </div>
        ${external ? `<aside class="front-news">${external}</aside>` : ''}
      </div>
    </div>`;
  }

  function rotateLeads(front, saved, remember) {
    const nav = front.querySelector('.desk-leads');
    const picks = [...nav.querySelectorAll('[data-pick]')];
    if (picks.length < 2) return;
    const slides = [...front.querySelectorAll('[data-lead]')];
    const stage = slides[0].parentElement;
    const rail = nav.querySelector('.lead-rail');
    stage.classList.add('lead-stage');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const controller = new AbortController();
    const {signal} = controller;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'lead-toggle';
    nav.append(toggle);
    let current = Math.max(0, picks.findIndex(p=>p.dataset.pick === saved?.lead));
    let stopped = motion.matches || Boolean(saved?.paused);
    let visible = false, hovered = false, touch;

    // The progress animation doubles as our clock. A pause preserves elapsed time.
    function update() {
      if (signal.aborted) return;
      const selection = document.getSelection();
      const selected = selection && !selection.isCollapsed && selection.containsNode(stage, true);
      const focus = document.activeElement;
      const blocked = !visible || document.hidden || hovered || touch || selected ||
        stage.contains(focus) || (nav.contains(focus) && focus !== toggle) ||
        slides[current].querySelector('details[open]') || document.querySelector('dialog[open]');
      nav.dataset.running = String(!stopped && !blocked);
      front.dataset.rotationPaused = String(stopped);
      stage.setAttribute('aria-live', stopped ? 'polite' : 'off');
      toggle.title = stopped ? '播放头条轮播' : '暂停头条轮播';
      toggle.setAttribute('aria-label', toggle.title);
    }
    function pick(index, manual = false) {
      if (manual) stopped = true;
      current = (index + picks.length) % picks.length;
      picks.forEach((button,i)=>button.setAttribute('aria-pressed', String(i===current)));
      slides.forEach((article,i)=>{ article.hidden = i!==current; });
      showPage();
      update();
    }
    // Measure unwrapped labels after font loading. Page only at button boundaries.
    let pages=[], resize;
    function showPage(){
      if(!pages.length)return;
      const page=pages.findLastIndex(start=>start<=current);
      picks.forEach((button,i)=>button.hidden=i<pages[page] || i>=pages[page+1]);
    }
    if(rail){
      const controls=[-1,1].map(direction=>{
        const button=document.createElement('button');
        button.type='button';
        button.className='lead-step';
        button.textContent=direction<0?'‹':'›';
        button.setAttribute('aria-label',direction<0?'上一组头条':'下一组头条');
        button.addEventListener('click',()=>{
          const page=pages.findLastIndex(start=>start<=current);
          pick(pages[(page+direction+pages.length)%pages.length],true);
          remember();
        },{signal});
        rail.insertAdjacentElement(direction<0?'beforebegin':'afterend',button);
        return button;
      });
      const layout=()=>{
        if(signal.aborted)return;
        for(const control of controls)control.hidden=true;
        rail.dataset.measure='';
        for(const button of picks)button.hidden=false;
        const gap=parseFloat(getComputedStyle(rail).columnGap);
        const widths=picks.map(button=>Math.ceil(button.getBoundingClientRect().width));
        delete rail.dataset.measure;
        const overflow=widths.reduce((a,b)=>a+b,0)+gap*(widths.length-1)>rail.clientWidth;
        for(const control of controls)control.hidden=!overflow;
        const available=rail.clientWidth;
        pages=[0];
        let used=0;
        widths.forEach((width,i)=>{
          if(used && used+gap+width>available){pages.push(i);used=0;}
          used+=width+(used?gap:0);
        });
        showPage();
      };
      layout();
      document.fonts.ready.then(layout);
      resize=new ResizeObserver(layout);
      resize.observe(nav);
    }
    pick(current);
    toggle.addEventListener('click', () => {
      stopped = !stopped;
      update();
      remember();
    }, {signal});
    picks.forEach((button,i)=>button.addEventListener('click', () => {
      pick(i, true);
      remember();
    }, {signal}));
    nav.addEventListener('animationend', e=>{
      if (e.animationName !== 'lead-progress' || e.target !== picks[current] || !front.isConnected) return;
      if (nav.dataset.running === 'true') {
        pick(current+1);
        remember();
      }
    }, {signal});
    nav.addEventListener('keydown', e=>{
      if (!['ArrowLeft','ArrowRight'].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      pick(current + (e.key === 'ArrowLeft' ? -1 : 1), true);
      picks[current].focus({preventScroll:true});
      remember();
    }, {signal});
    for (const area of [nav,stage]) {
      area.addEventListener('pointerover', e=>{
        if (e.pointerType === 'mouse') {
          hovered = e.target !== toggle;
          update();
        }
      }, {signal});
      area.addEventListener('pointerleave', ()=>{ hovered = false; update(); }, {signal});
      area.addEventListener('focusin', update, {signal});
      area.addEventListener('focusout', ()=>queueMicrotask(update), {signal});
    }
    stage.addEventListener('keydown', e=>{
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.stopPropagation();
    }, {signal});
    stage.addEventListener('touchstart', e=>{
      e.stopPropagation();
      touch = e.touches.length === 1 ? e.touches[0] : null;
      update();
    }, {signal,passive:true});
    stage.addEventListener('touchcancel', ()=>{ touch = null; update(); }, {signal});
    stage.addEventListener('touchend', e=>{
      e.stopPropagation();
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.clientX;
      const dy = e.changedTouches[0].clientY - touch.clientY;
      touch = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6*Math.abs(dy) && document.getSelection()?.isCollapsed) {
        if (e.cancelable) e.preventDefault();
        pick(current + (dx < 0 ? 1 : -1),true);
        remember();
      } else update();
    }, {signal,passive:false});
    document.addEventListener('toggle',update,{signal,capture:true});
    document.addEventListener('selectionchange',update,{signal});
    document.addEventListener('visibilitychange',update,{signal});
    motion.addEventListener('change',()=>{
      if (motion.matches) { stopped = true; update(); remember(); }
    }, {signal});
    const observer = new IntersectionObserver(([entry])=>{
      visible = entry.intersectionRatio >= .35;
      update();
    },{threshold:.35});
    observer.observe(stage);
    front.disposeRotation = () => { controller.abort(); observer.disconnect(); resize?.disconnect(); };
  }

  function setupDesk(front, saved, remember) {
    rotateLeads(front, saved, remember);
    for (const b of front.querySelectorAll('[data-scroll]')) b.onclick=()=>{
      const target = b.dataset.scroll;
      if (target!=='.front-news') front.querySelector(target==='.front-feed'?'[data-feed="all"]':'[data-feed="groups"]').click();
      front.querySelector(target==='.daily-overview-grid'?'.front-feed':target).scrollIntoView({block:'start',behavior:'instant'});
    };
  }

  function render(pages, external, href, esc, desk, news) {
    if (desk?.features?.length && news) return editionDesk(pages, external, href, esc, desk, news);
    const topics = clusters(pages);
    if (topics.length < 2) return '';
    const leadCount = Math.min(3, Math.ceil(topics.length / 3));
    const features = topics.map(({items},i)=>{
      const {story, page} = items[0];
      const summary = story.tldr || story.text.split('\n')[0];
      return {
        title:story.title, category:story.category || '讨论',
        summary:summary.length>130 ? summary.slice(0,130)+'…' : summary,
        refs:items.map(item=>[item.page.id,item.index+1]), related:[],
        short:page.label+' · '+(story.category || '讨论'),
        art:i<leadCount ? (/光学|光路|OpticsLab/i.test(story.title)?'optics':'waves') : null,
      };
    });
    return editionDesk(pages, external, href, esc, {features}, news);
  }

  function bind(main, desk) {
    const front = main.querySelector('.front');
    if (!front) return;
    const grid = main.querySelector('.daily-overview-grid');
    const feed = front.querySelector('.front-feed');
    feed.append(grid);
    grid.hidden = true;
    const details = [...front.querySelectorAll('details')];
    const saved = history.state?.dailyFeed;
    const remember = (mode = feed.querySelector('[data-feed][aria-pressed="true"]').dataset.feed) => history.replaceState({ ...history.state, dailyFeed: {
      mode, paused:front.dataset.rotationPaused === 'true', lead:front.querySelector('[data-pick][aria-pressed="true"]')?.dataset.pick,
      news:front.querySelector('[data-news][aria-pressed="true"]')?.dataset.news, open: details.map(d => d.open)
    } }, '');
    setupDesk(front, saved, remember);
    const list = front.querySelector('.daily-overview-external-list');
    if (list && list.children.length > 8) {
      const added = new Set(desk?.added);
      const controls = document.createElement('div');
      controls.className = 'front-tabs news-mode';
      list.before(controls);
      const items = [...list.children];
      items.forEach((li,i)=>li.classList.toggle('is-new',added.has(i+1)));
      for (const [key,label] of [['top','精选'],['all','全部 '+items.length],...(added.size?[['added','新增 '+added.size]]:[])]) {
        const btn = document.createElement('button');
        btn.dataset.news=key;
        btn.textContent=label;
        controls.append(btn);
        btn.onclick=()=>{
          for (const b of controls.children) b.setAttribute('aria-pressed',String(b===btn));
          items.forEach((li,i)=>{li.hidden=key==='top'?i>=8:key==='added'&&!added.has(i+1);});
          remember();
        };
      }
      ([...controls.children].find(b=>b.dataset.news===saved?.news) || controls.firstChild).click();
    }
    details.forEach((d, i) => {
      d.open = !!saved?.open[i];
      const opener = d.parentElement.querySelector('.open-feature');
      if (opener) {
        opener.setAttribute('aria-expanded',String(d.open));
        opener.onclick = () => { d.open = !d.open; };
        d.addEventListener('toggle',()=>opener.setAttribute('aria-expanded',String(d.open)));
      }
      d.ontoggle = () => {
        if (front.isConnected) remember(feed.querySelector('[aria-pressed="true"]').dataset.feed);
      };
    });
    for (const button of feed.querySelectorAll('[data-feed]')) {
      button.onclick = () => {
        const mode = button.dataset.feed;
        remember(mode);
        feed.querySelectorAll('[data-feed]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        grid.hidden = mode !== 'groups';
        const count = feed.querySelector('small');
        count.hidden = !grid.hidden;
        feed.querySelector('.front-list').hidden = !grid.hidden;
        feed.querySelectorAll('.front-row').forEach(row => { row.hidden = mode === 'multi' && !row.hasAttribute('data-multi'); });
        count.textContent = feed.querySelectorAll('.front-row:not([hidden])').length;
      };
      if (button.dataset.feed === saved?.mode) button.click();
    }
  }
  (typeof window === 'undefined' ? globalThis : window).DailyFront = { render, bind, clusters, artwork, scorecard, rotateLeads };
})();
