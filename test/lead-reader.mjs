import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try {
  for(const width of [1145,1280,390,320]){
    const p=await browser.newPage({viewport:{width,height:780},reducedMotion:width===320?'reduce':'no-preference'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.addInitScript(()=>{
      if(!document.startViewTransition)return;
      const start=document.startViewTransition.bind(document);
      document.startViewTransition=(...args)=>window.transition=start(...args);
    });
    await p.goto(process.env.READER_URL||'http://127.0.0.1:8174/');
    for(const i of [0,1,2]){
      const lead=p.locator('[data-lead="'+i+'"]');
      await p.click('[data-pick="'+i+'"]');
      const title=await lead.locator('h1').textContent();
      const x=(await lead.locator('h1').boundingBox()).x;
      await lead.locator('.front-read a').click();
      await p.locator('.lead-story').waitFor();
      await p.evaluate(()=>window.transition?.finished);
      assert.equal(await p.locator('.lead-reader h1').textContent(),title);
      assert.ok(Math.abs((await p.locator('.lead-reader h1').boundingBox()).x-x)<2);
      assert.equal(await p.locator('.brief:visible').count(),1);
      assert.equal(await p.locator('.lead-story').getAttribute('id'),new URL(p.url()).hash.slice(1));
      console.log(width,i,await p.evaluate(()=>[scrollY,history.state?.place,document.activeElement.id]));
      assert.equal(await p.evaluate(()=>scrollY),0);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(i===0)await p.click('.lead-reader a');
      else await p.goBack();
      await lead.waitFor();
      await p.evaluate(()=>window.transition?.finished);
      assert.equal(await p.locator('[data-pick="'+i+'"]').getAttribute('aria-pressed'),'true');
    }
    assert.deepEqual(errors,[]);
    console.log(width,'passed');
    await p.close();
  }
} finally { await browser.close(); }
