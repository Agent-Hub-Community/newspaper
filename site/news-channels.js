(() => {
  const root = document.querySelector('.nc-reader');
  if (!root) return;
  const baseRoot = document.querySelector('meta[name="agenthub-root"]')?.content || '/';
  const weekly=root.dataset.weekly==='true';
  const entries = JSON.parse(root.querySelector('#nc-index').textContent);
  const form = root.querySelector('.nc-form');
  const query = form.elements.namedItem('q');
  const dateSelect = form.elements.namedItem('date');
  const dates=new Map([...dateSelect.options].map(o=>[o.value,o.text]));
  const reset = form.querySelector('[type=reset]');
  const fields = [...form.querySelectorAll('[name]')];
  const results = root.querySelector('.nc-results');
  const status = root.querySelector('.nc-status');
  const more = root.querySelector('.nc-more');
  const pageSize = Number(root.dataset.pageSize);
  const params = new URLSearchParams(location.search);
  const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0,10)===d;
  for (const field of fields) {
    const value = params.get(field.name) || '';
    field.value = value;
    // A date shared across channels may be missing here. Never silently
    // replace a request for one issue with the entire archive.
    if (field.selectedIndex === -1) {
      if (field === dateSelect && isDate(value)) {
        field.add(new Option(value.replaceAll('-','.'),value,true,true),1);
      } else field.value = '';
    }
  }
  const norm = text => text.normalize('NFKC').toLowerCase();
  const haystacks = entries.map(e => norm([e.title,e.alias,e.summary,e.label,e.section].join(' ')));
  const node = (tag, text, klass) => {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    if (klass) n.className = klass;
    return n;
  };
  function card(e) {
    const article = node('article',null,'nc-item');
    const meta = node('div',null,'nc-meta');
    const date = node('time',dates.get(e.date)||e.date.replaceAll('-','.'));
    date.dateTime = e.date;
    meta.append(date);
    if (!root.dataset.channel) meta.append(node('span',e.label));
    if (e.section) meta.append(node('span',e.section));
    const heading = node('h2');
    const link = node('a',e.title);
    link.href = e.href;
    heading.append(link);
    article.append(meta,heading,node('p',e.summary));
    return article;
  }
  let matches = [], shown = 0;
  function append(size) {
    const batch = matches.slice(shown,shown+size);
    results.append(...batch.map(card));
    shown += batch.length;
    more.hidden = shown >= matches.length;
    status.textContent = matches.length ? matches.length+' 篇文章 · 已显示 '+shown+' 篇' :
      (dateSelect.value && root.dataset.channel && !entries.some(e=>e.date===dateSelect.value)
        ? (weekly?'本频道当周暂无文章，换一期或清除筛选查看全部。':'本频道当日暂无文章，换个日期或清除筛选查看全部。')
        : '没有找到相关文章，试试其他关键词或日期。');
    history.replaceState({...history.state, ncShown:shown},'',location.pathname+(params.size?'?'+params:'')+location.hash);
  }
  function filter(size = pageSize) {
    let active = false;
    for (const field of fields) {
      const value = field.value.trim();
      if (value) {params.set(field.name,value);active = true;}
      else params.delete(field.name);
    }
    reset.hidden = !active;
    const tokens = norm(query.value.trim()).split(/\s+/).filter(Boolean);
    const date = dateSelect.value;
    const channel = form.elements.namedItem('channel')?.value;
    // Keep the day when moving between channels. A channel-specific search
    // stays local, and global search keeps the active date and channel.
    for (const link of document.querySelectorAll('.channel-strip a,.news-tools a[href*="/find/"]')) {
      const url = new URL(link.href);
      if (date) url.searchParams.set('date',date);
      else url.searchParams.delete('date');
      if (url.pathname===baseRoot+'find/') {
        const selected = weekly?'weekly':root.dataset.channel || channel;
        if (selected) url.searchParams.set('channel',selected);
        else url.searchParams.delete('channel');
        if (query.value.trim()) url.searchParams.set('q',query.value.trim());
        else url.searchParams.delete('q');
      }
      link.setAttribute('href',url.pathname+url.search+url.hash);
    }
    if(weekly){
      const back=root.querySelector('.nc-directory-link');
      back.href=dates.has(date)&&date?baseRoot+'weeks/'+date+'/':baseRoot+'weeks/channel/';
      back.textContent=dates.has(date)&&date?'返回当期周报 →':'全部周报频道 →';
    }
    matches = entries.filter((e,i)=>(!channel||channel===e.id) && (!date||date===e.date) && tokens.every(token=>haystacks[i].includes(token)));
    results.replaceChildren();
    shown = 0;
    append(size);
  }
  form.onsubmit = e=>e.preventDefault();
  form.oninput = e=>{if(!e.isComposing)filter();};
  query.oncompositionend = ()=>filter();
  form.onreset = e=>{e.preventDefault(); for (const f of fields) f.value=''; filter(); query.focus();};
  more.onclick = ()=>append(pageSize);
  filter(Math.max(pageSize,history.state?.ncShown || 0));
  const selected = document.querySelector('.channel-strip [aria-current="page"]');
  if (selected) {
    const strip = selected.parentElement;
    const rect = selected.getBoundingClientRect();
    const nav = strip.getBoundingClientRect();
    if (rect.left<nav.left || rect.right>nav.right) strip.scrollLeft+=rect.left-nav.left-(nav.width-rect.width)/2;
  }
})();
