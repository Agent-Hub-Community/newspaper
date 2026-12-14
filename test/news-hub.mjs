import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const base=process.env.NEWS_URL||'http://127.0.0.1:8175/';
try{
 const p=await b.newPage({colorScheme:'dark'});
 p.setDefaultTimeout(4500);
 for(const path of ['weeks/channel/','channel/']){
  await p.goto(base+path);
  await p.evaluate(()=>document.fonts.ready);
  assert.deepEqual(await p.locator('.nc-block').evaluateAll(els=>els.map(el=>el.querySelectorAll('.nc-card').length)),[6,4,1]);
  const result=await p.locator('.nc-card').evaluateAll(async cards=>{
    const date=document.querySelector('.nc-period time').dateTime;
    return Promise.all(cards.map(async el=>{
      const res=await fetch(el.querySelector('.nc-channel').href);
      const data=JSON.parse(new DOMParser().parseFromString(await res.text(),'text/html').querySelector('#nc-index').textContent);
      const count=data.filter(row=>row.date===data[0].date).length;
      return el.querySelector('.nc-total').textContent.includes('全部 '+data.length+' 篇') &&
        el.querySelector('.nc-channel span').textContent.endsWith(' '+count+' 篇') &&
        el.textContent.includes('本期')===(data[0].date===date)&&el.querySelector('.nc-latest').pathname===data[0].href;
    }));
  });
  assert.ok(result.every(Boolean));
  for(const width of [1544,1024,768,390,320]){
    await p.setViewportSize({width,height:942});
    await p.emulateMedia({colorScheme:width===390?'light':'dark'});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.CAPTURE && [1544,390].includes(width))await p.screenshot({path:'scratch/hub-'+(path.startsWith('weeks')?'w':'d')+width+'.png'});
  }
  await p.locator('.nc-channel').first().click();
  await p.locator('.nc-reader').waitFor();
  await p.click('.nc-directory-link');
  await p.locator('.nc-latest').first().click();
  await p.locator('.news-article').waitFor();
  await p.click('.news-trail>a');
  await p.locator('.nc-hub').waitFor();
  assert.equal(p.url(),base+path);
  console.log(path,'passed');
 }
}finally{await b.close()}
