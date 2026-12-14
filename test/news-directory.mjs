import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const base=process.env.NEWS_URL||'http://127.0.0.1:8175/';
try{
 const p=await browser.newPage({viewport:{width:1440,height:820}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(4000);
 for(const path of ['weeks/','']){
  await p.goto(base+path);
  await p.evaluate(()=>document.fonts.ready);
  await p.click('[data-pick="0"]');
  const total=await p.locator('[data-pick]').count();
  for(const width of [1440,1400,1280,1249,960,390,320,1600]){
    await p.setViewportSize({width,height:820});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const visible=p.locator('[data-pick]:visible');
    if(width>=1280){
      assert.equal(await visible.count(),total);
      const rows=await p.locator('.issue-nav a:has(span)').evaluateAll(links=>links.map(a=>({
        width:a.offsetWidth,height:a.offsetHeight,right:a.querySelector('span').getBoundingClientRect().right
      })));
      assert.equal(rows.length,3);
      assert.ok(rows.every(r=>r.width>=166 && r.height>=60 && r.right===rows[0].right));
    }
    const seen=new Set();
    for(let i=0;i<total;i++){
      const indices=await visible.evaluateAll(buttons=>buttons.map(button=>{
        const rail=button.parentElement;
        if(button.scrollWidth>button.clientWidth+1||rail.scrollWidth>rail.clientWidth+1||rail.offsetHeight!==rail.clientHeight)throw Error('clipped headline');
        return button.dataset.pick;
      }));
      indices.forEach(n=>seen.add(n));
      if(seen.size===total)break;
      await p.click('[aria-label="下一组头条"]');
    }
    assert.equal(seen.size,total);
    for(const id of ['community','news','headlines','top']){
      await p.click('.issue-nav a[href="#'+id+'"]');
      await p.waitForFunction(id=>{
        const el=document.getElementById(id);
        const top=el.getBoundingClientRect().top;
        return document.documentElement.scrollWidth<=innerWidth && (id==='top'?scrollY===0:
          top>=document.querySelector('.issue-nav').offsetHeight && top<innerHeight &&
          document.querySelector('.issue-nav [aria-current]')?.hash==='#'+id);
      },id);
    }
    console.log(path||'daily',width,'passed');
  }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
