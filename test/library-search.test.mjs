import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createLibrarySearch } from '../feedback/library-search.mjs';
import { librarySearchUrl, readingBase, contentBase } from '../lib/agent-reading.mjs';

const data = { coverage: { through: '2026-10-15' }, types: [{ id: 'benchmark' }, { id: 'code' }],
  topics: [{ id: 'computer-use' }, { id: 'training' }], keywords: [{ keyword: 'agent skills', aliases: ['技能'] }], items: [
    { id: 'a', title: '桌面 agent skills', summary: 'Computer use evaluation', type: 'benchmark', topics: ['computer-use'],
      keywords: ['agent skills'], links: [{ kind: 'code', url: 'https://example.org/a' }], shared: [], related: [],
      url: contentBase + 'library/#a', discussions: [{ date: '2026-10-15', group: 'group-2', url: contentBase + 'daily/2026-10-15/group-2/#topic-1' }] },
    { id: 'b', title: 'Computer use benchmark', summary: 'Evaluate desktop agents', type: 'benchmark', topics: ['computer-use'],
      keywords: [], links: [], shared: [], related: [], discussions: [], url: contentBase + 'library/#b' },
    { id: 'c', title: 'agent skills training', summary: 'RL framework', type: 'code', topics: ['training'], keywords: ['agent skills'],
      links: [], shared: [], related: [], discussions: [], url: contentBase + 'library/#c' },
  ] };
function fixture(fetchContent, now) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../feedback/schema.sql', import.meta.url), 'utf8'));
  const env = { DB: { prepare: sql => ({ bind: (...values) => ({ run: async () => db.prepare(sql).run(...values) }) }) } };
  const handler = createLibrarySearch(fetchContent || (async () => Response.json(data)), now);
  const call = (query = '', options) => handler(new Request(librarySearchUrl + query, options), env);
  return { db, env, call };
}

test('public library API combines search and filters, paginates, and supplies discussion reads', async () => {
  const { call, db } = fixture();
  const first = await (await call('?type=benchmark&topic=computer-use&limit=1')).json();
  assert.equal(first.total, 2);
  assert.equal(first.next_offset, 1);
  assert.equal(first.items[0].discussions[0].read_url, readingBase + 'daily/2026-10-15/group-2/index.md');
  const second = await (await call('?type=benchmark&topic=computer-use&limit=1&offset=1')).json();
  assert.equal(second.next_offset, null);
  assert.notEqual(first.items[0].id, second.items[0].id);
  const alias = await (await call('?keyword=' + encodeURIComponent('技能'))).json();
  assert.equal(alias.total, 2);
  const found = await (await call('?q=computer%20use&type=benchmark')).json();
  assert.equal(found.total, 2);
  const none = await (await call('?q=absentunfindable&analytics_test=1')).json();
  assert.equal(none.total, 0);
  assert.deepEqual(none.items, []);
  assert.deepEqual(none.query.unmatched_terms, ['absentunfindable']);
  assert.equal(none.retry_url, null, 'nothing is left to retry');
  assert.match(none.hint, /never uses/);
  assert.equal(found.items[0].relevance, 1);
  assert.equal(db.prepare('SELECT SUM(requests) n FROM agent_reads WHERE is_test=1 AND status=200').get().n, 1);
  assert.equal(db.prepare('SELECT DISTINCT path FROM agent_reads').get().path, 'library/search');
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM agent_reads').all()).includes('absentunfindable'));
});

test('public queries cannot request SQL, unbounded pages or external sources', async () => {
  let calls = 0;
  const { call, env, db } = fixture(async () => { calls++; return Response.json(data); });
  for (const query of ['?sql=SELECT', '?url=https://evil.example', '?limit=21', '?limit=-1', '?offset=1.5', '?q=a&q=b', '?analytics_test=0', '?q=' + 'a'.repeat(121)]) {
    assert.equal((await call(query)).status, 400, query);
  }
  assert.equal((await call('', { method: 'POST' })).status, 405);
  assert.equal((await call('', { method: 'OPTIONS' })).status, 204);
  assert.equal(calls, 0);
  assert.equal((await call('?type=secret')).status, 400);
  env.READ_RATE_LIMITER = { limit: async () => ({ success: false }) };
  const limited = await call();
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).code, 'rate_limited');
  env.READ_RATE_LIMITER.limit = async () => { throw new Error('limiter down'); };
  assert.equal((await call()).status, 503);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM agent_reads').get().n, 0);
});

