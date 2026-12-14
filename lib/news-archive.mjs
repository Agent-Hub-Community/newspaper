import {storyArt} from './news-art.mjs';

export function archive(issues,weekly,esc,base='/'){
  const u = p => base + String(p || '').replace(/^\/+/, '');
  const months=new Map();
  const cards=issues.map(({date,start,href,stories},index)=>{
    const month=date.slice(0,7);
    months.set(month,(months.get(month)||0)+1);
    const cover=stories[0];
    const stamp=weekly?start.slice(5).replace('-','.')+' – '+date.slice(5).replace('-','.'):date.slice(5).replace('-','.');
    const weekday='周'+'日一二三四五六'[new Date(date+'T12:00:00Z').getUTCDay()];
    return `<a href="${href}" data-start="${start||date}" data-month="${month}" data-titles="${esc(JSON.stringify(stories.map(s=>[s.title,s.url])))}">
      <time datetime="${date}">${stamp}<small>${weekly?date.slice(0,4)+' 年':date.slice(0,4)+' 年 · '+weekday}</small></time>
      <div><b>${esc(cover.title)}</b><span>${index===0?'最新一期 · ':''}${stories.length} 个话题</span></div>
      ${storyArt(cover)}<i aria-hidden="true">→</i></a>`;
  });
  const option=(month,label,count)=>`<button type="button" data-month="${month}" aria-pressed="${!month}">${label} <span>${count}</span></button>`;
  return `<div class="issue-history">
    <header class="history-heading"><h1>往期</h1>
      <nav aria-label="往期类型"><a href="${u('archive/')}" ${weekly?'':'aria-current="page"'}>日报</a><a href="${u('weeks/archive/')}" ${weekly?'aria-current="page"':''}>周报</a></nav>
      <input type="search" aria-label="搜索往期话题或日期" placeholder="搜索本刊话题或日期" maxlength="100">
    </header>
    <div class="history-grid"><nav class="history-months" aria-label="按月份筛选">
      ${option('','所有月份',issues.length)}${[...months].map(([m,n])=>option(m,m.slice(0,4)+' 年 '+Number(m.slice(5))+' 月',n)).join('')}
    </nav>
    <div><div class="history-status"><output aria-live="polite">共 ${issues.length} 期</output><button hidden>清除筛选</button></div>
    <section class="news-archive" aria-label="往期${weekly?'周报':'日报'}">${cards.join('')}</section>
    <p class="history-empty" hidden>没有匹配的期刊，试试其他关键词或月份。</p></div></div>
  </div>`;
}
