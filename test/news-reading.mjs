import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const base=process.env.NEWS_URL||'http://127.0.0.1:8175/';
try{
 for(const width of [1440,390,320]){
  const p=await browser.newPage({viewport:{width,height:860},colorScheme:width===390?'light':'dark'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.goto(base+'weeks/#community');
  await p.locator('.story-item h2 a').filter({hasText:'Self-Context'}).click();
  await p.evaluate(()=>document.fonts.ready);
  const article=p.locator('.news-article');
  assert.match(await article.innerText(),/5.7 个百分点/);
  assert.doesNotMatch(await article.innerText(),/Workflow-CAD|AcoustiTrace/);
  assert.equal(await p.locator('.reading-end a:visible').count(),1);
  assert.equal(await p.locator('.reading-primary a').getAttribute('href'),'https://arxiv.org/abs/2612.01681');
  const links=await p.locator('.reading-end a').evaluateAll(els=>els.map(e=>e.href));
  assert.equal(links.length,6);
  assert.match(await p.locator('.news-byline').innerText(),/12.02.*8 条发言/);
  assert.ok((await p.locator('.reading-end a').allTextContents()).every(t=>t.includes('Self-Context')));
  const originals=await p.locator('.news-copy .section-from a').evaluateAll(async nodes=>{
    const parser=new DOMParser();
    const urls=await Promise.all(nodes.map(async a=>{
      const d=parser.parseFromString(await (await fetch(a.href)).text(),'text/html');
      return [...d.querySelectorAll('.reading-end a')].map(a=>new URL(a.getAttribute('href'),location.origin).href);
    }));
    return [...new Set(urls.flat())];
  });
  assert.equal(originals.length,18);
  assert.ok(links.every(url=>originals.includes(url)));
  assert.equal(new Set(links).size,links.length);
  if(process.env.CAPTURE)await p.screenshot({path:'scratch/reading-'+width+'.png'});
  for(const id of ['talk-1','talk-0']){
    await p.click('.talk-open[data-source="'+id+'"]');
    await p.locator('.transcript').waitFor();
    assert.deepEqual(await p.locator('.tr-context strong').allTextContents(),['六群','二群']);
    const names=await p.locator('.tr-section[data-id="talk-1"] .discussion-speaker').evaluateAll(nodes=>
      nodes.map(el=>[el.textContent,getComputedStyle(el).color]));
    const palette=new Map(names);
    assert.equal(new Set(palette.values()).size,4);
    assert.ok(names.every(([speaker,color])=>palette.get(speaker)===color));
    await p.click('.tr-close');
  }
  for(const id of ['sources','daily-links']){
    await p.click('#'+id+' summary');
    assert.ok(await p.locator('#'+id+' a:visible').count()>0);
  }
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(width,'reading passed');
 }
}finally{await browser.close()}
