// Full issues carry messages, lightweight editions carry only discussionMeta.
// Speaker numbers are anonymous and local to a group. Never join across groups.
const count = n => Number.isInteger(n) && n > 0 ? n : 0;
const saturation = (n, limit) => Math.min(1, Math.log1p(n) / Math.log1p(limit));

function editorial({story, order}, summary, messages) {
  // Inspect edited copy once per signal. Headlines and raw chat never supply keywords.
  const points = story.points || [];
  const copy = [story.tldr, story.text, ...points.map(p => p.text), summary].filter(Boolean).join('\n');
  const resources = (story.resources || []).filter(r => /^https?:\/\//i.test(r.url) && URL.canParse(r.url));
  const links = new Set(resources.map(r => r.url)).size;
  const primary = resources.some(r => /^(paper|code|demo|repo|model|dataset|project)$/.test(r.kind));
  const refs = new Set(points.flatMap(p => p.refs || []).filter(n => count(n) && n <= messages)).size;
  const original = /(?:群友|群里|群内|我们|我自己|本群|自己)[^。！？\n]{0,16}(?:开源|发布|分享了自己|自研|做了|开发|上线|首发)|作者(?:现身|在群)|原创发布|群友自研/.test(copy);
  const tested = /实测|复现|亲测|实操|跑了|测了|排查|排障|对照实验|消融实验|复盘/.test(copy);
  const measured = /\d\s*(?:%|％|倍|毫秒|秒|分钟|小时|美元|元|个测试|次实验|项评测|ms\b|tokens?\b)/i.test(copy);
  const evidence = Math.min(20, 10 * links) + 12 * primary + Math.min(15, 5 * refs);
  const priority = Number.isInteger(order) && order >= 0 ? 12 / (1 + order) : 0;
  const lowSignal = /闲聊|八卦|传闻|水群|吐槽/.test(story.category) || /网传|据传|传言|未经证实|听说|小道消息/.test(copy);
  const discount = lowSignal && !primary && !tested ? 0.25 : 1;
  const value = (copy.trim() ? 12 + priority : 0) + evidence + 18 * original + 18 * tested + 12 * measured;
  const unique = 50 * original + 35 * tested + Math.min(15, 5 * refs);
  return {value: Math.min(100, value) * discount, unique: unique * discount};
}

export function rankStory(item) {
  const groups = new Map();
  const dates = new Set();
  let messages = 0, value = 0, unique = 0;
  for (const row of item.rows || []) {
    const {id, story} = row;
    if (!story || id === 'external' || row.external) continue;
    const chat = story.discussion || [];
    const n = chat.length || count(story.discussionMeta?.count);
    const group = groups.get(id) || {speakers: new Set(), minimum: 0};
    for (const message of chat) if (count(message.speaker)) group.speakers.add(message.speaker);
    // For multiple summaries in one group, only the largest speaker count is certain.
    if (!chat.length) group.minimum = Math.max(group.minimum, Math.min(n, count(story.discussionMeta?.speakers)));
    groups.set(id, group);
    messages += n;
    for (const date of [...(story.dates || []), ...(story.timeline || []).map(t => t.date)]) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))) dates.add(date);
    }
    // Take the strongest reporting, without multiplying its value by repeated coverage.
    const quality = editorial(row, item.summary, n);
    value = Math.max(value, quality.value);
    unique = Math.max(unique, quality.unique);
  }
  const people = [...groups.values()].reduce((n, g) => n + Math.max(g.minimum, g.speakers.size), 0);
  const breadth = [...groups.keys()].filter(Boolean).length;
  const days = Math.max(count(item.days), dates.size);
  const heat = Math.round(45 * saturation(messages, 100) + 55 * saturation(people, 20));
  const reach = Math.round(100 * saturation(Math.max(0, breadth - 1), 3));
  const continuity = Math.round(100 * saturation(Math.max(0, days - 1), 6));
  value = Math.round(value);
  unique = Math.round(unique);
  const score = (30 * value + 25 * heat + 20 * reach + 15 * continuity + 10 * unique) / 100;
  return {score, heat, value, reach, continuity, unique};
}
