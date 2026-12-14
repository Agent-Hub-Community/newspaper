import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { previewAgents } from '../scripts/preview-agents.mjs';

test('loopback preview serves local files and query handlers but never follows outside symlinks', async t => {
  const temp = await mkdtemp(path.join(tmpdir(), 'reader-preview-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'build');
  for (const dir of ['search','library']) await mkdir(path.join(root, dir), { recursive: true });
  await writeFile(path.join(root, 'index.html'), '<p>Sample</p>');
  await writeFile(path.join(temp, 'private.txt'), 'outside');
  await symlink(path.join(temp, 'private.txt'), path.join(root, 'outside.txt'));
  await writeFile(path.join(root, 'library/resources.json'), JSON.stringify({
    types: [], topics: [], keywords: [], items: [],
  }));
  await writeFile(path.join(root, 'search/catalog.json'), JSON.stringify({
    schema_version: 1, revision: 'a'.repeat(64), vocabulary: { groups: [] }, latest: {}, editions: [],
    entries: ['one', 'two'].map(id => ({ id, kind: 'daily', title: id, date: '2026-10-10',
      text: 'Example', keywords: [], url: '/sample/', read_url: '/sample.md' })),
  }));
  const server = await previewAgents(root, 0);
  t.after(() => server.close());
  const {address, port} = server.address();
  assert.equal(address, '127.0.0.1');
  const origin = 'http://' + address + ':' + port;
  assert.equal(await (await fetch(origin)).text(), '<p>Sample</p>');
  assert.equal((await fetch(origin + '/outside.txt')).status, 404);
  assert.equal((await fetch(origin + '/..%2Fprivate.txt')).status, 404);
  assert.equal((await fetch(origin + '/library/search', {method: 'POST'})).status, 405);
  assert.equal((await (await fetch(origin + '/library/search')).json()).total, 0);
  const reply = await fetch(origin + '/content/search?limit=1');
  assert.equal(reply.headers.get('X-AgentHub-Recorded'), null);
  assert.equal(reply.headers.get('Access-Control-Allow-Origin'), null);
  const page = await reply.json();
  assert.equal(new URL(page.next_url).origin, origin);
  assert.equal((await (await fetch(page.next_url)).json()).items[0].id, 'two');
});
