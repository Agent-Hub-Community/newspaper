import {createHash} from 'node:crypto';

// Editorial annotations are invalidated if either the copy or message order changes.
const annotations = {
  '6f5f44db1ff4b8': {
    paragraphs:[[1,5,7],[15,18,30,33],[51,59,60,69],[74,79,81]],
    chapters:[[1,'招聘与评测缺口'],[8,'让 Agent 玩游戏的成本'],[23,'如何衡量好玩和打击感'],[37,'谁来做行业评测'],[59,'专家数据的成本'],[72,'GameBench 与 HCI']]
  }
};
const normalize = s=>s.toLowerCase().replace(/[\s\p{P}]/gu,'');
export function discussionGuide(story) {
  const messages=story.discussion || [];
  if(!messages.length)return {paragraphs:[],chapters:[],points:[]};
  const key=createHash('sha256').update(JSON.stringify([story.text,messages.map(m=>m.text)])).digest('hex').slice(0,14);
  const edited=annotations[key];
  const points=(story.points||[]).map(({text,refs})=>({
    text,refs:[...new Set((refs||[]).filter(n=>Number.isInteger(n)&&n>0&&n<=messages.length))]
  })).filter(p=>p.refs.length);
  const texts=messages.map(m=>normalize(m.text||''));
  const paragraphs=edited?.paragraphs || story.text.trim().split(/\n+/).map(p=>{
    const refs=new Set();
    for(const [,quote] of p.matchAll(/“([^”]+)”/gu)){
      const q=normalize(quote);
      if(q.length<8)continue;
      const hits=texts.flatMap((t,i)=>t.includes(q)?[i+1]:[]);
      if(hits.length===1)refs.add(hits[0]);
    }
    return [...refs];
  });
  if(edited)return {...edited,points:[]};
  const chapters=[];
  const starts=new Map(points.map(p=>[Math.min(...p.refs),p.text]));
  messages.forEach((m,i)=>{
    const date=m.time.split(' ')[0];
    const dayBreak=i && m.time.includes(' ') && !messages[i-1].time.startsWith(date+' ');
    if(!i || dayBreak || starts.has(i+1) || i+1-chapters.at(-1)[0]>=20)
      chapters.push([i+1,starts.get(i+1)||m.time]);
  });
  return {paragraphs,chapters,points};
}

export const cite=(id,n)=>`<button class="talk-ref" data-source="${id}" data-ref="${n}" aria-label="查看第 ${n} 条原始发言">${n}</button>`;
export function discussionLink(story,label,index,guide,esc) {
  const messages=story.discussion;
  if(!messages?.length)return '';
  const id='talk-'+index;
  const count=new Set(messages.map(m=>m.speaker)).size;
  const points=guide.points.map(p=>`<li>${esc(p.text)} ${p.refs.map(n=>cite(id,n)).join('')}</li>`).join('');
  const data=JSON.stringify({id,label,title:story.title,messages,chapters:guide.chapters}).replaceAll('<','\\u003c');
  return `<div class="talk-source">
    <script type="application/json" data-transcript>${data}</script>
    <button class="talk-open" data-source="${id}"><strong>原始讨论</strong><span>${esc(label)} · ${messages.length} 条 · ${count} 人</span><span aria-hidden="true">→</span></button>
    ${points?`<details class="talk-points"><summary>按要点查原话 · ${guide.points.length}</summary><ul>${points}</ul></details>`:''}
  </div>`;
}
