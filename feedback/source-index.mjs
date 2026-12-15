// Use the same identities as the published library, including arXiv mirrors and repository README links.
// These URLs are only identifiers. Nothing here resolves or fetches a caller-supplied address.
import { resourceKey } from '../lib/resource-key.mjs';

export function sourceKey(raw) {
  if (typeof raw !== 'string' || raw.length > 2048 || !/^https?:\/\/[^/]/i.test(raw) || /[\s\\]/.test(raw)) return null;
  try { return resourceKey(raw); } catch { return null; }
}

function bucket(map, key, make) {
  if (!map.has(key)) map.set(key, make());
  return map.get(key);
}

// Each catalog owns one lazy index. No relationships inferred from names, domains or raw chat.
export function createSourceIndex(entries, byId) {
  const sources = new Map(), keys = new Map(), edges = new Map();
  function connect(a, b, reason) {
    if (a === b || !byId.has(b)) return;
    bucket(edges, a, () => new Map()).set(b, reason);
    bucket(edges, b, () => new Map()).set(a, reason);
  }
  for (const item of entries) {
    for (const link of item.resources ?? item.links ?? []) {
      const key = sourceKey(link?.url);
      if (!key) continue;
      bucket(keys, item.id, () => new Set()).add(key);
      const matches = bucket(sources, key, () => new Map());
      const urls = bucket(matches, item.id, () => []);
      if (!urls.includes(link.url)) urls.push(link.url);
    }
    for (const discussion of item.discussions || []) connect(item.id, discussion.id, 'linked_discussion');
    for (const resource of item.related || []) connect(item.id, 'library:' + resource, 'similar_resource');
  }
  function related(id) {
    const results = new Map();
    const row = key => bucket(results, key, () => ({ reasons: [], matched_urls: [], score: 0 }));
    for (const key of keys.get(id) || []) {
      for (const [other, urls] of sources.get(key)) {
        if (other === id) continue;
        const result = row(other);
        if (!result.matched_urls.length) result.reasons.push('shared_source');
        result.matched_urls.push(...urls);
        result.score += 4;
      }
    }
    for (const [other, reason] of edges.get(id) || []) {
      const result = row(other);
      result.reasons.push(reason);
      result.score += reason === 'linked_discussion' ? 2 : 1;
    }
    return results;
  }
  return { related, lookup: key => sources.get(key) || new Map() };
}

// Sorting partial BM25 hits by date can bury the actual event behind hundreds of
// unrelated uses of “Code” or “Self”. Keep the phrase together across spelling variants.
const phrase = value => value.normalize('NFKC').toLowerCase().replace(/[\s_‐‑–-]+/g, ' ');
export function createPhraseIndex(entries) {
  const texts = entries.map(item => [item.title, ...item.keywords, item.text, item.ai_comment,
    ...(item.resources ?? item.links ?? []).flatMap(link => [link?.label, link?.url])]
    .filter(Boolean).map(phrase).join('\0'));
  return query => {
    const term = phrase(query);
    const word = c => !!c && /[a-z0-9]/.test(c);
    return i => {
      const text = texts[i];
      let start = text.indexOf(term);
      while (start >= 0) {
        if (!(word(term[0]) && word(text[start - 1])) &&
            !(word(term.at(-1)) && word(text[start + term.length]))) return true;
        start = text.indexOf(term, start + 1);
      }
      return false;
    };
  };
}