test('concurrent cold queries share a load; expiry refreshes and failures have a bounded retry window', async () => {
  let time = 0, loads = 0, release;
  const gate = new Promise(resolve => { release = resolve; });
  const { call } = fixture(async (url, options) => {
    assert.equal(url, contentBase + 'library/resources.json');
    assert.equal(options.redirect, 'manual');
    loads++;
    await gate;
    if (loads === 2) throw new Error('upstream unavailable');
    return Response.json(loads > 2 ? { ...data, items: data.items.slice(0, 1) } : data);
  }, () => time);
  const requests = [call(), call('?q=desktop')];
  release();
  assert.ok((await Promise.all(requests)).every(r => r.status === 200));
  assert.equal(loads, 1);
  time = 300001;
  const kept = await (await call()).json();
  assert.equal(kept.stale, true, 'a failed refresh keeps serving the previous library');
  assert.equal(kept.total, 3);
  assert.equal((await (await call()).json()).stale, true);
  assert.equal(loads, 2);
  time += 30001;
  assert.equal((await (await call()).json()).total, 1);
  assert.equal(loads, 3);
});

test('public library search shares synonyms and separates content revision from cache load time', async () => {
  let time = 0;
  const source = { ...data, revision: 'content-1', vocabulary: { expand: {}, groups: [['画图', '绘图']] }, items: [
    { ...data.items[0], id: 'drawing', title: '科研绘图工具', summary: '制作论文图表。', keywords: [] },
  ] };
  const { call } = fixture(async () => Response.json(source), () => time);
  const a = await (await call('?q=' + encodeURIComponent('画图'))).json();
  assert.equal(a.total, 1);
  time = 300001;
  const b = await (await call('?q=' + encodeURIComponent('绘图'))).json();
  assert.equal(b.items[0].id, a.items[0].id);
  assert.equal(b.revision, a.revision);
  assert.notEqual(b.source_loaded_at, a.source_loaded_at);
});

test('library pagination pins the content revision and rejects changed snapshots', async () => {
  const revision = '1'.repeat(64);
  const { call } = fixture(async () => Response.json({ ...data, revision }));
  const first = await (await call('?limit=1')).json();
  assert.equal(new URL(first.next_url).searchParams.get('revision'), revision);
  assert.equal((await call('?revision=' + revision)).status, 200);
  const changed = await call('?type=benchmark&offset=1&revision=' + '2'.repeat(64));
  assert.equal(changed.status, 409);
  const conflict = await changed.json();
  assert.equal(conflict.code, 'revision_conflict');
  const restart = new URL(conflict.restart_url);
  assert.equal(restart.searchParams.get('type'), 'benchmark', 'the restart keeps the filters');
  assert.ok(!restart.searchParams.has('revision') && !restart.searchParams.has('offset'));
});

test('library results read as content items, and errors name the parameter to fix', async () => {
  const { call } = fixture();
  const page = await (await call('?type=code')).json();
  assert.equal(page.limit, 5, 'the default page size matches the content API');
  assert.equal(page.items[0].content_id, 'library:c');
  const more = new URL(page.items[0].discussion_search_url);
  assert.equal(more.pathname, '/content/search');
  assert.equal(more.searchParams.get('q'), 'agent skills training', 'unlinked discussions are found by the work name');
  assert.equal(new URL(page.items[0].detail_url).searchParams.get('id'), 'library:c');
  assert.ok(page.available, 'the first page lists the filter values');
  const later = await (await call('?limit=1&offset=1')).json();
  assert.ok(!('available' in later), 'later pages skip the unchanged filter values');
  const type = await (await call('?topic=nope')).json();
  assert.deepEqual([type.code, type.param], ['invalid_parameter', 'topic']);
  assert.ok(type.available.topics.length);
  const keyword = await call('?keyword=' + encodeURIComponent('不存在的关键词'));
  assert.equal(keyword.status, 400, 'an unknown keyword is an error, not an empty list');
  assert.equal((await keyword.json()).param, 'keyword');
  assert.equal((await (await call('?keyword=' + encodeURIComponent('技能'))).json()).total, 2, 'aliases still resolve');
  assert.equal((await call('?limit=')).status, 200, 'an empty value means not given');
  assert.equal((await (await call('?limit=99')).json()).param, 'limit');
});

test('when a library refresh fails, every waiting request gets the previous data', async () => {
  let time = 0, loads = 0;
  const { call } = fixture(async () => { loads++; if (loads > 1) throw new Error('upstream down'); return Response.json(data); }, () => time);
  assert.equal((await call()).status, 200);
  time = 300001;
  const bodies = await Promise.all([1, 2, 3].map(async () => (await call('?q=desktop')).json()));
  assert.ok(bodies.every(body => body.stale === true && body.total >= 1));
  assert.equal(loads, 2);
});

