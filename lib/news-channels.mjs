import { storyArt } from './news-art.mjs';
import { groups } from './groups.mjs';

// The index deliberately excludes message text, account identifiers and attachments.
export async function writeChannels({ editions, write, esc, articleUrl, supplements = [], weekly=false, base='/' }) {
  const u = p => base + String(p || '').replace(/^\/+/, '');
  const root=u(weekly?'weeks/channel/':'channel/');
  const active=weekly?'weekly':'channel';
  const rows = [];
  for (const {date, pages} of [...editions].reverse()) {
    for (const {id, label, stories} of pages) {
      (stories || []).filter(s => s.text?.trim()).forEach((story, index) => {
        const intro = story.readerIntro || story.tldr?.trim() || story.text.trim().split('\n')[0];
        const category = id === 'external' ? story.sources?.[0]?.publisher : story.category;
        rows.push({date, id, label, title:story.readerTitle || story.title, alias:story.title, summary:intro.length > 180 ? intro.slice(0,180)+'…' : intro,
          section:category || '', href:articleUrl(date,id,index+1)});
      });
    }
  }
  const available = new Map(rows.map(row => [row.id, row.label]));
  const ordered = [...new Set([...groups.map(g=>g.id), ...available.keys()])].filter(id=>available.has(id));
  const channels = ordered.map(id => ({id, label:available.get(id), entries:rows.filter(row=>row.id===id)}));
  const link = id => root+encodeURIComponent(id)+'/';
  const periods=new Map(weekly?editions.map(w=>[w.end,w.start.replaceAll('-','.')+' – '+w.end.slice(5).replace('-','.')]):[]);
  const dateLabel=d=>periods.get(d)||d.replaceAll('-','.');
  const data = value => JSON.stringify(value).replaceAll('<','\\u003c');
  const latestDate=editions.at(-1)?.date;
  const directoryItem = ({id,label,entries}) => {
    const latest=entries[0];
    const count=entries.filter(row=>row.date===latest.date).length;
    const period=latest.date===latestDate?'本期':dateLabel(latest.date);
    return `<article class="nc-card">
      <a class="nc-channel" href="${link(id)}">
        <strong>${esc(label)}</strong><span>${esc(period)} ${count} 篇</span>
        <span class="nc-total">全部 ${entries.length} 篇 →</span>
      </a>
      <h3><a class="nc-latest" href="${esc(latest.href)}">${esc(latest.title)}${storyArt(latest)}</a></h3>
    </article>`;
  };
  const general=new Set(groups.filter(g=>g.page).map(g=>g.id));
  function block(title,items){
    if(!items.length)return '';
    return `<section class="nc-block"><h2>${title}</h2>${items.map(directoryItem).join('')}</section>`;
  }
  const main=channels.filter(c=>general.has(c.id));
  const topical=channels.filter(c=>!general.has(c.id)&&c.id!=='external');
  const external=channels.filter(c=>c.id==='external');
  await write(root, {title:weekly?'周报频道':'日报频道',active, body:`
    <div class="nc nc-hub">
      <header class="nc-intro">
        <h1>频道</h1>
        <nav aria-label="频道刊期">
          <a href="${u('channel/')}" ${weekly?'':'aria-current="page"'}>日报</a>
          <a href="${u('weeks/channel/')}" ${weekly?'aria-current="page"':''}>周报</a>
        </nav>
        <a class="nc-period" href="${weekly?u('weeks/'):u('')}">${latestDate?`<time datetime="${latestDate}">${dateLabel(latestDate)}</time>`:''}读本期${weekly?'周报':'日报'} →</a>
      </header>
      <div class="nc-directory">
        ${block('综合讨论',main)}
        <div>${block('专题群',topical)}${block('外部资讯',external)}</div>
      </div>
    </div>`});

  for (const channel of (weekly?channels:[...channels,null])) {
    const entries = channel ? channel.entries : [...rows,...supplements].sort((a,b)=>b.date.localeCompare(a.date));
    const dates = [...new Set(entries.map(e=>e.date))];
    const title = weekly?channel.label+' · 周报':channel?.label || '搜索文章';
    const pageSize = 16;
    const opts = pairs => pairs.map(([value,label])=>`<option value="${esc(value)}">${esc(label)}</option>`).join('');
    const form = `<form class="nc-form" role="search">
      <input type="search" name="q" maxlength="100" aria-label="搜索标题与摘要" placeholder="${channel?'在本频道搜索':'搜索标题与摘要，例如 Spec2Repo'}" autocomplete="off">
      ${channel?'':`<select name="channel" aria-label="按频道筛选"><option value="">全部频道</option>${opts([...channels.map(c=>[c.id,c.label]),['feature','综合专题'],['weekly','周报']])}</select>`}
      <select name="date" aria-label="按日期筛选"><option value="">${weekly?'全部周报':'全部日期'}</option>${opts(dates.map(d=>[d,dateLabel(d)]))}</select>
      <button type="reset" hidden>清除筛选</button>
    </form>`;

    const item = ({href,label,id,date,section,title,summary}) => `<article class="nc-item"><div class="nc-meta"><time datetime="${date}">${dateLabel(date)}</time>${channel?'':`<span>${esc(label)}</span>`}${section?`<span>${esc(section)}</span>`:''}</div><h2><a href="${esc(href)}">${esc(title)}</a></h2><p>${esc(summary)}</p></article>`;
    const body = `<div class="nc nc-reader" data-weekly="${weekly}" data-channel="${esc(channel?.id || '')}" data-page-size="${pageSize}">
      <header class="nc-intro"><h1>${esc(title)}</h1><a class="nc-directory-link" href="${root}">全部频道 →</a></header>
      ${form}
      <p class="nc-status" role="status">${entries.length} 篇文章 · 最近更新在前</p>
      <div class="nc-results">${entries.slice(0,pageSize).map(item).join('')}</div>
      <button type="button" class="nc-more" ${entries.length<=pageSize?'hidden':''}>加载更多</button>
      <script type="application/json" id="nc-index">${data(entries)}</script>
    </div>`;
    await write(channel ? link(channel.id) : '/find/', {title,active:channel?active:'find',body,channel:channel?.id});
  }
}
