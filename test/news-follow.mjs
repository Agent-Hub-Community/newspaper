import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try {
  for(const [width,height] of [[1280,844],[960,780],[1440,1100]]){
    const p=await browser.newPage({viewport:{width,height}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(3500);
    await p.goto((process.env.NEWS_URL||'http://127.0.0.1:8175/')+'article/2026-12-10/group-5/7f14379e43f3c5/#talk-0');
    await p.evaluate(()=>document.fonts.ready);
    const go=async ratio=>{
      await p.evaluate(r=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*r),ratio);
    };
    const expect=async n=>p.waitForFunction(n=>{
      const el=document.querySelector('.tr-current');
      const box=el.getBoundingClientRect(), view=document.querySelector('.tr-scroll').getBoundingClientRect();
      return +el.dataset.number===n&&box.top>=view.top&&box.bottom<=view.bottom;
    },n);
    await expect(1);
    const resume=p.locator('.tr-follow');
    assert.ok(await resume.isHidden());
    const whilePaused=async ratio=>{
      await resume.waitFor();
      const panel=p.locator('.tr-scroll');
      const top=await panel.evaluate(el=>el.scrollTop);
      const current=await p.locator('.tr-current').getAttribute('data-number');
      await go(ratio);
      // Hold the article still beyond its reading-pause debounce.
      await p.waitForTimeout(300);
      assert.ok(await resume.isVisible());
      assert.equal(await panel.evaluate(el=>el.scrollTop),top);
      assert.equal(await p.locator('.tr-current').getAttribute('data-number'),current);
      await resume.click();
      await resume.waitFor({state:'hidden'});
    };
    if(width===1280){
      // Continuous reading must not launch an animation for each wheel event.
      const scrolls=await p.evaluate(async()=>{
        const panel=document.querySelector('.tr-scroll');
        let updates=0;
        const count=()=>updates++;
        panel.addEventListener('scroll',count);
        for(let i=1;i<=30;i++){
          scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*.35*i/30);
          await new Promise(requestAnimationFrame);
        }
        panel.removeEventListener('scroll',count);
        return updates;
      });
      assert.equal(scrolls,0);
      await go(.35);
      await expect(18);
      const y=await p.evaluate(()=>scrollY);
      await p.locator('.tr-scroll').hover();
      await p.mouse.wheel(0,8000);
      await p.waitForFunction(()=>Number(document.querySelector('.tr-current').dataset.number)>60);
      assert.equal(await p.evaluate(()=>scrollY),y);
      await whilePaused(.75);
      await expect(59);
    }
    await go(1);
    await expect(74);
    await go(0);
    await expect(1);
    await p.locator('.tr-scroll').hover();
    await p.mouse.wheel(0,2);
    await resume.waitFor();
    await expect(1);
    await whilePaused(1);
    await expect(74);
    assert.ok(await p.locator('.tr-query').isHidden());
    await p.click('.tr-search');
    await p.fill('.tr-query input','HCI');
    await go(0);
    await expect(79);
    await p.click('.tr-reset');
    await go(1);
    await expect(74);
    await p.click('.tr-close');
    await p.locator('.transcript').waitFor({state:'hidden'});
    await p.waitForFunction(()=>document.querySelector('[data-ref="74"]').getBoundingClientRect().bottom<=innerHeight);
    assert.deepEqual(errors,[]);
    console.log(width,height,'passed');
    await p.close();
  }
}finally{await browser.close()}
