import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewAgents } from '../scripts/preview-agents.mjs';

const server = await previewAgents(process.argv[2] || 'dist-news', 0);
const base = 'http://127.0.0.1:'+server.address().port;
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const get = async address => {
  assert.equal(new URL(address).origin,base);
  const response = await fetch(address);
  assert.equal(response.status,200,address);
  return response.json();
};
try {
  let prompt;
  for(const width of [1440,390,320]) {
    const context = await browser.newContext({permissions:['clipboard-read','clipboard-write'],viewport:{width,height:850},colorScheme:width===390?'light':'dark'});
    const p = await context.newPage();
    const errors = [];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(4500);
    await p.goto(base+'/agents/');
    assert.equal(await p.locator('main button').count(),1);
    assert.equal(await p.locator('main input, main a, main select,main form').count(),0);
    await p.click('.copy[data-copy="install-skill"]');
    prompt = await p.evaluate(()=>navigator.clipboard.readText());
    assert.equal(prompt,await p.textContent('#install-skill'));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.goto(base+'/library/');
    assert.equal(await p.locator('main #agents, main #ask-agent,main a[href$="/agents/"]').count(),0);
    await p.locator('.entry-title a[data-detail-id]').first().click();
    await p.waitForSelector('#library-detail[open]');
    assert.ok(p.url().includes('item='));
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(width,'passed');
  }
  // Follow the single URL the user actually copied. No HTML or preset API host needed.
  const links = prompt.match(/https?:\/\/[^\s]+/g);
  assert.equal(links.length,1);
  assert.equal(links[0], base+'/skill.md');
  const skill = await (await fetch(links[0])).text();
  assert.match(skill, /^---\nname: agenthub\n/);
  const index = await get(base+'/.well-known/skills/index.json');
  assert.equal(index.skills[0].name,'agenthub');
  for (const alias of ['/agents/SKILL.md','/.well-known/skills/agenthub/SKILL.md']) {
    assert.equal(await (await fetch(base+alias)).text(),skill);
  }
  assert.equal((await fetch(base+'/.well-known/other')).status,404);
  const start = await get(skill.match(/https?:\/\/[^\s]+\/agents\/start\.json/)[0]);
  assert.equal(start.skill, links[0]);
  const updates = await get(start.operations.updates.url);
  const shard = updates.shards[0];
  assert.equal((await get(new URL(shard.path,start.fallback.base))).digest,shard.digest);
  const timeline = await get(start.operations.timeline.example);
  assert.ok(timeline.items.length);
  const {edition,search,read,library} = start.operations;
  const current = await get(edition.example);
  const first = current.groups.flatMap(g=>g.topics)[0];
  assert.equal((await get(first.detail_url)).item.id,first.id);
  const page = await get(search.example);
  const ids = page.items.map(item=>item.id);
  assert.ok(ids.length>1);
  const batch = await get(read.url+'?'+new URLSearchParams({ids:ids.join(','),revision:page.revision}));
  assert.deepEqual(batch.items.map(i=>i.id),ids);
  assert.deepEqual(batch.missing_ids,[]);
  assert.ok(batch.items.every(i=>i.text && (i.web_url || i.url) && !('discussion' in i)));
  const resources = await get(library.url+'?'+new URLSearchParams({...library.defaults,q:'computer use'}));
  assert.ok(resources.items[0].content_id);
  const resource = resources.items[0];
  const source = (await get(resource.detail_url)).item.links[0].url;
  const reverse = await get(search.url+'?'+new URLSearchParams({url:source,kind:'library'}));
  assert.ok(reverse.items.some(i=>i.id===resource.content_id));
  const related = await get(start.operations.related.url+'?'+new URLSearchParams({id:resource.content_id}));
  assert.ok(related.items.every(i=>i.reasons.length && i.id!==resource.content_id));
  const manifest = await get(start.fallback.manifest);
  const outline = await get(new URL(manifest.latest.daily.path,start.fallback.base));
  assert.equal((await get(new URL(outline.items[0].json,start.fallback.base))).id,outline.items[0].id);
  console.log('Discovery, edition, individual, batch, resource and static reads passed');
} finally { await browser.close();server.close(); }
