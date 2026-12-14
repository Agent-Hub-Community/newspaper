import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const base=process.env.NEWS_URL||'http://127.0.0.1:8175/';
try{
 for(const width of [1380,1001,960,390,320]){
  const p=await browser.newPage({viewport:{width,height:920},colorScheme:width===390||width===960?'light':'dark'});
  p.setDefaultTimeout(5000);
  for(const [path,count] of [['weeks/',8],['',28]]){
    await p.goto(base+path+'#news');
    await p.evaluate(()=>document.fonts.ready);
    const links=p.locator('#news li a');
    const scenes=await links.evaluateAll(els=>els.map(a=>{
      const svg=a.querySelector('svg[aria-hidden=true]');
      const b=svg.getBoundingClientRect(), title=a.querySelector('div').getBoundingClientRect();
      if(b.width<60||b.height<42||b.left<title.right||b.right>innerWidth||a.scrollWidth>a.clientWidth+1)throw Error(a.innerText);
      return svg.dataset.illustration;
    }));
    assert.equal(scenes.length,count);
    assert.equal(new Set(scenes).size,count);
    if(process.env.CAPTURE)await p.screenshot({path:'scratch/art-'+(path?'week':'day')+width+'.png'});
    const url=await links.first().evaluate(a=>a.href);
    await links.first().evaluate(a=>a.scrollIntoView({block:'center'}));
    const box=await links.first().locator('svg').boundingBox();
    await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
    await p.waitForURL(url);
  }
  console.log('passed',width);
  await p.close();
 }
}finally{await browser.close()}
