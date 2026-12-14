(()=>{
  const root=document.querySelector('.issue-history');
  if(!root)return;
  const input=root.querySelector('input');
  const reset=root.querySelector('.history-status button');
  const months=[...root.querySelectorAll('.history-months button')];
  const cards=[...root.querySelectorAll('.news-archive a')].map(a=>({
    a,titles:JSON.parse(a.dataset.titles),
    date:a.dataset.start+' '+a.querySelector('time').dateTime+' '+a.querySelector('time').textContent
  }));
  const url=new URL(location.href);
  let month=months.find(b=>b.dataset.month===url.searchParams.get('month'))?.dataset.month||'';
  input.value=url.searchParams.get('q')||'';
  const normalize=s=>s.toLowerCase().replace(/(\d+)月(\d+)日?/g,(_,m,d)=>m.padStart(2,'0')+d.padStart(2,'0')).replace(/[\s./年-]/g,'');
  function update(){
    const query=normalize(input.value);
    let count=0,matched=0;
    root.querySelectorAll('.history-matches').forEach(el=>el.remove());
    for(const button of months)button.setAttribute('aria-pressed',String(button.dataset.month===month));
    for(const {a,titles,date} of cards){
      a.hidden=!!month&&month!==a.dataset.month;
      if(a.hidden)continue;
      const matches=!query||normalize(date).includes(query)?null:titles.filter(([title])=>normalize(title).includes(query));
      if(matches){
        if(!matches.length){a.hidden=true;continue}
        const links=document.createElement('div');
        links.className='history-matches';
        for(const [title,url] of matches){
          const link=document.createElement('a');
          link.href=url;
          link.textContent=title;
          links.append(link);
        }
        a.after(links);
        matched+=matches.length;
      }
      count++;
    }
    root.querySelector('output').textContent='共 '+count+' 期'+(matched?' · '+matched+' 个相关话题':'');
    root.querySelector('.history-empty').hidden=count>0;
    reset.hidden=!month&&!input.value;
    for(const [k,v] of [['month',month],['q',input.value.trim()]])v?url.searchParams.set(k,v):url.searchParams.delete(k);
    for(const tab of root.querySelectorAll('.history-heading a'))tab.setAttribute("href",tab.pathname+url.search);
    if(url.href!==location.href)history.replaceState(history.state,'',url);
  }
  for(const button of months)button.onclick=()=>{month=button.dataset.month;update()};
  input.oninput=update;
  reset.onclick=()=>{month=input.value='';update();input.focus()};
  update();
})();
