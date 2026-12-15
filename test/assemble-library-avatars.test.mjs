import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const placeholder = await readFile(new URL('./fixtures/placeholder-avatar.png', import.meta.url));
const photo = Buffer.from([255, 216, 255, 0, 1, 2, 3]);
const hashName = (bytes, ext) => `${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.${ext}`;

// The script writes data/ next to itself, so it runs from a copy whose lib/ points at the real modules.
test('library sharers with the WeChat placeholder avatar are rejected without review', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'assemble-library-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'scripts'));
  await copyFile(path.join(repo, 'scripts/assemble-library.mjs'), path.join(root, 'scripts/assemble-library.mjs'));
  await symlink(path.join(repo, 'lib'), path.join(root, 'lib'));
  const dir = path.join(root, 'scratch/library');
  const save = async (name, value) => {
    await mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await writeFile(path.join(dir, name), Buffer.isBuffer(value) ? value : JSON.stringify(value));
  };
  const urlKey = url => `url-${createHash('sha256').update(url).digest('hex').slice(0, 16)}`;
  const aliceUrl = 'https://wx.qlogo.cn/alice';
  const ghostUrl = 'https://wx.qlogo.cn/ghost';
  const bobUrl = 'https://wx.qlogo.cn/bob';
  await save('candidates.json', {
    since: '2026-10-01', generatedFrom: { through: '2026-10-31' },
    members: { alice: { avatarUrl: aliceUrl }, ghost: { avatarUrl: ghostUrl }, bob: { avatarUrl: bobUrl } },
    candidates: [{ key: 'k1', url: 'https://github.com/example/agent-kit', urls: [], shares: [
      { date: '2026-10-20', group: 'group-1', sender: 'alice' },
      { date: '2026-10-21', group: 'group-2', sender: 'ghost' },
      { date: '2026-10-22', group: 'group-3', sender: 'bob' },
    ] }],
  });
  await save('curated/batch-1.json', { items: [{ keys: ['k1'], title: 'AgentKit: example toolkit', summary: '示例条目。', type: 'code',
    topics: ['coding-agents'], keywords: ['agent', 'toolkit', 'example'], links: [{ key: 'k1', kind: 'code' }] }] });
  // An earlier approval of the placeholder must not let it through.
  await save('avatar-review.json', { approved: [hashName(photo, 'jpg'), hashName(placeholder, 'png')], rejected: [] });
  await save(`avatar-cache/${urlKey(aliceUrl)}.jpg`, photo);
  await save(`avatar-cache/${urlKey(bobUrl)}.png`, placeholder);
  // ghost has no cache entry, so the script downloads it; the stub serves the placeholder instead of the network.
  const stub = path.join(root, 'stub-fetch.mjs');
  await writeFile(stub, `import { readFileSync } from 'node:fs';
globalThis.fetch = async () => new Response(readFileSync(${JSON.stringify(fileURLToPath(new URL('./fixtures/placeholder-avatar.png', import.meta.url)))}));\n`);

  const { stdout } = await promisify(execFile)(process.execPath,
    ['--import', pathToFileURL(stub).href, path.join(root, 'scripts/assemble-library.mjs'), '--dir', dir]);
  const summary = JSON.parse(stdout.slice(0, stdout.lastIndexOf('}') + 1));
  assert.equal(summary.placeholderAvatars, 2);
  assert.equal(summary.pendingAvatars, 0);
  const library = JSON.parse(await readFile(path.join(root, 'data/library.json'), 'utf8'));
  assert.deepEqual(library.items[0].shares.map(share => [share.group, share.avatar]),
    [['group-1', hashName(photo, 'jpg')], ['group-2', null], ['group-3', null]]);
  assert.deepEqual(await readdir(path.join(root, 'data/library-avatars')), [hashName(photo, 'jpg')]);
  assert.deepEqual(await readdir(path.join(dir, 'avatars-pending')), []);
  assert.deepEqual(await readdir(path.join(dir, 'avatar-cache')), [`${urlKey(aliceUrl)}.jpg`], 'placeholders leave the cache so a later run refetches');
});

test('returning links update a reviewed entry without losing its original credit or double counting a rerun', async t => {
  const root = await mkdtemp(path.join(tmpdir(), 'assemble-repeats-'));
  t.after(() => rm(root, { recursive:true, force:true }));
  const script = path.join(root,'scripts/assemble-library.mjs');
  await mkdir(path.dirname(script));
  await copyFile(path.join(repo,'scripts/assemble-library.mjs'),script);
  await symlink(path.join(repo,'lib'),path.join(root,'lib'),'dir');
  await mkdir(path.join(root,'data'));
  const dir = path.join(root,'review');
  await mkdir(path.join(dir,'curated'),{recursive:true});
  const file = path.join(root,'data/library.json');
  const url = 'https://github.com/example/agent-kit';
  const { resourceKey } = await import('../lib/library.mjs');
  const original = {date:'2026-10-01',group:'group-1',avatar:null};
  const item = {id:'agent-kit',type:'code',title:'Agent Kit',summary:'编程工具',topics:['computer-use'],
    keywords:['agent','kit','code'],links:[{kind:'code',url}],shares:[original]};
  await writeFile(file,JSON.stringify({version:1,through:'2026-10-02',items:[item]}));
  const next = {date:'2026-10-04',group:'group-2',avatar:null};
  await writeFile(path.join(dir,'candidates.json'),JSON.stringify({since:'2026-10-03',generatedFrom:{through:'2026-10-05'},
    candidates:[{key:resourceKey(url),curated:true,url,urls:[],shares:[next,next]}]}));
  for (let i=0;i<2;i++) {
    await promisify(execFile)(process.execPath,[script,'--dir',dir]);
    assert.deepEqual(JSON.parse(await readFile(file,'utf8')).items,[{...item,shares:[original,next]}]);
  }
});
