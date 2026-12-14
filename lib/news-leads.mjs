// Editorial selections stay first. Measure breadth only within the same
// topic (an edited cluster, or a shared paper / project identifier).
export function concentrated(items) {
  const groups=new Set(items.map(t=>t.page.id));
  const days=new Set(items.flatMap(t=>(t.story.timeline||[]).map(d=>d.date)));
  const messages=items.reduce((n,{story})=>n+(story.discussionMeta?.count||story.discussion?.length||0),0);
  const breadth=groups.size-1;
  const continuity=Math.max(0,days.size-1);
  // A crowded single conversation alone isn't evidence of recurring coverage.
  const score=Math.max(1.4*breadth,continuity)*Math.log2(1+messages);
  return messages>=10 && score>=10 ? score : 0;
}

export function leadName(title){
  if(title.includes('后量子'))return '后量子迁移';
  if(title.includes('Harbor')&&title.includes('Astra'))return 'Astra 实测';
  if(title.includes('Claude')&&title.includes('Gemini'))return '模型切换';
  const term=title.match(/(?:[A-Za-z][A-Za-z0-9².-]{2,})(?: [0-9.]+)?/);
  if(term && !/^(The|Agent|code)$/i.test(term[0]))return term[0];
  const phrase=title.replace(/^[“「《]/,'').split(/[，。！？：、]/)[0];
  return Array.from(phrase).length>8?Array.from(phrase).slice(0,7).join('')+'…':phrase;
}

export function weeklyLeads(pages,selected,clusters){
  const covered=new Set(selected.flatMap(f=>f.stops.map(t=>t.page.stories[t.index])));
  const extra=[];
  for(const {items} of clusters(pages.filter(p=>p.id!=='external'))){
    if(items.some(t=>covered.has(t.story)))continue;
    const score=concentrated(items);
    if(!score)continue;
    const stops=items.flatMap(({story,page,index})=>{
      const dates=story.timeline?.length?story.timeline.map(t=>t.date):story.dates||[];
      return dates.map(date=>({date,page,index}));
    }).sort((a,b)=>a.date.localeCompare(b.date));
    if(!stops.length)continue;
    // One shortcut per group for shared reports; a single article can
    // instead point to all of its dated timeline entries.
    const links=items.length===1?stops:stops.filter((t,i)=>stops.findIndex(x=>x.page===t.page)===i);
    const title=links[0].page.stories[links[0].index].title;
    extra.push({score,title,label:leadName(title),stops:links,automatic:true});
  }
  return [...selected,...extra.sort((a,b)=>b.score-a.score)];
}
