import { dailyArticlePath } from './agent-content-id.mjs';
import {archive} from './news-archive.mjs';
import {readingLinks} from './news-reading.mjs';
import {rankStory} from './news-rank.mjs';
import {eventGroups} from './news-events.mjs';
import {concentrated,leadName} from './news-leads.mjs';
import {editWeekTitles} from './news-week-titles.mjs';
import {eventArt} from './news-scenes.mjs';
import {storyArt} from './news-art.mjs';
import {attachObservations} from './news-observations.mjs';
import {origin} from './site.mjs';
import {discussionGuide,discussionLink,cite} from './news-discussion.mjs';
import { mkdir, writeFile, copyFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { groupIds } from './groups.mjs';
import { brandWordmark, favicon } from './brand.mjs';
import { writeChannels } from './news-channels.mjs';
import { writeWeeks } from './news-week.mjs';
import '../site/front.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json = obj => JSON.stringify(obj).replaceAll('<','\\u003c');
const hash = text => createHash('sha256').update(text).digest('hex').slice(0,14);
const dateText = d => d.replaceAll('-','.');
export const NEWS_ASSETS = ['news-archive.css','news-archive.js','news-library.css','news-home.css','news-lead.css','news-discussion.js','news-discussion.css','news.css','news.js','news-week.css','news-week.js','news-channels.css','news-channels.js'];
const joinBase = (base, p) => (base || '/') + String(p || '').replace(/^\/+/, '');
const channel = (id,date,base='/') => joinBase(base, 'channel/'+id+'/'+(date?'?date='+date:''));
const day = (date,base='/') => joinBase(base, 'edition/'+date+'/');
const link = (href,label,cls='') => `<a class="${cls}" href="${esc(href)}">${esc(label)}</a>`;
const src = (row) => row.external ? row.story.sources?.[0]?.publisher || '外部资讯' : row.label;
const label = row => row.external ? '外部资讯' : row.story.category || '群聊';
const desc = story => story.tldr || story.text.trim().split('\n')[0].slice(0,135);
const icon = '<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.7" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="M16 16L22 22"/></svg>';

function paragraph(text,emphasis=[],refs=[],id) {
  return text.trim().split(/\n+/).map((p,i)=>{
    const bits = emphasis.filter(x=>x && p.includes(x)).sort((a,b)=>p.indexOf(a)-p.indexOf(b));
    let start=0, out='';
    for(const bit of bits){
      const at=p.indexOf(bit);
      if(at<start)continue;
      out+=esc(p.slice(start,at))+'<mark>'+esc(bit)+'</mark>';
      start=at+bit.length;
    }
    return '<p>'+out+esc(p.slice(start))+(refs[i]||[]).map(n=>cite(id,n)).join('')+'</p>';
  }).join('');
}

function relatedList(rows) {
  return rows.map(r=>`<a href="${r.url}"><small>${esc(r.category||src(r))}</small>${esc(r.title)}</a>`).join('');
}
// Both editions use the same sticky trail, responsive outline and reading controls.
function reader({back,date,category,outline,content,banner='',aside='',weekly=false,previous,next}){
  const adjacent=(r,text)=> r ? `<a href="${esc(r.url)}"><small>${text}</small>${esc(r.title)}</a>`:'<span></span>';
  const hasToc=outline.length>1;
  return `<div class="article-wrap${banner?' with-banner':''}${weekly?' week-reader':''}">
    <nav class="news-trail${weekly?' nw-crumb':''}" aria-label="阅读导航">${back}<span>/</span><time>${esc(date)}</time><span class="trail-category">/　${esc(category)}</span>${hasToc?'<button type="button" class="toc-toggle" aria-expanded="false" aria-controls="article-toc">目录</button>':''}<button type="button" data-copy>复制链接</button><progress aria-label="阅读进度" max="100" value="0"></progress></nav>
    ${banner}
    <div class="reading-columns${hasToc?' has-toc':''}">
    ${hasToc?`<nav id="article-toc" class="in-this" aria-label="本文目录">
      <h2>本文目录</h2>
      ${outline.map(({id,title,meta},i)=>`<a href="#${esc(id)}"><span>${String(i+1).padStart(2,'0')}</span><div>${esc(title)}${meta?`<small>${esc(meta)}</small>`:''}</div></a>`).join('')}
    </nav>`:''}
    <article class="news-article${weekly?' nw-story':''}">
      ${content}
      <nav class="article-next">${adjacent(previous,'← 上一篇')}${adjacent(next,'下一篇 →')}</nav>
    </article>
    ${aside?`<aside class="read-aside">${aside}</aside>`:''}</div></div>`;
}

function article(item,related,previous,next,observations,byUrl,base='/') {
  const {rows,title,summary,note,art,category,url} = item;
  const first=rows[0], date=first.date, single=rows.length===1;
  const labels = [...new Map(rows.map(r=>[r.id,r.label]))];
  const people = rows.reduce((n,r)=>n+(r.story.discussion?.length||0),0);
  const intro = summary || first.story.tldr;
  const provenance=labels.map(([id,name])=>link(channel(id,date,base),name)).join('、');
  const content = rows.map((row,i)=>{
    const s=row.story;
    const guide=discussionGuide(s);
    const full = paragraph(s.text,s.emphasis,guide.paragraphs,'talk-'+i);
    const heading=single?'':`<h2 id="section-${i}">${esc(s.title)}</h2><div class="section-from">${link(channel(row.id,date,base),row.label)} · ${link(row.url,'单独阅读 ↗')}</div>`;
    return `<section class="news-copy">${heading}${full}${discussionLink(s,row.label,i,guide,esc)}</section>`;
  }).join('');
  const headline=`<h1>${esc(title)}</h1>`;
  const banner=art?`<header class="article-banner front"><div class="front-lead">
    <div class="front-copy">${headline}<p>${esc(intro)}</p></div>
    ${leadArt(item)}
  </div></header>`:'';
  return reader({back:link(day(date,base),'← 当期日报','news-back'),date:dateText(date),category:category||label(first),
    banner,previous,next,outline:single?[]:rows.map((row,i)=>({id:'section-'+i,title:row.title,
      meta:row.label+(row.story.discussion?.length?' · '+row.story.discussion.length+' 条发言':'')})),
    aside:related.length?`<section><h2>延伸阅读</h2>${relatedList(related)}</section>`:'',
    content:`
      ${art?'':headline}
      <div class="news-byline">${provenance}${people?` · <button data-talk>${people} 条发言 ↗</button>`:''} · 约 ${Math.max(1,Math.ceil(rows.reduce((n,r)=>n+r.story.text.length,0)/450))} 分钟</div>
      ${first.external ? `<p class="news-time">${esc(first.story.category)}</p>`:''}
      ${intro && !art ? `<p class="news-deck">${esc(intro)}</p>`:''}
      ${note && !single ? `<p class="news-note">${esc(note)}</p>`:''}
      ${content}
      ${observations.map(({title,text,relatedUrls=[]})=>`<aside class="article-context">
        <h2>${esc(title)}</h2>${paragraph(text)}
        ${relatedUrls.filter(href=>href!==url && byUrl.has(href)).map(href=>link(href,'相关阅读 · '+byUrl.get(href).title)).join('')}
      </aside>`).join('')}
      ${readingLinks(rows,null,esc)}
      ${first.story.sources?.length ? `<details class="story-rest"><summary>查看来源摘录</summary>${first.story.sources.map(s=>`<p><b>${esc(s.publisher)}</b>　${esc(s.excerpt)}</p>`).join('')}</details>`:''}
    `});

}

function leadArt(item){
  if(item.visual)return item.visual;
  if(item.art==='tests')return DailyFront.scorecard();
  if(item.art==='optics')return DailyFront.artwork(true);
  const art=eventArt(item)||storyArt(item);
  return art?`<div class="lead-visual">${art}</div>`:DailyFront.artwork(false);
}

function planFront(stories,week=false) {
  const pinned=stories.filter(r=>r.art);
  const ranked=stories.filter(r=>!r.art).map(r=>Object.assign(r,{rank:rankStory(r)}))
    .sort((a,b)=>b.rank.score-a.rank.score||b.rank.heat-a.rank.heat);
  const leads=[...pinned],rest=[];
  for(const item of ranked){
    const rising=!week && concentrated(item.rows.map(page=>({page,story:page.story})));
    (rising?leads:rest).push(item);
  }
  if(!week && !leads.length && rest.length>=2){
    const take=rest.length>=8?3:rest.length>=4?2:1;
    leads.push(...rest.splice(0,take));
  }
  return {leads,rest};
}

function front(issue, {leads,rest}, external, prev, next, articleUrl, week=null, base='/') {
  const route=week?d=>joinBase(base,'weeks/'+d+'/'):d=>day(d,base);
  const date=issue.date;
  const groups=issue.pages.filter(p=>p.id!=='external' && p.stories.length);
  const multi=item=>week?item.days>1:new Set(item.rows.map(r=>r.id)).size>1;
  const info=item=>{
    const names=[...new Set(item.rows.map(r=>r.label))];
    const source=names.length>2?names.length+' 个群':names.join(' · ');
    return `<div class="front-meta"><b>${esc(item.category||label(item.rows[0]))}</b>${esc(source)}</div>`;
  };
  const stats=item=>{
    const count=item.rows.reduce((sum,r)=>sum+(r.story.discussion?.length||r.story.discussionMeta?.count||0),0);
    const text=item.rows.reduce((sum,r)=>sum+r.story.text.length,0);
    const messages=item.rows.length===1?item.rows[0].story.discussion:null;
    const people=messages?.length?new Set(messages.map(m=>m.speaker)).size:null;
    const details=[week&&item.days>1?'追踪 '+item.days+' 天':'',item.rows.length>1?item.rows.length+' 篇群稿':'',count?count+' 条发言':'',people?people+' 人参与':'','约 '+Math.max(1,Math.ceil(text/450))+' 分钟'].filter(Boolean);
    return `<div class="story-stats">${details.join(' · ')}</div>`;
  };
  const headline=(item,i)=>`<article data-lead="${i}" class="front-lead" ${i?'hidden':''}><div class="front-copy">
    ${info(item)}<h1>${link(item.url,item.title)}</h1><p>${esc(item.summary)}</p>
    ${stats(item)}</div>
    ${leadArt(item)}</article>`;
  const row=(item,i)=>`<article class="story-item" data-rank="${i}" data-heat="${item.rank.heat}" data-score="${item.rank.score}" ${multi(item)?'data-multi':''}>
    <div class="story-heading"><span class="story-index">${String(i+1).padStart(2,'0')}</span>${info(item)}</div>
    <h2>${link(item.url,item.title)}</h2>
    <p>${esc(item.summary)}</p>${stats(item)}${storyArt(item)}
  </article>`;
  // Respect the editor's order. Pair the last two or four items on wide screens.
  const pairs=[0,4,2][external.length%3];
  const storyNews=(r,i)=>`<li${i>=external.length-pairs?' class="paired"':''}><a href="${esc(r.url)}"><span>${String(i+1).padStart(2,'0')}</span><div>${esc(r.title)}<small>${esc(r.sourceLabel||src(r))}</small></div>${storyArt(r)}</a></li>`;
  const groupList=groups.map(p=>`<section class="group-shelf" data-group="${esc(p.id)}" id="${esc(p.id)}"><h3>${esc(p.label)} <small>${p.stories.length} 篇</small></h3>
    ${p.stories.map((s,i)=>link(articleUrl(date,p.id,i+1),s.readerTitle||s.title)).join('')}</section>`).join('');
  const periodNav=`<nav class="edition-picker" aria-label="切换刊期">
    ${prev?`<a href="${route(prev)}" aria-label="上一期" title="上一期">‹</a>`:''}
    <a class="issue-select" href="${joinBase(base, week?'weeks/archive/':'archive/')}" title="查看往期${week?'周报':'日报'}">${esc(week?.period||dateText(date))}<span aria-hidden="true">⌄</span></a>
    ${next?`<a href="${route(next)}" aria-label="下一期" title="下一期">›</a>`:''}
  </nav>`;
  const body=`<div class="front desk news-home${week?' week-home':''}">
    <div class="issue-switch">
      <nav class="issue-nav" aria-label="本期目录"><div>
        ${leads.length?`<a href="#headlines">头条 <span>${leads.length}</span></a>`:''}
        ${rest.length?`<a href="#community">社区专题 <span>${rest.length}</span></a>`:''}
        ${external.length?`<a href="#news">外部资讯 <span>${external.length}</span></a>`:''}
        <a href="#top" aria-label="回到本期顶部">↑</a>
      </div></nav>
    </div>
    ${leads.length ? `<nav class="desk-leads" id="headlines" aria-label="${week?'本周头条':'今日头条'}"><div class="lead-rail">${leads.map((r,i)=>`<button data-pick="${i}" aria-pressed="${i===0}" title="${esc(r.title)}"><span>${String(i+1).padStart(2,'0')}</span>${esc(r.short||(r.category!=='群聊'&&r.category)||leadName(r.title))}</button>`).join('')}</div></nav><div>${leads.map(headline).join('')}</div>`:''}
    <div class="edition-sections">
      ${rest.length?`<section id="community">
        <div class="front-head"><h2>社区专题 <small>${rest.length}</small></h2>
          <div class="front-tabs" role="group" aria-label="选择专题视图"><button data-feed="all" aria-pressed="true" title="综合内容价值、讨论热度、跨群覆盖、持续时间和社区独有信息">推荐</button>
          <button data-feed="hot" aria-pressed="false" title="按收录的发言条数和参与人数排序">最热</button>
          ${rest.some(multi)?`<button data-feed="multi" aria-pressed="false">${week?'跨天':'跨群'}</button>`:''}
          <button data-feed="groups" aria-pressed="false">按群看</button></div>
        </div>
        <div class="story-list">${rest.map(row).join('')}</div>
        <div class="group-list" hidden>${groupList}</div>
      </section>`:''}
      ${external.length?`<section id="news"><div class="front-head" id="external"><h2>外部资讯 <small>${external.length}</small></h2></div>
        <ol>${external.map(storyNews).join('')}</ol>
      </section>`:''}
    </div>
  </div>`;
  return {periodNav,body};
}

export function newsFooter(target='main', base='/'){
  return `<footer class="news-footer"><a href="${origin}/">Agent Hub 主站 ↗</a><a href="${joinBase(base,'glossary/')}">黑话</a><a href="${joinBase(base,'agents/')}">接入 Agent</a><a href="${joinBase(base,'rank/week/')}">活跃榜</a><a href="${joinBase(base,'channel/')}">频道</a><a href="#${target}">回到顶部 ↑</a></footer>`;
}

export function newsBar(section,weekly=false,base='/'){
  const nav = [['daily','','日报'],['weekly','weeks/','周报'],['channel','channel/','频道'],['archive','archive/','往期'],['library','library/','资料库']];
    const primary=nav.map(([key,href,name])=>{
      const path=joinBase(base, weekly && ['channel','archive'].includes(key)?'weeks/'+href:href);
      return `<a href="${path}" ${key===section?'aria-current="page"':''}>${name}</a>`;
    }).join('');
  return `<div class="news-bar">
      <a class="news-brand" href="${origin}/" aria-label="返回 Agent Hub 主站" title="返回 Agent Hub 主站"><img src="${favicon}" width="24" height="24" alt="">${brandWordmark}<span>主站 ↗</span></a>
      <nav aria-label="主导航">${primary}</nav>
      <div class="news-tools"><a href="${joinBase(base,'find/')}" aria-label="搜索">${icon}<span>搜索话题</span></a><button class="appearance-toggle" aria-label="明暗切换"></button></div></div>`;
}

// Hash the same assembled stylesheet for both standalone pages and the reading views.
export async function copyNewsAssets(out) {
  for (const file of NEWS_ASSETS) {
    const source = new URL('../site/'+file, import.meta.url);
    if (file === 'news.css') {
      const scrollbars = await readFile(new URL('scrollbars.css', source), 'utf8');
      await writeFile(join(out,file), await readFile(source,'utf8') + '\n' + scrollbars);
    } else await copyFile(source, join(out,file));
  }
}

export async function writeNews({out,editions,weeklies,base='/',publicBuild=false,feedbackEndpoint=''}) {
  const u = p => joinBase(base, p);
  const stripBase = href => base !== '/' && href.startsWith(base) ? '/' + href.slice(base.length) : href;
  await copyNewsAssets(out);
  const assetHashes = {};
  for (const file of [...NEWS_ASSETS, 'appearance.js', 'front.css', 'front.js', 'discussion-panel.css', 'discussion-panel.js', ...(publicBuild ? ['analytics.js'] : []), ...(publicBuild && feedbackEndpoint ? ['views.js'] : [])]) {
    const bytes = await readFile(join(out, file)).catch(() => null);
    if (bytes) assetHashes[file] = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  }
  const issues = editions.map(issue=>({...issue,pages:issue.pages.map(p=>({...p,stories:(p.stories||[]).filter(s=>s.text?.trim())}))}))
    .filter(issue=>issue.pages.some(p=>p.stories.length));
  const channels = new Map();
  const weeklyChannels=new Map(weeklies.flatMap(w=>w.pages.filter(p=>p.stories.length).map(p=>[p.id,p.label])));
  const paths = new Map();
  const indexKey=(date,id,n)=>date+'/'+id+'/'+n;
  const articleUrl=(date,id,n)=>{
    const key=indexKey(date,id,n);
    const url=paths.get(key);
    if(!url)throw new Error('Unknown article '+key);
    return url;
  };
  for (const issue of issues) for (const page of issue.pages) {
    if(page.stories.length)channels.set(page.id,page.label);
    page.stories.forEach((story,i)=>{
      paths.set(indexKey(issue.date,page.id,i+1),u(dailyArticlePath(issue.date,page.id,story.text)));
    });
  }
  const files = new Set();
  const cspScripts = ["'self'", ...(publicBuild ? ['https://static.cloudflareinsights.com/beacon.min.js'] : [])];
  const cspConnect = [...(publicBuild ? ['https://cloudflareinsights.com'] : []), ...(publicBuild && feedbackEndpoint ? [new URL(feedbackEndpoint).origin] : [])];
  const csp = `default-src 'self' data:; object-src 'none'; base-uri 'none'; script-src ${cspScripts.join(' ')}; style-src 'self'; img-src 'self' data:${cspConnect.length ? '; connect-src ' + cspConnect.join(' ') : ''}`;
  async function write(route,{title,active='daily',channel:current,date,body,periodNav='',paper=false}) {
    const cleanRoute = stripBase(route);
    if(!/^\/[\w/-]*$/.test(cleanRoute) || files.has(cleanRoute))throw new Error('Bad or repeated route '+cleanRoute);
    files.add(cleanRoute);
    const dir=join(out,cleanRoute);
    await mkdir(dir,{recursive:true});
    const depth = cleanRoute.split('/').filter(Boolean).length;
    const rel = depth ? '../'.repeat(depth) : './';
    const asset = file => rel + file + (assetHashes[file] ? '?v=' + assetHashes[file] : '');
    const weeklyChannel=cleanRoute.startsWith('/weeks/channel/');
    const weekly=active==='weekly';
    const section=weeklyChannel?'channel':cleanRoute==='/weeks/archive/'?'archive':active;
    const names = paper ? ['front'] : weeklyChannel||['channel','find'].includes(active)?['news-channels']:active==='weekly'?['news-week']:['discussion-panel'];
    const deps=section==='archive'?['news','news-archive']:[...names,'news'];
    const banner=body.includes('class="article-banner');
    if(body.includes('data-transcript')){
      if(!deps.includes('discussion-panel'))deps.unshift('discussion-panel');
      deps.push('news-discussion');
    }
    const feeds = cleanRoute === '/' ? `<link rel="alternate" type="application/feed+json" href="./feed.json" title="Agent Hub JSON Feed"><link rel="alternate" type="application/atom+xml" href="./feed.xml" title="Agent Hub Atom Feed">` : '';
    const telemetry = (publicBuild && feedbackEndpoint ? `<script defer src="${asset('views.js')}" data-endpoint="${esc(feedbackEndpoint)}"></script>` : '') +
      (publicBuild ? `<script defer src="${asset('analytics.js')}"></script>` : '');
    const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <meta name="robots" content="noindex,nofollow"><meta name="referrer" content="same-origin"><meta name="agenthub-root" content="${esc(base)}">
      <meta http-equiv="Content-Security-Policy" content="${csp}">
      ${feeds}<title>${esc(title)} · Agent Hub</title><link rel="icon" href="${favicon}"><script src="${asset('appearance.js')}"></script>
      ${banner?`<link rel="stylesheet" href="${asset('front.css')}">`:''}
      ${banner||paper?`<link rel="stylesheet" href="${asset('news-lead.css')}">`:''}
      ${deps.map(d=>`<link rel="stylesheet" href="${asset(d+'.css')}"><script defer src="${asset(d+'.js')}"></script>`).join('')}${paper?`<link rel="stylesheet" href="${asset('news-home.css')}">`:''}${telemetry}</head>
      <body id="top"><a class="skip-news" href="#main">跳到正文</a><header class="news-header">${newsBar(section,weekly,base)}
      ${current || paper || banner ? `<div class="news-subbar">${periodNav}
        <button type="button" class="channels-toggle" aria-expanded="false" aria-controls="channel-links">${esc((weekly?weeklyChannels:channels).get(current)||'全部频道')}<span aria-hidden="true">⌄</span></button>
        <nav class="channel-strip" id="channel-links" aria-label="频道">${[...(active==='weekly'?weeklyChannels:channels)].sort(([a],[b])=>(a==='external'?99:groupIds.indexOf(a))-(b==='external'?99:groupIds.indexOf(b))).map(([id,label])=>`<a href="${active==='weekly'?u('weeks/channel/'+id+'/'+(date?'?date='+date:'')):channel(id,date,base)}" ${current===id?'aria-current="page"':''}>${esc(label)}</a>`).join('')}</nav></div>`:''}</header>
      <main class="news-main" id="main">${body}</main>
      ${newsFooter('main', base)}</body></html>`;
    await writeFile(join(dir,'index.html'),html);
  }
  async function legacy(route,channelTarget,urls=[],overview=false){
    const cleanRoute = route.replace(/^\/+/, '');
    const targetDir=join(out,cleanRoute);
    await mkdir(targetDir,{recursive:true});
    const depth = cleanRoute.split('/').filter(Boolean).length;
    const rel = depth ? '../'.repeat(depth) : './';
    const newsScript = rel + 'news.js' + (assetHashes['news.js'] ? '?v=' + assetHashes['news.js'] : '');
    const data=json({urls,channel:channelTarget,overview});
    await writeFile(join(targetDir,'index.html'),`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta http-equiv="refresh" content="1; url=${esc(channelTarget)}"><title>打开文章</title><a href="${esc(channelTarget)}">继续阅读</a><script type="application/json" id="legacy">${data}</script><script src="${newsScript}"></script>`);
  }
  const archives=[], supplements=[];
  for (const [ix,issue] of issues.entries()) {
    const {date,desk}=issue;
    const rows=issue.pages.flatMap(page=>page.stories.map((story,i)=>({
      order:i,id:page.id,label:page.label,date,story,title:story.title,external:page.id==='external',url:articleUrl(date,page.id,i+1),
    })));
    const raw=rows.map(r=>({...r,rows:[r]}));
    const external=raw.filter(r=>r.external);
    const byUrl=new Map(rows.map(r=>[r.url,r]));
    let features;
    if(desk?.features){
      features=desk.features;
    }else{
      const curated=(desk?.leads||[]).map(lead=>({...lead,art:lead.illustration||lead.art||'auto'}));
      const claimed=new Set(curated.flatMap(f=>(f.refs||[]).map(([id,n])=>indexKey(date,id,n))));
      const remainingPages=issue.pages.map(page=>({
        ...page,
        stories:page.stories.filter((_,i)=>!claimed.has(indexKey(date,page.id,i+1))),
      }));
      const auto=eventGroups(remainingPages).map(({items})=>{
        const first=items[0], s=first.story;
        return {title:s.title,category:s.category||'群聊',summary:desc(s),refs:items.map(t=>{
          const orig=issue.pages.find(p=>p.id===t.page.id);
          return [t.page.id,orig.stories.indexOf(t.story)+1];
        })};
      });
      features=[...curated,...auto];
    }
    const topics=features.map(f=>{
      const sources=f.refs.map(([id,n])=>byUrl.get(articleUrl(date,id,n)));
      const url=sources.length===1?sources[0].url:u('article/'+date+'/feature/'+hash(sources.map(s=>s.url).sort().join(','))+'/');
      return {...f,url,rows:sources};
    });
    const plan=planFront(topics);
    const main=[...plan.leads,...plan.rest,...external];
    const observations=attachObservations(issue,topics,external);
    for(const t of topics) {
      if(t.rows.length===1){
        t.rows[0].story.readerTitle=t.title;
        t.rows[0].story.readerIntro=t.summary;
      } else supplements.push({date, id:'feature', label:'跨群专题', title:t.title, summary:t.summary, section:t.category, href:t.url});
    }
    const standalone=raw.filter(r=>!main.some(m=>m.url===r.url));
    archives.unshift({date,href:day(date,base),stories:main});
    const edition={paper:true,date,title:dateText(date)+' 日报',...front(issue,plan,external,issues[ix-1]?.date,issues[ix+1]?.date,articleUrl,null,base)};
    await write(day(date,base),edition);
    if(ix===issues.length-1)await write('/',edition);
    for(const item of [...main,...standalone]){
      const i=main.indexOf(item);
      const parent=topics.find(t=>t!==item && t.rows.some(r=>r.url===item.url));
      const group=parent ? parent.rows : main;
      const pos=parent?group.findIndex(r=>r.url===item.url):i;
      const notes=observations.get(item.url)||[];
      const mentioned=new Set(notes.flatMap(note=>note.relatedUrls||[]));
      const related=[parent,...(item.related||[]).map(n=>external[n-1]),...topics.filter(t=>t.related?.includes(external.indexOf(item)+1)),
        ...main.filter(m=>m.category && m.category===item.category),...main]
        .filter((r,j,all)=>r && r!==item && !mentioned.has(r.url) && all.indexOf(r)===j).slice(0,3);
      await write(item.url,{date,title:item.title,body:article(item,related,group[pos-1],group[pos+1],notes,byUrl,base)});
    }
    // Keep published daily links, including fragment-only topic links, useful.
    for(const page of issue.pages) {
      await legacy('daily/'+date+'/'+page.id,page.stories.length?channel(page.id,date,base):day(date,base),
        page.stories.map((_,i)=>articleUrl(date,page.id,i+1)));
    }
    await write('/daily/'+date+'/overview/',edition);
  }
  await write('/archive/',{title:'往期日报',active:'archive',body:archive(archives,false,esc,base)});
  weeklies=weeklies.map(editWeekTitles);
  for(const w of weeklies) for(const p of w.pages) p.stories.forEach((s,i)=>supplements.push({
    date:w.end, id:'weekly', label:'周报',title:s.title,summary:s.text.slice(0,140),section:p.label,href:u('weeks/'+w.end+'/'+p.id+'/'+(i+1)+'/')
  }));
  const context={editions:issues,weeklies,out,write,esc,articleUrl,supplements,reader,paragraph,front,planFront,base};
  await writeWeeks(context);
  await writeChannels(context);
  if(weeklies.length)await writeChannels({...context,weekly:true,
    editions:weeklies.map(w=>({...w,date:w.end})),articleUrl:(date,id,n)=>u('weeks/'+date+'/'+id+'/'+n+'/')});
  // Both historical week spellings appear in old bookmarks and the library.
  for(const week of weeklies){
    const root=u('weeks/'+week.end+'/');
    for(const separator of ['/','_']){
      const baseDir='weekly/'+week.start+separator+week.end+'/';
      await legacy(baseDir+'overview',root,[],true);
      for(const page of week.pages){
        const urls=page.stories.map((_,i)=>root+page.id+'/'+(i+1)+'/');
        await legacy(baseDir+page.id,root+(urls.length?'#'+page.id:''),urls);
      }
    }
  }
  if(weeklies.length && !publicBuild)await legacy('weekly',u('weeks/'),[],true);
  console.log({pages:files.size,articles:paths.size,editions:issues.length});
}
