import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const base=process.env.NEWS_URL||'http://127.0.0.1:8175/';
try{
 for(const width of [1280,390]){
  const p=await browser.newPage({viewport:{width,height:860},colorScheme:'dark'});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  for(const path of ['','weeks/']){
    await p.goto(base+path+'#community');
    const cards=p.locator('.story-item:visible');
    async function read(key){
      const rows=await cards.evaluateAll((els,key)=>els.map(e=>[Number(e.dataset[key]),e.querySelector('a').pathname,Number(e.querySelector('.story-index').textContent)]),key);
      assert.ok(rows.length>1 && rows.every(([value,,num],i)=>num===i+1&&(!i||value<=rows[i-1][0])));
      return rows.map(r=>r[1]);
    }
    const recommended=await read('score');
    await p.click('[data-feed=hot]');
    const hot=await read('heat');
    assert.notDeepEqual(hot,recommended);
    assert.deepEqual([...hot].sort(),[...recommended].sort());
    await cards.first().locator('a').click();
    await p.click(path?'.nw-crumb>a':'.news-back');
    await p.locator('[data-feed=hot][aria-pressed=true]').waitFor();
    assert.deepEqual(await read('heat'),hot);
    await p.click('[data-feed=multi]');
    await read('score');
    await p.click('[data-feed=all]');
    assert.deepEqual(await read('score'),recommended);
    console.log(width,path||'daily',hot[0],'passed');
  }
  await p.click('[data-pick="0"]');
  await p.click('[data-lead="0"] h1 a');
  assert.equal(await p.locator('.news-copy .section-from a').count(),4);
  assert.equal(await p.locator('[data-transcript]').count(),4);
  await p.locator('.talk-open').last().click();
  await p.locator('.transcript').waitFor();
  await p.click('.tr-close');
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await browser.close()}