test('library search supports has, group, discussed, since/until, and heat/active sorting', async () => {
  const rich = {
    ...data,
    groups: [{ id: 'group-1', label: '一群' }, { id: 'group-3', label: '三群' }],
    link_kinds: [{ id: 'paper', label: '论文' }, { id: 'code', label: '代码' }],
    items: [
      { ...data.items[0], first_shared: '2026-10-10', last_shared: '2026-10-15', heat: 12, discussion_count: 1,
        shared: [{ date: '2026-10-10', group: 'group-1' }, { date: '2026-10-15', group: 'group-3' }] },
      { ...data.items[1], first_shared: '2026-10-12', last_shared: '2026-10-12', heat: 5, discussion_count: 0,
        links: [{ kind: 'paper', url: 'https://arxiv.org/abs/2610.00001' }],
        shared: [{ date: '2026-10-12', group: 'group-1' }] },
      { ...data.items[2], first_shared: '2026-10-01', last_shared: '2026-10-18', heat: 20, discussion_count: 0,
        links: [{ kind: 'code', url: 'https://github.com/org/c' }],
        shared: [{ date: '2026-10-01', group: 'group-3' }, { date: '2026-10-18', group: 'group-3' }] },
    ],
  };
  const { call } = fixture(async () => Response.json(rich));
  const withCode = await (await call('?has=code')).json();
  assert.deepEqual(withCode.items.map(i => i.id).sort(), ['a', 'c']);
  const discussedOnly = await (await call('?discussed=1')).json();
  assert.deepEqual(discussedOnly.items.map(i => i.id), ['a']);
  const inGroup3 = await (await call('?group=group-3')).json();
  assert.deepEqual(inGroup3.items.map(i => i.id).sort(), ['a', 'c']);
  const ranged = await (await call('?since=2026-10-14&until=2026-10-16')).json();
  assert.deepEqual(ranged.items.map(i => i.id), ['a', 'c']);
  const byHeat = await (await call('?sort=heat')).json();
  assert.deepEqual(byHeat.items.map(i => i.id), ['c', 'a', 'b']);
  assert.equal(byHeat.items[0].heat, 20);
  const byActive = await (await call('?sort=active')).json();
  assert.deepEqual(byActive.items.map(i => i.id), ['c', 'a', 'b']);
  assert.equal(byActive.items[0].last_shared, '2026-10-18');
  assert.equal((await call('?sort=bogus')).status, 400);
  assert.equal((await call('?has=invalid')).status, 400);
  assert.equal((await call('?since=2026-10-20&until=2026-10-10')).status, 400);
});

test('from/to requires a dated share in the requested group and reports exact matches', async () => {
  const shared = [{ date: '2026-10-10', group: 'group-1' }, { date: '2026-10-15', group: 'group-3' }];
  const rich = { ...data, items: [{ ...data.items[0], shared }] };
  const { call } = fixture(async () => Response.json(rich));
  const gap = await (await call('?from=2026-10-11&to=2026-10-14')).json();
  assert.equal(gap.total, 0);
  const wrong = await (await call('?from=2026-10-15&group=group-1')).json();
  assert.equal(wrong.total, 0);
  const yes = await (await call('?from=2026-10-15&group=group-3&facets=1')).json();
  assert.deepEqual(yes.items[0].matched_shared, shared.slice(1));
  assert.deepEqual(yes.facets.group, { 'group-3': 1 });
  for (const query of ['?from=2026-10-11&until=2026-10-15', '?to=2026-02-30', '?from=2026-10-15&to=2026-10-14',
    '?facets=2', '?view=linked', '?=x']) assert.equal((await call(query)).status, 400);
});

test('compact library search can page and count resources without repeated share or link inflation', async () => {
  const rich = structuredClone(data);
  rich.revision = 'a'.repeat(64);
  rich.items[0].web_url = contentBase + 'library/?item=a';
  rich.items[0].links.push({kind: 'code', url: 'https://example.org/other'});
  const { call } = fixture(async () => Response.json(rich));
  const result = await (await call('?view=compact&facets=1&limit=1')).json();
  assert.equal(result.facets.has.code, 1);
  assert.equal(result.facets.topic['computer-use'], 2);
  assert.equal(result.items[0].web_url, rich.items[0].web_url);
  assert.ok(result.items[0].detail_url);
  assert.ok(!('discussions' in result.items[0]));
  assert.ok(!('available' in result));
  const next = new URL(result.next_url);
  assert.equal(next.searchParams.get('revision'), rich.revision);
  const second = await (await call(next.search)).json();
  assert.deepEqual(second.facets, result.facets);
  assert.notEqual(second.items[0].id, result.items[0].id);
});
