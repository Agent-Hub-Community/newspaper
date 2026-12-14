// Consolidate links across reports. Repeated references are evidence of a
// shared subject, not independent validation of the claims in those reports.
export function readingLinks(rows, daily, esc, outline) {
  const refs=new Map(), reports=new Map();
  const tokens=new Set(rows.flatMap(r=>(r.story.title||'').toLowerCase().match(/[a-z][a-z0-9.-]{3,}/g)||[]));
  const related=label=>[...tokens].some(token=>label.toLowerCase().includes(token));
  for(const row of rows){
    for(const ref of [...(row.story.resources||[]),...(row.story.sources||[])]){
      if(!/^https?:\/\//i.test(ref.url)||!URL.canParse(ref.url))continue;
      const url=new URL(ref.url);
      const key=url.href.replace(/\/$/,'');
      const title=ref.label||ref.publisher||url.hostname;
      const entry=refs.get(key)||{url:url.href,title,kind:ref.kind,host:url.hostname.replace(/^www\./,''),owners:new Set()};
      entry.owners.add(row);
      refs.set(key,entry);
    }
    for(const report of daily?.(row.p,row.story)||[])reports.set(report.url,report);
  }
  if(!refs.size&&!reports.size)return '';
  const all=[...refs.values()];
  const rank=r=>100*r.owners.size+10*Number(related(r.title))+
    ({paper:4,repo:3,code:3,project:2,demo:1}[r.kind]||0);
  all.sort((a,b)=>rank(b)-rank(a));
  const strongest=all[0];
  const shared=strongest?.owners.size>1;
  const main=strongest && (shared || all.length===1 || related(strongest.title) || (rows.length===1&&all.length<=3)) ? all.shift():null;
  const purpose=r=>({paper:'读原论文',repo:'查看代码',code:'查看代码',project:'查看项目',demo:'查看演示'}[r.kind]||'查看原文');
  const external=r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(r.title)}</b><span>${esc(r.host)} ↗</span></a>`;
  const group=(id,title,list)=>list.length?`<details id="${id}"><summary>${title} <small>${list.length}</small></summary>${list.join('')}</details>`:'';
  const articles=[...reports.values()].sort((a,b)=>Number(related(b.title))-Number(related(a.title)));
  outline?.push({id:'further',title:'延伸阅读',meta:[refs.size&&refs.size+' 份资料',reports.size&&reports.size+' 篇日报'].filter(Boolean).join(' · ')});
  return `<section class="reading-sources reading-end"><h2 id="further">延伸阅读</h2>
    ${main?`<div class="reading-primary"><small>${purpose(main)}</small>${external(main)}</div>`:''}
    ${group('sources',main?'其他资料':'相关资料',all.map(external))}
    ${group('daily-links','同期日报',articles.map(r=>`<a href="${esc(r.url)}"><b>${esc(r.title)}</b><span>${esc(r.date.slice(5).replace('-','.'))} ↗</span></a>`))}
  </section>`;
}
