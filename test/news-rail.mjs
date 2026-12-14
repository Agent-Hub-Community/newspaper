import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
 for(const [width,path,count] of [[390,'weeks/',9],[1280,'weeks/2026-11-15/',16],[320,'',6]]){
  const p=await b.newPage({viewport:{width,height:880},colorScheme:'dark'});
  p.setDefaultTimeout(4000);
  await p.goto((process.env.NEWS_URL||'http://127.0.0.1:8175/')+path);
  const pills=p.locator('.lead-rail button');
  assert.equal(await pills.count(),count);
  await pills.first().click();
  await p.keyboard.press('ArrowLeft');
  await p.waitForFunction(n=>{
    const pick=document.querySelector('[aria-pressed=true][data-pick]');
    const rect=pick.getBoundingClientRect(),rail=pick.parentElement.getBoundingClientRect();
    return +pick.dataset.pick===n&&rect.right<=rail.right+1&&rect.left>=rail.left-1;
  },count-1);
  assert.ok(await p.locator('[data-lead="'+(count-1)+'"]').isVisible());
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.CAPTURE)await p.screenshot({path:'scratch/rail-'+width+'.png'});
  await p.keyboard.press('ArrowRight');
  await p.locator('[data-lead="0"]').waitFor();
  console.log(width,'rail passed');
  await p.close();
 }
}finally{await b.close()}
