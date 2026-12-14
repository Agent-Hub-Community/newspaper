import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try{
  for(const [width,stories,news] of [[1442,2,3],[1280,2,3],[960,2,2],[390,1,1],[320,1,1]]){
    const p=await browser.newPage({viewport:{width,height:930},colorScheme:width===960?'light':'dark'});
    p.setDefaultTimeout(5000);
    await p.goto(process.env.NEWS_URL||'http://127.0.0.1:8175/');
    await p.evaluate(()=>document.fonts.ready);
    const results=await p.evaluate(()=>{
      const $=s=>document.querySelector(s);
      const box=el=>el.getBoundingClientRect();
      const results=[];
      for(const feed of ['all','multi','groups']){
        $('[data-feed="'+feed+'"]').click();
        const community=$('#community'),external=$('#news');
        const grid=feed==='groups'?$('.group-list'):$('.story-list');
        const items=[...grid.children].filter(e=>e.offsetHeight);
        const links=[...$('#news ol').children].filter(e=>e.offsetHeight);
        const columns=nodes=>nodes.filter(e=>box(e).top===box(nodes[0]).top).length;
        results.push({feed,cols:[columns(items),columns(links)],count:links.length,lastRow:columns([...links].reverse()),
          gaps:[box(external).top-box(items.at(-1)).bottom],
          full:[community,external].every(e=>e.clientWidth===$('.news-home').clientWidth),
          overflow:document.documentElement.scrollWidth>innerWidth});
      }
      return results;
    });
    for(const r of results){
      assert.deepEqual(r.cols,[stories,news]);
      assert.equal(r.lastRow,Math.min(news,2));
      assert.equal(r.count,28);
      assert.ok(r.full && !r.overflow && r.gaps.every(g=>g>0 && g<=48),JSON.stringify(r));
    }
    await p.click('[data-feed=all]');
    assert.equal(await p.locator('[data-news],.show-news,#trends').count(),0);
    const art=await p.locator('.story-item svg.story-art').evaluateAll(nodes=>nodes.map(el=>{
      const box=el.getBoundingClientRect();
      if(!box.width || !box.height || [...el.parentElement.children].some(sibling=>{
        const b=sibling.getBoundingClientRect();
        return sibling!==el && b.right>box.left && b.bottom>box.top && b.top<box.bottom;
      })) throw Error('Missing or overlapping illustration');
      return el.dataset.illustration;
    }));
    const promoted=await p.locator('.lead-visual svg.story-art').evaluateAll(nodes=>nodes.map(n=>n.dataset.illustration));
    art.push(...promoted);
    assert.equal(art.length,11);
    assert.equal(new Set(art).size,11);
    const newsLinks=await p.locator('#news li a').evaluateAll(nodes=>nodes.map(n=>n.href));
    await p.click('.issue-switch a[href="#news"]');
    await p.waitForFunction(()=>Math.abs(document.querySelector('#news').getBoundingClientRect().top-document.querySelector('.issue-nav').offsetHeight-20)<2);
    if(process.env.CAPTURE){
      await p.screenshot({path:'scratch/grid-'+width+'.png'});
      await p.locator('#community').evaluate(e=>e.scrollIntoView());
      await p.screenshot({path:'scratch/topics-'+width+'.png'});
      await p.locator('#news li').last().evaluate(e=>e.scrollIntoView());
      await p.screenshot({path:'scratch/end-'+width+'.png'});
    }
    await p.click('#news li:nth-child(6) a');
    await p.waitForURL(newsLinks[5]);
    assert.equal(await p.locator('.article-context a').evaluate(n=>n.href),newsLinks[8]);
    await p.goto(newsLinks[0]);
    assert.equal(await p.locator('.article-context').count(),1);
    console.log(width,'3 feed modes, illustrations and article context passed');
    await p.close();
  }
}finally{await browser.close()}
