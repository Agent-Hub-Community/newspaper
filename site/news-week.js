(() => {
  const plain=e=>e.button===0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
  // Traverse the existing list entry, even after Previous/Next. Never infer
  // history depth from cross-origin entries or unrelated pages.
  const back=document.querySelector('.nw-crumb a');
  if(back){
    const root = document.querySelector('meta[name="agenthub-root"]')?.content || '/';
    const week=back.pathname;
    const labels={[root+'agents/']:'接入指南',[root+'library/']:'资料库',[root+'weeks/archive/']:'往期周报',[root+'find/']:'搜索结果',[root+'archive/']:'往期目录',[root+'weeks/']:'周报总览',[week]:'周报总览'};
    const nav=window.navigation;
    const previous=nav ? nav.entries().slice(0,nav.currentEntry.index).reverse()
      : document.referrer && history.length>1 ? [{url:document.referrer}] : [];
    let origin;
    for(const entry of previous){
      if(!entry.url)break;
      const url=new URL(entry.url);
      if(url.origin!==location.origin)break;
      if(url.pathname.startsWith(root+'weeks/channel/'))labels[url.pathname]='周报频道';
      if(labels[url.pathname]){
        origin=entry;
        back.href=url.href;
        const label=url.hash.startsWith('#focus-')?'本周追踪':
          url.hash.startsWith('#group-') || url.hash==='#external'?'本期目录':labels[url.pathname];
        back.textContent='← 返回'+label;
        break;
      }
      if(!url.pathname.startsWith(week))break;
    }
    back.addEventListener('click',e=>{
      if(!plain(e))return;
      e.preventDefault();
      if(!origin)location.replace(back.href);
      else if(nav)nav.traverseTo(origin.key);
      else history.back();
    });
  }
})();
