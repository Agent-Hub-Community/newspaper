import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
 for(const width of [1280,960,768,390,320]){
  const p=await browser.newPage({viewport:{width,height:829},colorScheme:width===768?'light':'dark'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(3500);
  await p.goto((process.env.NEWS_URL||'http://127.0.0.1:8175/')+'article/2026-12-10/feature/6eed3b9113d544/');
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await p.locator('.in-this a').count(),6);
  const capture=async stage=>{if(process.env.CAPTURE)await p.screenshot({path:'scratch/toc-'+stage+width+'.png'})};
  const jump=async n=>{
    await p.click('.in-this a[href="#section-'+n+'"]');
    await p.waitForFunction(n=>{
      const h=document.getElementById('section-'+n);
      return h.getBoundingClientRect().top>=document.querySelector('.news-trail').getBoundingClientRect().bottom-1 &&
        h.getBoundingClientRect().top<110 && document.querySelector('.in-this [aria-current]')?.hash==='#section-'+n;
    },n);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  };
  if(width>900)assert.ok(await p.evaluate(()=>document.querySelector('.in-this').getBoundingClientRect().right<document.querySelector('.news-article').getBoundingClientRect().left));
  else await p.click('.toc-toggle');
  assert.ok(await p.locator('.in-this a span').evaluateAll(nodes=>nodes.every(el=>
    el.getBoundingClientRect().height<=parseFloat(getComputedStyle(el).lineHeight)+1)));
  await capture('open');
  await jump(2);
  await capture('jump');
  if(width>959){
    await p.click('.news-copy:nth-of-type(3) .talk-open');
    await p.click('.toc-toggle');
    await jump(4);
    await p.locator('[data-id="talk-4"] .tr-current').waitFor();
    await p.click('.tr-close');
    await p.locator('.has-toc>.in-this').waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log(width,'toc passed');
  await p.close();
 }
}finally{await browser.close()}
