(() => {
  const sources = [...document.querySelectorAll('[data-transcript]')].map(el=>JSON.parse(el.textContent));
  if(!sources.length)return;
  const reader=document.createElement('aside');
  reader.className='transcript';
  reader.hidden=true;
  reader.setAttribute('aria-label','原始讨论');
  reader.innerHTML=`
    <header>
      <div class="tr-line"><h2>原始讨论</h2><small></small>
        <button class="tr-follow" hidden>恢复跟随</button>
        <button class="tr-directory" aria-expanded="false" aria-controls="tr-menu">目录</button>
        <button class="tr-search" aria-controls="tr-query" aria-expanded="false" title="搜索和筛选发言" aria-label="搜索和筛选发言">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        </button>
        <button class="tr-wide">全屏</button>
        <button class="tr-close" aria-label="关闭讨论，返回正文" title="关闭讨论">×</button>
      </div>
      <div class="tr-line tr-query" id="tr-query" hidden>
        <input type="search" placeholder="搜索发言" aria-label="搜索发言">
        <button class="tr-filters" aria-expanded="false" aria-controls="tr-options">筛选</button>
      </div>
      <nav class="tr-menu" id="tr-menu" aria-label="讨论目录" hidden></nav>
      <div class="tr-line tr-options" id="tr-options" hidden>
        <select class="tr-group" aria-label="按群筛选"></select>
        <select class="tr-who" aria-label="按发言人筛选"></select>
        <button class="tr-images" aria-pressed="false">只看图片</button>
      </div>
      <div class="tr-line tr-nav">
        <select class="tr-chapter" aria-label="跳到讨论段落"></select>
        <button class="tr-reset">清除筛选</button>
        <output></output>
        <button class="tr-prev" aria-label="上一条">↑</button><button class="tr-next" aria-label="下一条">↓</button>
      </div>

    </header>
    <div class="tr-scroll" tabindex="0" aria-label="讨论消息"><div class="tr-list"></div>
      <p hidden>没有匹配的发言<br><button class="tr-all">查看全部讨论</button></p>
    </div>`;
  document.body.append(reader);
  const $=s=>reader.querySelector(s);
  const menu=$('.tr-menu'), directory=$('.tr-directory'), group=$('.tr-group'), who=$('.tr-who'), input=$('input'), images=$('.tr-images');
  const chapter=$('.tr-chapter'), scroll=$('.tr-scroll'), list=$('.tr-list'), wide=$('.tr-wide');
  const api=window.AgentHubDiscussion;
  const mobile=matchMedia('(max-width: 959px)');
  const multi=sources.length>1;
  const info=new WeakMap();
  let citation, entries=[], visible=[], active, opener, previousY, full=false, returnRef, paused=false;
  const follow=$('.tr-follow');
  const refs=id=>[...document.querySelectorAll('.talk-ref[data-source="'+id+'"]')];
  const sections=sources.map(s=>{
    const root=document.querySelector('.talk-open[data-source="'+s.id+'"]').closest('.news-copy,.nw-story');
    return {s,root,paragraphs:[...root.querySelectorAll(':scope > p,.story-rest > p,.week-days [data-day-ref]')]};
  });
  const groups=[...new Set(sources.map(s=>s.label))];
  directory.hidden=!multi;
  group.hidden=groups.length<2;
  group.add(new Option('全部群',''));
  for(const label of groups)group.add(new Option(label,label));
  function toggleMenu(on){
    menu.hidden=!on&&!reader.classList.contains('tr-indexed');
    directory.setAttribute('aria-expanded',String(on));
    if(on)menu.querySelector('[aria-current]')?.scrollIntoView({block:'nearest'});
  }
  const search=$('.tr-search'), query=$('.tr-query'), optionsPanel=$('.tr-options');
  function showSearch(show){
    toggleMenu(false);
    query.hidden=!show;
    search.setAttribute('aria-expanded',String(show));
    if(show)input.focus({preventScroll:true});
    else{
      optionsPanel.hidden=true;
      $('.tr-filters').setAttribute('aria-expanded','false');
    }
  }
  search.onclick=()=>{
    if(query.hidden)showSearch(true);
    else{
      showSearch(false);
      if(!$('.tr-reset').hidden){reset();filter(active);}
    }
  };
  directory.onclick=()=>toggleMenu(menu.hidden);
  $('.tr-filters').onclick=()=>{
    toggleMenu(false);
    const panel=$('.tr-options');
    panel.hidden=!panel.hidden;
    $('.tr-filters').setAttribute('aria-expanded',String(!panel.hidden));
  };
  reader.addEventListener('click',e=>{
    if(!e.target.closest('.tr-menu,.tr-directory'))toggleMenu(false);
  });
  const isImages=()=>images.getAttribute('aria-pressed')==='true';
  const number=entry=>Number(entry.dataset.number);
  function layout(){
    const modal=mobile.matches||full;
    document.body.classList.toggle('tr-lock',modal);
    document.body.classList.toggle('tr-split',!modal);
    reader.setAttribute('role',modal?'dialog':'complementary');
    if(modal)reader.setAttribute('aria-modal','true');
    else reader.removeAttribute('aria-modal');
    for(const el of document.querySelectorAll('body > :is(header,main,footer,.skip-news)'))el.inert=modal;
    reader.classList.toggle('tr-indexed',multi&&full&&!mobile.matches);
    toggleMenu(false);
    wide.textContent=full?'双栏':'全屏';
  }
  function select(entry){
    active?.classList.remove('tr-current');
    citation?.removeAttribute('aria-current');
    citation=entry && info.get(entry).ref;
    menu.querySelector('[aria-current]')?.removeAttribute('aria-current');
    if(entry){
      const button=info.get(entry).part.button;
      button.setAttribute('aria-current','true');
      if(reader.classList.contains('tr-indexed'))button.scrollIntoView({block:'nearest'});
    }
    citation?.setAttribute('aria-current','true');
    active=entry;
    active?.classList.add('tr-current');
    const i=visible.indexOf(entry);
    $('output').textContent=(i+1)+' / '+visible.length;
    $('.tr-prev').disabled=i<=0;
    $('.tr-next').disabled=i<0||i===visible.length-1;
    if(entry&&!multi)chapter.value=sources[0].chapters.findLast(([n])=>n<=number(entry))[0];
  }
  function jump(entry,following=false){
    stopMotion();
    select(entry);
    if(!entry)return;
    const viewport=scroll.getBoundingClientRect();
    const rect=entry.getBoundingClientRect();
    const top=rect.top;
    // Leave visible text still while the reader is comparing passages.
    if(following && top>=viewport.top+28 && rect.bottom<=viewport.bottom-36)return;
    // Include the start of a short exchange and its speaker when there is room.
    const start=!multi&&entries[Number(chapter.value)-1];
    const part=info.get(entry).part;
    const context=multi && entry===part.items[0] ? part.section :
      (!chapter.hidden && start) ? start.closest('li') : entry.closest('li');
    const distance=top-context.getBoundingClientRect().top;
    const offset=distance<scroll.clientHeight*.38 ? distance+6 : Math.min(100,scroll.clientHeight*.2);
    const y=scroll.scrollTop+top-scroll.getBoundingClientRect().top-offset;
    if(!following || reduced.matches){scroll.scrollTop=y;return;}
    const delta=Math.abs(y-scroll.scrollTop);
    if(delta<scroll.clientHeight*.65){
      scroll.scrollTo({top:y,behavior:'smooth'});
      autoScrolling=true;
    }else{
      // Avoid racing past several screens of unrelated messages.
      scroll.scrollTop=y;
      reveal=list.animate([{opacity:.55},{opacity:1}],{duration:170,easing:'ease-out'});
    }
  }
  function reset(){
    input.value='';
    who.value=group.value='';
    for(const opt of who.querySelectorAll('optgroup'))opt.hidden=false;
    images.setAttribute('aria-pressed','false');
  }
  function filter(target){
    stopMotion();
    for(const mark of list.querySelectorAll('mark.tr-hit'))mark.replaceWith(mark.textContent);
    list.normalize();
    const q=input.value.trim().toLowerCase();
    const pattern=q?new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'giu'):null;
    const filtered=!!(q||group.value||who.value||isImages());
    $('.tr-reset').hidden=!filtered;
    follow.hidden=!paused||filtered;
    chapter.hidden=multi||filtered||sources[0].chapters.length<2;
    $('.tr-nav').hidden=!filtered && (multi || chapter.hidden);
    $('.tr-filters').classList.toggle('has-filter',!!(group.value||who.value||isImages()));
    visible=entries.filter(el=>{
      const {part,speaker,text}=info.get(el);
      el.hidden=!!((group.value&&group.value!==part.s.label)||(who.value && who.value!==speaker) ||
        (isImages()&&!el.querySelector('.discussion-image')) ||
        (q&&!text.includes(q)));
      if(!el.hidden && q){
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
        const hits=[];
        while(walker.nextNode())if(!walker.currentNode.parentElement.closest('.tr-origin')&&walker.currentNode.data.toLowerCase().includes(q))hits.push(walker.currentNode);
        for(const node of hits){
          const parts=[];
          let start=0;
          for(const match of node.data.matchAll(pattern)){
            const mark=document.createElement('mark');
            mark.className='tr-hit';
            mark.textContent=match[0];
            parts.push(node.data.slice(start,match.index),mark);
            start=match.index+match[0].length;
          }
          node.replaceWith(...parts,node.data.slice(start));
        }
      }
      return !el.hidden;
    });
    for(const part of sections){
      const count=part.items.filter(el=>!el.hidden).length;
      part.section.hidden=!count;
      part.meta.textContent=count+' 条'+part.day;
    }
    let divider;
    for(const li of list.querySelectorAll('.discussion-messages > li')){
      if(li===li.parentElement.firstElementChild)divider=null;
      if(li.matches('.discussion-day')){divider=li;li.hidden=true;continue;}
      const first=li.querySelector('.discussion-entry:not([hidden])');
      li.hidden=!first;
      if(first){
        if(divider)divider.hidden=false;
        li.querySelector('time').textContent=info.get(first).part.s.messages[number(first)-1].time.split(' ').at(-1);
      }
    }
    $('.tr-scroll > p').hidden=!!visible.length;
    jump(visible.includes(target)?target:visible[0]);
  }
  function load(){
    who.add(new Option('全部群友',''));
    if(!multi)chapter.replaceChildren(...sources[0].chapters.map(([n,label])=>new Option('#'+n+'　'+label,n)));
    for(const [i,part] of sections.entries()){
      const {s}=part;
      const section=part.section=document.createElement('section');
      section.className='tr-section';
      section.dataset.id=s.id;
      const button=part.button=document.createElement('button');
      const label=String(i+1).padStart(2,'0')+'　'+s.title;
      button.textContent=label;
      const detail=document.createElement('small');
      detail.textContent=s.label+' · '+s.messages.length+' 条';
      button.append(detail);
      menu.append(button);
      const heading=document.createElement('h3');
      heading.textContent=s.title;
      part.meta=document.createElement('small');
      if(multi){
        const context=document.createElement('div');
        context.className='tr-context';
        const badge=document.createElement('strong');
        badge.textContent=s.label;
        context.append(badge,part.meta,heading);
        section.append(context);
      }
      section.insertAdjacentHTML('beforeend',api.renderList(s.messages,'reader-'+s.id,{sameMinute:true}));
      const days=section.querySelectorAll('.discussion-day');
      part.day='';
      if(days.length===1){
        part.day=' · '+days[0].textContent;
        days[0].remove();
      }
      list.append(section);
      part.items=[...section.querySelectorAll('.discussion-entry')];
      const counts=new Map();
      const citations=new Map();
      for(const ref of refs(s.id))if(!citations.has(+ref.dataset.ref))citations.set(+ref.dataset.ref,ref);
      part.items.forEach((el,j)=>{
        el.dataset.number=j+1;
        el.closest('li').removeAttribute('data-side');
        const ref=citations.get(j+1);
        const id=s.messages[j].speaker;
        counts.set(id,(counts.get(id)||0)+1);
        info.set(el,{part,ref,speaker:multi?s.id+'/'+id:String(id),text:el.textContent.toLowerCase()});
        if(!ref)return;
        const btn=document.createElement('button');
        btn.className='tr-origin';
        btn.textContent='↗';
        btn.title='定位正文引用';
        btn.setAttribute('aria-label','定位第 '+(j+1)+' 条发言在正文中的引用');
        btn.onclick=()=>{
          if(mobile.matches){returnRef=ref;close();return;}
          if(full){full=false;layout();jump(el);}
          pause();
          select(el);
          for(const parent of document.querySelectorAll('details'))if(parent.contains(ref))parent.open=true;
          ref.focus({preventScroll:true});
          ref.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
        };
        el.append(btn);
      });
      entries.push(...part.items);
      // Speaker numbers are local to each transcript.
      const options=multi?document.createElement('optgroup'):who;
      if(multi){options.label=(i+1)+' · '+s.label+' · '+s.title;who.append(options);}
      for(const [id,count] of [...counts].sort(([a],[b])=>a-b))
        options.append(new Option('群友 '+id+' · '+count,multi?s.id+'/'+id:String(id)));
      button.onclick=()=>{
        toggleMenu(false);
        pause();
        reset();
        filter(part.items[0]);
        history.replaceState(history.state,'','#'+s.id);
        scroll.focus({preventScroll:true});
      };
    }
    $('small').textContent=multi?entries.length+' 条 · '+groups.length+' 个群':
      sources[0].label+' · '+entries.length+' 条'+sections[0].day;
    images.hidden=!list.querySelector('.discussion-image');
  }
  let timer, baseline, readingPosition, reveal, autoScrolling=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function stopMotion(){
    clearTimeout(timer);
    reveal?.cancel();
    if(autoScrolling)scroll.scrollTo({top:scroll.scrollTop,behavior:'instant'});
    autoScrolling=false;
  }
  scroll.addEventListener('scrollend',()=>{autoScrolling=false;});
  const split=()=>!reader.hidden && !mobile.matches && !full;
  const rectTop=el=>el.getBoundingClientRect().top;
  function followArticle(){
    if(!split() || !$('.tr-reset').hidden || paused)return;
    const line=innerHeight*.42;
    const section=sections.findLast(({root})=>rectTop(root)<=line)||sections[0];
    const {s,paragraphs}=section;
    const shown=paragraphs.filter(p=>p.getClientRects().length);
    if(!shown.length)return;
    // On tall screens the final paragraph may never reach the reading line.
    const end=document.documentElement.scrollHeight-innerHeight;
    const firstY=rectTop(shown[0])+scrollY;
    const lastY=rectTop(shown.at(-1))+scrollY;
    const start=Math.max(0,firstY-line);
    const finish=Math.min(end,lastY-line);
    const y=finish>start && lastY-line>end
      ? firstY+(lastY-firstY)*Math.max(0,(scrollY-start)/(finish-start))
      : Math.min(scrollY+line,shown.length>1?lastY:Infinity);
    const p=shown.findLast(el=>rectTop(el)+scrollY<=y+1)||shown[0];
    const cites=[...p.querySelectorAll('.talk-ref')];
    const fraction=Math.max(0,Math.min(1,(y-scrollY-rectTop(p))/p.offsetHeight));
    const ref=cites[Math.min(cites.length-1,Math.floor(fraction*cites.length))];
    const progress=(y-firstY)/Math.max(1,lastY+shown.at(-1).offsetHeight-firstY);
    const n=Number(p.dataset.dayRef)||(ref?Number(ref.dataset.ref):Math.min(s.messages.length,1+Math.floor(Math.max(0,progress)*s.messages.length)));
    const target=section.items[n-1];
    if(active!==target)jump(target,true);
    const hash='#'+s.id+(ref?'-message-'+n:'');
    if(location.hash!==hash)history.replaceState(history.state,'',hash);
  }
  function settle(){
    if(!split())return;
    const el=document.elementFromPoint(document.querySelector('.news-main').getBoundingClientRect().left+24,innerHeight*.42)?.closest('p,h1,h2,.news-copy,.nw-story');
    readingPosition=el?{el,top:rectTop(el)}:null;
    followArticle();
  }
  window.addEventListener('scroll',()=>{
    if(!split()||scrollY===baseline)return;
    baseline=previousY=scrollY;
    readingPosition=null;
    clearTimeout(timer);
    // Resolve one destination per reading pause, never one per wheel event.
    timer=setTimeout(settle,125);
  },{passive:true});
  function pause(){
    stopMotion();
    paused=true;
    follow.hidden=!$('.tr-reset').hidden;
  }
  follow.onclick=()=>{
    paused=false;
    follow.hidden=true;
    followArticle();
  };
  scroll.addEventListener('wheel',e=>{if(e.deltaY)pause();},{passive:true});
  scroll.addEventListener('touchmove',pause,{passive:true});
  scroll.addEventListener('pointerdown',e=>{if(e.target===scroll)pause();},{passive:true});
  scroll.addEventListener('keydown',e=>{
    if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))pause();
  });
  function open(s,n,button){
    const entering=reader.hidden;
    if(entering){
      if(!entries.length)load();
      previousY=scrollY;
      readingPosition=null;
      reader.hidden=false;
      layout();
    }
    if(button){
      opener=button;
      const hash='#'+s.id+(n?'-message-'+n:'');
      history[entering?'pushState':'replaceState']({...history.state,discussion:entering||history.state?.discussion},'',hash);
      const rect=button.getBoundingClientRect();
      if(!mobile.matches&&(rect.bottom>innerHeight||rect.top<64))button.scrollIntoView({block:'center'});
    }
    showSearch(false);
    paused=false;
    reset();
    const part=sections.find(part=>part.s===s);
    const target=part.items[n-1]||part.items[0];
    if(visible.length!==entries.length || !$('.tr-reset').hidden)filter(target);
    else jump(target);
    follow.hidden=true;
    if(!button && n && citation){
      const parent=citation.closest('details');
      if(parent)parent.open=true;
      citation.scrollIntoView({block:'center'});
      opener=citation;
    }
    baseline=scrollY;
    stopMotion();
    if(entering){
      // The automatic focus transfer supports keyboard scrolling. Keep the
      // focus ring for later Tab navigation, not the initial deep link.
      scroll.dataset.entering='';
      scroll.addEventListener('blur',()=>delete scroll.dataset.entering,{once:true});
      scroll.focus({preventScroll:true});
    }
  }
  function hide(){
    stopMotion();
    if(reader.hidden)return;
    reader.hidden=true;
    citation?.removeAttribute('aria-current');
    full=false;
    document.body.classList.remove('tr-lock','tr-split');
    for(const el of document.querySelectorAll('body > :is(header,main,footer,.skip-news)'))el.inert=false;
    for(const media of reader.querySelectorAll('audio,video'))media.pause();
    const ref=returnRef;
    returnRef=null;
    if(ref){
      for(const parent of document.querySelectorAll('details'))if(parent.contains(ref))parent.open=true;
      requestAnimationFrame(()=>ref.scrollIntoView({block:'center'}));
    }else if(readingPosition){
      const {el,top}=readingPosition;
      requestAnimationFrame(()=>scrollBy(0,rectTop(el)-top));
    }else scrollTo(0,previousY);
    (ref||opener||document.querySelector('[data-talk]'))?.focus({preventScroll:true});
  }
  function close(){
    if(history.state?.discussion)history.back();
    else {
      if(!readingPosition && !returnRef && opener?.matches('.talk-ref'))returnRef=opener;
      history.replaceState(history.state,'',location.pathname+location.search);
      hide();
    }
  }
  function sync(){
    const match=location.hash.match(/^#(talk-\d+)(?:-message-(\d+))?$/);
    const s=match&&sources.find(s=>s.id===match[1]);
    if(s)open(s,Number(match[2]));
    else hide();
  }
  window.addEventListener('popstate',sync);
  mobile.onchange=()=>{stopMotion();if(!reader.hidden)layout();};
  document.addEventListener('click',event=>{
    const btn=event.target.closest('[data-source],[data-talk]');
    if(btn)open(sources.find(s=>s.id===btn.dataset.source)||sources[0],Number(btn.dataset.ref),btn);
  });
  list.onclick=e=>{
    const btn=e.target.closest('button,[data-lightbox-src]');
    if(!btn)return;
    if(btn.dataset.forwardId)api.openForwardModal(btn.dataset.forwardId);
    else if(btn.dataset.lightboxSrc&&!e.metaKey&&!e.ctrlKey){
      e.preventDefault();
      api.openLightbox(btn.dataset.lightboxSrc,btn.dataset.lightboxAlt);
    }else if(btn.dataset.messageTarget){
      const target=document.getElementById(btn.dataset.messageTarget);
      pause();reset();filter(target);
      target.focus({preventScroll:true});
    }else if(btn.matches('.discussion-quote'))btn.setAttribute('aria-expanded',String(btn.getAttribute('aria-expanded')!=='true'));
  };
  chapter.onchange=()=>{pause();jump(entries[chapter.value-1]);};
  group.onchange=()=>{
    who.value='';
    for(const [i,opt] of [...who.querySelectorAll('optgroup')].entries())
      opt.hidden=!!group.value&&sections[i].s.label!==group.value;
    filter();
  };
  input.oninput=who.onchange=()=>filter();
  images.onclick=()=>{images.setAttribute('aria-pressed',String(!isImages()));filter();};
  $('.tr-reset').onclick=$('.tr-all').onclick=()=>{reset();filter(active);};
  function step(delta){
    if($('.tr-reset').hidden)pause();
    jump(visible[visible.indexOf(active)+delta]);
  }
  $('.tr-prev').onclick=()=>step(-1);
  $('.tr-next').onclick=()=>step(1);
  $('.tr-close').onclick=close;
  wide.onclick=()=>{full=!full;layout();baseline=scrollY;jump(active);};
  document.addEventListener('keydown',e=>{
    if(reader.hidden||document.querySelector('dialog[open]')||e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();if(directory.getAttribute('aria-expanded')==='true'){toggleMenu(false);directory.focus();}else if(!query.hidden){search.click();search.focus();}else close();}
    if(e.target===input && e.key==='Enter' && visible.length){
      e.preventDefault();
      jump(visible[(visible.indexOf(active)+(e.shiftKey?-1:1)+visible.length)%visible.length]);
    }
  });
  scroll.onscroll=()=>{
    if(reader.hidden||autoScrolling||!visible.length)return;
    const box=scroll.getBoundingClientRect();
    if(active){
      const a=active.getBoundingClientRect();
      if(a.top<box.bottom && a.bottom>box.top)return;
    }
    let lo=0,hi=visible.length-1;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(visible[mid].getBoundingClientRect().bottom<=box.top)lo=mid+1;
      else hi=mid;
    }
    select(visible[lo]);
  };
  sync();
})();
