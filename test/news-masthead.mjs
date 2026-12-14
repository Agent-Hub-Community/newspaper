import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const base=process.env.NEWS_URL||'http://127.0.0.1:8175/';
try{
 const p=await b.newPage({colorScheme:'dark'});
 p.setDefaultTimeout(4500);
 for(const path of ['weeks/','weeks/2026-11-29/','']){
  await p.goto(base+path);
  await p.evaluate(()=>document.fonts.ready);
  const root=path?'/weeks':'';
  for(const href of ['/channel/','/archive/'])assert.equal(await p.locator('.news-bar nav a[href="'+root+href+'"]').count(),1);
  assert.equal(await p.locator('.issue-select').getAttribute('href'),root+'/archive/');
  for(const width of [1544,1280,1100,960,820,780,710,690,390,320]){
    await p.setViewportSize({width,height:820});
    const menu=p.locator('.channels-toggle');
    if(await menu.isVisible())await menu.click();
    const ok=await p.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const links=[...document.querySelectorAll('.channel-strip a')];
      const nav=box('.news-bar nav'),bar=box('.news-bar');
      const brand=box('.news-brand'),tools=box('.news-tools');
      return Math.abs(nav.left+nav.width/2-bar.left-bar.width/2)<1 &&
        (nav.top>=brand.bottom || (nav.left>=brand.right && nav.right<=tools.left)) &&
        links.length>0 && document.documentElement.scrollWidth===innerWidth &&
        links.every(a=>a.offsetWidth>0&&a.getBoundingClientRect().bottom<=box('.news-header').bottom) &&
        (box('.channels-toggle').width>0 || links.every(a=>a.offsetTop===links[0].offsetTop)) &&
        (innerWidth<1250||Math.abs(box('.channel-strip').left-box('.desk-leads').left)<1);
    });
    assert.ok(ok,path+' '+width);
    if(await menu.isVisible()){
      await p.keyboard.press('Escape');
      assert.equal(await menu.getAttribute('aria-expanded'),'false');
    }
    if(process.env.CAPTURE && path==='weeks/' && width===1544)await p.screenshot({path:'scratch/mast-final.png',clip:{x:0,y:0,width,height:260}});
  }
  console.log(path||'daily','header passed');
 }
}finally{await b.close()}
