(() => {
  const legacy=document.querySelector('#legacy');
  if(legacy){
    const {channel,urls,overview}=JSON.parse(legacy.textContent);
    const match=location.hash.match(/^#(topic|discussion)-(\d+)(?:-(day-\d{4}-\d{2}-\d{2}))?$/);
    const article=match && urls[Number(match[2])-1];
    const anchor=overview && /^#(?:focus-\d+|section-(?:group-\d+|external))$/.test(location.hash)
      ?location.hash.replace('#section-','#'):'';
    location.replace(article ? article+(match[1]==='discussion'?'#talk-0':match[3]?'#'+match[3]:'') : channel+anchor);
    return;
  }
  const channels=document.querySelector('.channels-toggle');
  if(channels){
    const bar=channels.parentElement;
    const close=()=>channels.setAttribute('aria-expanded','false');
    channels.onclick=()=>channels.setAttribute('aria-expanded',String(channels.getAttribute('aria-expanded')!=='true'));
    bar.addEventListener('keydown',e=>{
      if(e.key==='Escape' && channels.getAttribute('aria-expanded')==='true'){
        close();
        channels.focus();
      }
    });
    document.addEventListener('click',e=>{if(!bar.contains(e.target))close()});
    bar.addEventListener('focusout',e=>{if(e.relatedTarget && !bar.contains(e.relatedTarget))close()});
  }
  const front=document.querySelector('.news-home');
  if(front){
    const directory=front.querySelector('.issue-nav');
    if(directory){
      const links=[...directory.querySelectorAll('a:not([href="#top"])')];
      const sections=links.map(a=>document.getElementById(a.hash.slice(1)));
      let active,frame;
      function markSection(){
        frame=0;
        const edge=directory.offsetHeight+Math.min(140,innerHeight*.22);
        const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
        const i=bottom && scrollY>0 ? links.length-1 : Math.max(0,sections.findLastIndex(s=>s.getBoundingClientRect().top<=edge));
        if(active===links[i])return;
        active?.removeAttribute('aria-current');
        active=links[i];
        active?.setAttribute('aria-current','location');
      }
      const schedule=()=>{if(!frame)frame=requestAnimationFrame(markSection)};
      window.addEventListener('scroll',schedule,{passive:true});
      window.addEventListener('pageshow',schedule);
      new ResizeObserver(schedule).observe(front);
      markSection();
    }
    const selected=key=>front.querySelector('[data-'+key+'][aria-pressed=true]')?.dataset[key];
    const remember=()=>history.replaceState({...history.state,
      lead:selected('pick'), paused:front.dataset.rotationPaused==='true',
      feed:selected('feed')
    },'',/^#focus-/.test(location.hash)?'#focus-'+selected('pick'):location.href);
    const focus=location.hash.match(/^#focus-(\d+)$/);
    const saved=focus?{...history.state,lead:focus[1],paused:true}:history.state;
    if(front.querySelector('.desk-leads')) window.DailyFront.rotateLeads(front,saved,remember);
    function bindFilter(key,apply){
      const buttons=[...front.querySelectorAll('[data-'+key+']')];
      if(!buttons.length){apply('all');return;}
      function select(button){
        for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
        apply(button.dataset[key]);
      }
      for(const button of buttons)button.onclick=()=>{select(button);remember();};
      select(buttons.find(b=>b.dataset[key]===history.state?.[key])||buttons[0]);
    }
    if(front.querySelector('#community'))bindFilter('feed',mode=>{
      const grouped=mode==='groups';
      front.querySelector('.story-list').hidden=grouped;
      front.querySelector('.group-list').hidden=!grouped;
      const list=front.querySelector('.story-list');
      const cards=[...list.children];
      const hot=mode==='hot';
      cards.sort((a,b)=>(hot && b.dataset.heat-a.dataset.heat)||a.dataset.rank-b.dataset.rank);
      if(cards.some((c,i)=>c!==list.children[i]))list.replaceChildren(...cards);
      const visible=cards.filter(card=>{
        card.hidden=mode==='multi'&&!card.hasAttribute('data-multi');
        return !card.hidden;
      });
      // Keep both cards in each desktop row at the same density.
      const scores=visible.map(c=>Number(hot?c.dataset.heat:c.dataset.score));
      const mean=scores.reduce((a,b)=>a+b,0)/(scores.length||1);
      visible.forEach((card,i)=>{
        const first=i-i%2;
        const pair=(scores[first]+(scores[first+1]??scores[first]))/2;
        card.dataset.tier=visible.length<5?'normal':pair>=mean+12?'major':pair<=mean-6?'brief':'normal';
        card.querySelector('.story-index').textContent=String(i+1).padStart(2,'0');
      });
      front.querySelector('#community .front-head h2').firstChild.textContent=grouped?'按群浏览 ':'社区专题 ';
      const count=front.querySelector('#community .front-head small');
      count.textContent=grouped?front.querySelectorAll('.group-shelf').length+' 个群':visible.length;
    });
    if(front.classList.contains('week-home')){
      const group=location.hash.match(/^#group-\d+$/);
      if(group && !history.state?.feed){
        front.querySelector('[data-feed="groups"]')?.click();
        document.getElementById(group[0].slice(1))?.scrollIntoView();
      }
      if(location.hash==='#external')front.querySelector('#news')?.scrollIntoView();
      front.addEventListener('click',e=>{
        if(!e.target.closest('a'))return;
        const lead=e.target.closest('[data-lead]');
        const shelf=e.target.closest('[data-group]');
        if(lead||shelf)history.replaceState({...history.state,feed:selected('feed'),lead:selected('pick'),paused:true},'',
          lead?'#focus-'+lead.dataset.lead:'#'+shelf.dataset.group);
      });
    }
  }
  // Only morph a headline into the same article, never an unrelated card.
  function connectLead(transition,other){
    if(!transition)return;
    // Rapid back/forward navigation can cancel the snapshot before it is ready.
    transition.ready.catch(error=>{
      if(error.name!=='AbortError' && error.name!=='InvalidStateError')throw error;
    });
    if(!other)return;
    const lead=document.querySelector('.front-lead:not([hidden])');
    const link=lead?.querySelector('h1 a');
    const url=new URL(other);
    if(!lead || url.origin!==location.origin)return;
    const root = document.querySelector('meta[name="agenthub-root"]')?.content || '/';
    const relPath = url.pathname.startsWith(root) ? url.pathname.slice(root.length) : url.pathname.replace(/^\/+/, '');
    if(link ? link.pathname!==url.pathname : !/^(?:edition\/|daily\/|$)/.test(relPath))return;
    lead.classList.add('lead-continuity');
    const clear=()=>lead.classList.remove('lead-continuity');
    transition.finished.then(clear,clear);
  }
  window.addEventListener('pageswap',e=>connectLead(e.viewTransition,e.activation?.entry?.url));
  window.addEventListener('pagereveal',e=>connectLead(e.viewTransition,window.navigation?.activation?.from?.url));
  const plain=e=>!e.button&&!e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey;
  const toc=document.querySelector('.in-this');
  const toggle=document.querySelector('.toc-toggle');
  const items=toc?[...toc.querySelectorAll('a')].map(a=>({a,h:document.getElementById(a.hash.slice(1))})):[];
  let current;
  function showToc(open){
    toc.classList.toggle('toc-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    if(open)current?.a.focus({preventScroll:true});
    if(open&&current)toc.scrollTop=current.a.offsetTop-toc.clientHeight/3;
  }
  if(toc){
    const columns=toc.parentElement,trail=toggle.parentElement;
    const dock=()=>{
      const parent=toggle.offsetWidth?trail:columns;
      if(parent===toc.parentElement)return;
      showToc(false);
      if(parent===trail)trail.append(toc);
      else columns.prepend(toc);
    };
    dock();
    new ResizeObserver(dock).observe(toggle);
    toggle.onclick=()=>showToc(!toc.classList.contains('toc-open'));
    document.addEventListener('click',e=>{
      if(!toc.contains(e.target)&&!toggle.contains(e.target))showToc(false);
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&toc.classList.contains('toc-open')){
        e.stopImmediatePropagation();
        showToc(false);
        toggle.focus({preventScroll:true});
      }
    },true);
  }
  // A local contents jump changes the reading position, not the Back destination.
  for(const link of document.querySelectorAll('.in-this a,.issue-switch a[href^="#"],.news-footer a[href="#main"]')){
    link.addEventListener('click',e=>{
      const el=document.getElementById(link.hash.slice(1));
      if(!plain(e)||!el)return;
      e.preventDefault();
      if(toc?.contains(link)){
        showToc(false);
        el.tabIndex=-1;
        el.focus({preventScroll:true});
      }
      if(!history.state?.discussion&&!document.body.classList.contains('tr-split'))history.replaceState(history.state,'',link.hash);
      el.scrollIntoView({block:'start'});
      if(toc?.contains(link))requestAnimationFrame(refreshReading);
    });
  }
  let refreshReading;
  const progress=document.querySelector('.news-trail progress');
  if(progress){
    const article=document.querySelector('.news-article');
    const refresh=()=>{
      const box=article.getBoundingClientRect();
      if(items.length){
        const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
        const linked=atEnd&&items.find(item=>item.a.hash===location.hash&&item.h.getBoundingClientRect().top>=50);
        const next=linked||(atEnd?items.at(-1):items.findLast(item=>item.h.getBoundingClientRect().top<=Math.max(90,innerHeight*.23)));
        if(next!==current){
          current?.a.removeAttribute('aria-current');
          current=next;
          if(current){
            current.a.setAttribute('aria-current','location');
            if(!toggle.offsetWidth){
              const y=current.a.offsetTop;
              if(y<toc.scrollTop||y+current.a.offsetHeight>toc.scrollTop+toc.clientHeight)
                toc.scrollTop=y-toc.clientHeight/3;
            }
          }
        }
      }
      progress.value=Math.max(0,Math.min(100,100*(64-box.top)/Math.max(1,box.height-innerHeight+64)));
    };
    refreshReading=refresh;
    new ResizeObserver(refresh).observe(article);
    window.addEventListener('scroll',refresh,{passive:true});
    refresh();
  }
  const copy=document.querySelector('[data-copy]');
  if(copy)copy.onclick=async()=>{
    try {await navigator.clipboard.writeText(location.origin+location.pathname); copy.textContent='已复制';}
    catch {copy.textContent='请复制地址栏链接';}
    setTimeout(()=>copy.textContent='复制链接',2000);
  };
  const back=document.querySelector('.news-back');
  if(back){
    const nav=window.navigation;
    const previous=nav?.entries().slice(0,nav.currentEntry.index).reverse()
      .find(entry=>!entry.url || new URL(entry.url).pathname!==location.pathname);
    const from=previous?.url || document.referrer;
    const ref=from && new URL(from);
    const root = document.querySelector('meta[name="agenthub-root"]')?.content || '/';
    const refRel = ref ? (ref.pathname.startsWith(root) ? ref.pathname.slice(root.length) : ref.pathname.replace(/^\/+/, '')) : '';
    const labels={agents:'返回 接入指南',library:'返回资料库',channel:'返回频道',find:'返回搜索',weeks:'返回周报',archive:'返回往期',article:'返回上篇',daily:'返回日报',edition:'返回日报','':'返回日报'};
    const label=ref && labels[refRel.split('/')[0]];
    if(ref && ref.origin===location.origin && label && ref.pathname!==location.pathname){
      back.href=ref.href;
      back.textContent='← '+label;
    }
    back.onclick=e=>{
      if(!plain(e))return;
      e.preventDefault();
      if(previous && previous.url===back.href)nav.traverseTo(previous.key);
      else if(!nav && from===back.href && history.length>1)history.go(history.state?.discussion?-2:-1);
      else location.replace(back.href);
    };
  }
  const details=[...document.querySelectorAll('.news-article details')];
  for(const [i,d] of details.entries()){
    if(history.state?.expanded?.includes(i) || (d.id && location.hash==='#'+d.id))d.open=true;
    d.addEventListener('toggle',()=>{
      history.replaceState({...history.state,expanded:details.flatMap((node,j)=>node.open?[j]:[])},'');
    });
  }
})();
