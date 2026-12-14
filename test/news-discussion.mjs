import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.NEWS_URL||'http://127.0.0.1:8175/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
for(const width of [1280,390,320]){
  const p=await browser.newPage({viewport:{width,height:844},colorScheme:width===390?'dark':'light'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  p.setDefaultTimeout(3000);
  const click=s=>p.locator(s).first().click();
  const hidden=()=>p.locator('.transcript').waitFor({state:'hidden'});
  const check=async()=>assert.ok(await p.evaluate(()=>[document.documentElement,document.querySelector('.tr-scroll')].every(e=>e.scrollWidth<=e.clientWidth+1)),'overflow at '+width);
  await p.goto(base+'article/2026-12-10/group-5/7f14379e43f3c5/');
  await p.locator('[data-ref="74"]').scrollIntoViewIfNeeded();
  const y=await p.evaluate(()=>scrollY);
  await click('[data-ref="74"]');
  await p.locator('.tr-current[data-number="74"]').waitFor();
  assert.equal(await p.locator('.discussion-entry').count(),82);
  assert.equal(await p.locator('li:has(.discussion-entry[data-number="72"]) time').textContent(),'14:01');
  assert.ok(await p.locator('[data-number="72"]').evaluate(e=>e.getBoundingClientRect().top>=document.querySelector('.tr-scroll').getBoundingClientRect().top));
  await check();
  if(process.env.CAPTURE)await p.screenshot({path:'scratch/tr-'+width+'.png'});
  if(width>959){
    await click('.tr-wide');
    await check();
    await click('.tr-wide');
  }
  await click('.tr-close');
  await hidden();
  await p.waitForFunction(y=>Math.abs(scrollY-y)<3,y);
  await click('.talk-open');
  await p.selectOption('.tr-chapter','23');
  await p.locator('.tr-current[data-number="23"]').waitFor();
  await click('.tr-next');
  await p.locator('.tr-current[data-number="24"]').waitFor();
  assert.ok(await p.locator('.tr-query').isHidden());
  await p.click('.tr-search');
  await p.fill('.tr-query input','HCI');
  await p.locator('.tr-hit').first().waitFor();
  await p.fill('.tr-query input','missing[.*');
  await click('.tr-all');
  assert.ok(await p.locator('.tr-who').isHidden());
  assert.ok(await p.locator('.tr-images').isHidden());
  await click('.tr-filters');
  await p.selectOption('.tr-who','1');
  assert.ok(await p.locator('.discussion-entry:visible').count()<82);
  await click('.tr-reset');
  await click('.tr-images');
  await click('.discussion-image a');
  await p.locator('.discussion-lightbox[open]').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('.discussion-lightbox').waitFor({state:'hidden'});
  await click('.tr-reset');
  await p.selectOption('.tr-chapter','72');
  await click('[data-number="74"] .tr-origin');
  if(width>959){
    await p.waitForFunction(()=>[...document.querySelectorAll('[data-ref="74"]')].some(ref=>{
      const box=ref.getBoundingClientRect();
      return box.height>0 && box.top>=0 && box.bottom<=innerHeight;
    }));
    assert.ok(await p.locator('.transcript').isVisible());
    await click('.tr-close');
  }else{
    await p.waitForFunction(()=>document.activeElement.dataset.ref==='74');
  }
  await hidden();
  await click('[data-talk]');
  await p.goBack();
  await hidden();
  await p.goForward();
  await p.locator('.transcript').waitFor();
  await p.keyboard.press('Escape');
  await hidden();
  for(const [slug,counts] of [['2a18faed1ff133',[2,2]],['6eed3b9113d544',[6,15,61,25,41,13]]]){
    await p.goto(base+'article/2026-12-10/feature/'+slug+'/');
    await p.evaluate(()=>document.fonts.ready);
    await click('[data-talk]');
    await p.locator('.tr-directory').waitFor();
    assert.equal(await p.locator('.tr-source').count(),0);
    assert.deepEqual(await p.locator('.tr-section').evaluateAll(sections=>
      sections.map(section=>section.querySelectorAll('.discussion-entry').length)),counts);
    const articleY=await p.evaluate(()=>scrollY);
    await click('.tr-directory');
    await p.locator('.tr-menu').waitFor();
    assert.equal(await p.locator('.tr-menu button').count(),counts.length);
    await p.locator('.tr-menu button').last().click();
    await p.locator('.tr-menu').waitFor({state:'hidden'});
    const chosen=p.locator('.tr-section[data-id="talk-'+(counts.length-1)+'"] .tr-current');
    await chosen.waitFor();
    await p.waitForFunction(()=>{
      const view=document.querySelector('.tr-scroll').getBoundingClientRect();
      const current=document.querySelector('.tr-current').getBoundingClientRect();
      return current.bottom>view.top && current.top<view.bottom;
    });
    assert.equal(await p.evaluate(()=>scrollY),articleY);
    assert.equal(await p.locator('.tr-section:visible').count(),counts.length);
    if(counts.length===6)assert.ok(await p.locator('.tr-scroll').evaluate(el=>el.scrollTop>0));
    await check();
    await click('.tr-close');
    await hidden();
  }
  await p.goto(base+'article/2026-12-10/group-5/7f14379e43f3c5/#talk-0-message-74');
  await p.locator('.tr-current[data-number="74"]').waitFor();
  await click('.tr-close');
  await hidden();
  assert.ok(p.url().endsWith('/7f14379e43f3c5/'));
  await p.goto(base+'weeks/2026-11-22/group-9/2/');
  await click('[data-talk]');
  await p.locator('.discussion-entry').first().waitFor();
  await check();
  assert.deepEqual(errors,[]);
  console.log(width,'passed');
  await p.close();
}
}finally{await browser.close()}
