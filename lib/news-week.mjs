import {archive} from './news-archive.mjs';
import {readingLinks} from './news-reading.mjs';
import {createHash} from 'node:crypto';
import {eventGroups,eventCopy,focusEditionTopic} from './news-events.mjs';
import {weeklyLeads} from './news-leads.mjs';
import {discussionGuide,discussionLink} from './news-discussion.mjs';
import {storyArt} from './news-art.mjs';
import {weeklyFocus} from './weekly-focus.mjs';

const day = date => date.slice(5).replace('-', '.');
const period = w => w.start.replaceAll('-', '.') + ' – ' + day(w.end);
const dates = s => [...new Set([...(s.dates || []),...(s.timeline || []).map(t=>t.date)])].sort();
const keyUrl = value => {
  try {
    const url = new URL(value);
    if (!url.pathname.slice(1) || url.hostname === 'mp.weixin.qq.com' && !url.search && url.pathname === '/s') return null;
    return url.origin + url.pathname.replace(/\/$/,'') + url.search;
  } catch { return null; }
};

export async function writeWeeks({weeklies,editions,write,esc,articleUrl,reader,paragraph,front,planFront,supplements,base='/'}) {
  if (!weeklies.length) return;
  const u = p => base + String(p || '').replace(/^\/+/, '');
  const home = w => u('weeks/' + w.end + '/');
  const path = (w,p,i) => home(w) + p.id + '/' + (i+1) + '/';
  const daily = new Map(editions.map(e=>[e.date,e]));
  const dailyLinks = (page,story) => dates(story).flatMap(date=>{
    const from = daily.get(date)?.pages.find(p=>p.id===page.id);
    const keys = new Set((story.resources || []).map(r=>keyUrl(r.url)).filter(Boolean));
    return (from?.stories || []).filter(s=>s.text?.trim()).flatMap((s,i)=>{
      const shared = [...(s.resources || []),...(s.links || [])].some(r=>keys.has(keyUrl(r.url)));
      const pinned = ['AAAWorld','GameAtlas','Harness²','MiniMax M4'].some(name=>story.title.includes(name)&&s.title.includes(name));
      if (!(shared || pinned || s.title===story.title)) return [];
      return [{date,title:s.title,url:articleUrl(date,page.id,i+1)}];
    });
  });
  const archives=[];
  function summary(s){
    const text=s.text.trim().split(/\n/)[0];
    const sentence=text.match(/^.{32,100}?[。！？](?:”)?/u)?.[0];
    if(sentence)return sentence;
    if(text.length<=100)return text;
    return Array.from(text).slice(0,92).join('').replace(/[，、；。]$/,'')+'…';
  }
  const files = list => (list || []).map(a=>{
    const url = a.src || a.href;
    const label = esc(a.caption || a.alt || a.name || a.label || '附件');
    if (!url) return `<small>${label}</small>`;
    return `<a href="${esc(u(url))}" target="_blank" rel="noopener noreferrer">${a.kind==='image'?`<img loading="lazy" alt="${label}" src="${esc(u(url))}">`:label+' ↗'}</a>`;
  }).join('');

  const weekTitles={
    '游戏评测':{title:'979 款游戏，自动评分和玩家体验只有弱相关',deck:'AAAWorld 请玩家试玩了 321 小时。自动检查和玩家体验给出的游戏排名，秩相关系数只有 0.174。另一套评测 GameAtlas 把镜头拉近到建模和动画工序。'},
    '机器人学习':{title:'机器人学会了插钥匙，换把锁还能用吗？'},
    '模型实测':{title:'从跑分到一辆前叉悬空的自行车',deck:'MiniMax M4 的技术报告列出 27 项评测。三群拿自己的 3D 生成任务试了一轮，除了模型做出的东西，旧套餐的限速也影响了体验。'}
  };
  for (const [index,w] of weeklies.entries()) {
    const clusters=eventGroups(w.pages);
    const focuses = weeklyLeads(w.pages,weeklyFocus(w,{editorialOnly:true}),()=>clusters).map(f=>w.end==='2026-12-06'?{...f,...weekTitles[f.label]}:f);
    const pages = w.pages.filter(p=>p.stories.length);
    const all = pages.flatMap(p=>p.stories.map((story,i)=>({p,i,story})));
    const row=({p,i,story})=>({p,i,order:i,id:p.id,label:p.label,story,url:path(w,p,i),title:story.title});
    const bundles=clusters.map(({items,keys})=>({keys,rows:items.map(({page,index,story})=>row({p:page,i:index,story}))}));
    const unused=new Set(bundles);
    function topic(rows,copy={}){
      const days=new Set(rows.flatMap(r=>dates(r.story))).size;
      const url=rows.length===1?rows[0].url:home(w)+'feature/'+createHash('sha256')
        .update(rows.map(r=>r.url).sort().join(',')).digest('hex').slice(0,14)+'/';
      return {url,rows,days,title:rows[0].title,summary:summary(rows[0].story),
        category:rows.length>1?'跨群专题':days>1?'跨天追踪':days?day(dates(rows[0].story)[0]):'本周讨论',...copy};
    }
    const features=focuses.flatMap(f=>{
      const stops=f.stops.map(t=>row({p:t.page,i:t.index,story:t.page.stories[t.index]}));
      const linked=[...unused].filter(b=>b.rows.some(r=>stops.some(stop=>stop.url===r.url)));
      if(!linked.length)return [];
      for(const bundle of linked)unused.delete(bundle);
      const rows=linked.flatMap(b=>b.rows);
      rows.sort((a,b)=>Number(b.url===stops[0].url)-Number(a.url===stops[0].url));
      const intro=f.automatic && rows.length>1 && eventCopy(w,linked[0].keys);
      if(intro)f={...f,title:intro.title,deck:intro.summary};
      const steps=f.stops.map((t,i)=>{
        const r=stops[i];
        const anchor=r.story.timeline?.some(d=>d.date===t.date)?'#day-'+t.date:'';
        return `<li><a href="${r.url}${anchor}"><time>${day(t.date)}</time>${esc(t.title||(rows.length>1?t.page.label:''))}</a></li>`;
      }).join('');
      return [topic(rows,{art:'weekly',short:f.label,category:'本周追踪',title:f.title,summary:f.deck||summary(rows[0].story),
        visual:`<div class="lead-visual">${storyArt({...f,category:f.label,summary:f.deck})}<ol class="${f.automatic?'auto-days':''}" aria-label="按日期阅读">${steps}</ol></div>`})];
    });
    const articles=[...unused].map(({keys,rows})=>{
      const focus=focusEditionTopic(w,keys,rows);
      return topic(focus.rows,focus.copy);
    });
    const external=all.filter(t=>t.p.id==='external').map(row).map(r=>{
      const days=dates(r.story);
      return {...r,rows:[r],days:days.length,sourceLabel:days.length>1?'追踪 '+days.length+' 天':days.length?day(days[0]):'本周资讯'};
    });
    const plan=planFront([...features,...articles],true);
    for(const item of [...plan.leads,...plan.rest])if(item.rows.length>1)supplements.push({
      date:w.end,id:'weekly',label:'周报',title:item.title,summary:item.summary,section:'跨群专题',href:item.url
    });
    const cover=front({date:w.end,pages},plan,external,weeklies[index-1]?.end,weeklies[index+1]?.end,
      (date,id,n)=>home(w)+id+'/'+n+'/',{period:period(w)},base);
    const meta={title:'周报 · '+period(w),active:'weekly',...cover,paper:true,date:w.end};
    await write(home(w),meta);
    if(w===weeklies.at(-1)) await write('/weeks/',meta);
    function copySection({p,i,story:s},part,outline,combined,edit){
      const source='talk-'+part;
      const prefix=combined?'part-'+part+'-':'';
      const id=combined?prefix+'main':'week-main';
      const messages = s.discussion || [];

      const guide=discussionGuide(s);
      const details=discussionLink(s,p.label,part,guide,esc);
      outline.push({id,title:combined?s.title:'本周回顾',meta:p.label+(combined&&messages.length?' · '+messages.length+' 条发言':'')});
      const timeline=(s.timeline||[]).map(t=>{
        const date=day(t.date);
        const indices=messages.flatMap((m,j)=>[date,t.date].includes(m.time.split(' ')[0])?[j+1]:[]);
        const count=indices.length+' 条发言';
        const stop=focuses.flatMap(f=>f.stops).find(d=>d.page===p&&d.index===i&&d.date===t.date);
        if(!combined)outline.push({id:'day-'+t.date,title:date+(stop?.title?'　'+stop.title:''),meta:indices.length?count:''});
        return `<li id="${prefix}day-${t.date}"><time datetime="${t.date}">${date}</time>
          ${indices.length?`<button data-source="${source}" data-ref="${indices[0]}" aria-label="查看 ${date} 的原始讨论">${count} ↗</button>`:''}
          <p${indices.length?` data-day-ref="${indices[0]}"`:''}>${esc(t.text)}</p></li>`;
      }).join('');
      const heading=combined?`<h2 id="${id}">${esc(s.title)}</h2>
        <div class="section-from">${esc(p.label)} · <a href="${path(w,p,i)}">${edit?'查看完整群稿':'单独阅读'} ↗</a></div>`:'';
      const progress=timeline?`<ol class="week-days">${timeline}</ol>`:'';
      return `<section class="news-copy">${heading}${paragraph(s.text,s.emphasis,guide.paragraphs,source)}${files(s.attachments)}
          ${progress?`<h2>进展时间线</h2>${progress}`:''}
          ${details}
        </section>`;
    }
    const lineup=[...plan.leads,...plan.rest,...external];
    archives.unshift({date:w.end,start:w.start,href:home(w),stories:lineup});
    const parents=new Map();
    for(const item of lineup)if(item.rows.length>1)for(const r of item.rows)parents.set(r.url,item);
    const originals=all.map(row).filter(r=>parents.has(r.url)).map(r=>topic([r]));
    for(const item of [...lineup,...originals]){
      const {rows,title,url,days}=item;
      const combined=rows.length>1;
      const parent=parents.get(url);
      const order=parent?.rows||lineup;
      const idx=order.findIndex(r=>r.url===url);
      const messages=rows.reduce((n,r)=>n+(r.story.discussion?.length||0),0);
      const groups=new Map(rows.map(r=>[r.id,r.label]));
      const outline=[];
      const single=rows[0].story;
      const edits=item.edits;
      const ordered=edits?Object.keys(edits).map(id=>rows.find(r=>r.id===id)):rows;
      const length=rows.reduce((n,r)=>n+r.story.text.length,0);
      const content=`<h1 id="week-main">${esc(combined?title:single.title)}</h1>
        <div class="news-byline">${[...groups].map(([id,label])=>`<a href="${u('weeks/channel/'+id+'/?date='+w.end)}">${esc(label)}</a>`).join('、')} · ${days>1?'追踪 '+days+' 天':dates(single).length?day(dates(single)[0]):'本周'}
          ${messages?` · <button data-talk>${messages} 条发言 ↗</button>`:''} · 约 ${Math.max(1,Math.ceil(length/450))} 分钟</div>
        ${combined?`<p class="news-deck">${esc(item.summary)}</p>`:''}
        ${parent?`<div class="section-from"><a href="${parent.url}">查看跨群专题 · ${esc(parent.title)} →</a></div>`:''}
        ${ordered.map(r=>copySection(r,rows.indexOf(r),outline,combined,edits?.[r.id])).join('')}
        ${readingLinks(ordered,dailyLinks,esc,outline)}`;
      const body=reader({weekly:true,outline,content,category:combined?'跨群专题':rows[0].label,date:period(w),
        back:`<a href="${home(w)}#${combined?'community':rows[0].id}">← 返回本期目录</a>`,
        previous:order[idx-1],next:order[idx+1]});
      await write(url,{title:combined?title:single.title,active:'weekly',body});
    }
  }
  await write('/weeks/archive/',{title:'往期周报',active:'weekly',body:archive(archives,true,esc,base)});
}
