import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const base=process.env.NEWS_URL||'http://127.0.0.1:8175/';
try {
  for(const width of [1440,390,960,320]){
    const p=await browser.newPage({viewport:{width,height:840},colorScheme:width===390?'light':'dark'});
    p.setDefaultTimeout(3500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const check=async name=>{
      await p.evaluate(()=>document.fonts.ready);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' overflow '+width);
    };
    await p.goto(base+'archive/');
    for(const week of [false,true]){
      await p.waitForLoadState('domcontentloaded');
      const search=p.locator('.history-heading input');
      await search.fill('Self-Context');
      await check('matches');
      await p.locator('.history-matches a').first().click();
      await p.click(week?'.nw-crumb a':'.news-back');
      await search.waitFor();
      assert.equal(await search.inputValue(),'Self-Context');
      await search.fill('not-a-real-title-222888');
      await p.locator('.history-empty').waitFor();
      await p.click('.history-status button');
      await p.locator('.history-months button').nth(1).click();
      assert.ok(await p.locator('.news-archive>a:visible').count());
      await p.click('.history-status button');
      if(!week)await p.click('.history-heading a[href="/weeks/archive/"]');
    }
    await p.click('.news-header a[href="/library/"]');
    await check('library');
    assert.equal(await p.locator('.news-header').getByRole('link',{name:'日报',exact:true}).getAttribute('href'),'/');
    const filter=async value=>{
      if(width<=900)await p.click('.library-facets>summary');
      await p.click('[data-row="type"] button[data-value="'+value+'"]');
    };
    await p.fill('#library-search','PEAR');
    await p.waitForSelector('.entry:visible');
    await p.click('#library-search-clear');
    await p.click('.export-toggle');
    await p.waitForSelector('#library-export-menu:visible');
    await p.click('.export-toggle');
    await filter('paper');
    await p.locator('.entry:visible .entry-save').first().click();
    await p.click('#library-saved-toggle');
    assert.equal(await p.locator('.entry:visible').count(),1);
    await p.click('.entry:visible .entry-detail-btn');
    await p.waitForSelector('#library-detail:visible');
    await check('detail');
    if(await p.locator('.related-group button').count()){
      await p.locator('.related-group button').first().click();
      await p.click('[data-drawer-back]');
    }
    await p.keyboard.press('Escape');
    await p.click('#library-saved-toggle');
    for(const mode of ['list','atlas','cards']){
      await p.click('[data-view-mode="'+mode+'"]');
      await check(mode);
    }
    await p.click('#library-submit-open');
    await p.waitForSelector('#library-submit:visible');
    await check('submit');
    await p.keyboard.press('Escape');
    if(width===1440){
      for(const kind of ['daily','weekly']){
        const prior=p.url();
        await p.locator('.entry:visible .entry-discussion[href*="/'+kind+'/"]').first().click();
        // Deferred reader scripts set the return link from navigation history.
        await p.waitForLoadState('domcontentloaded');
        const back=p.locator(kind==='daily'?'.news-back':'.nw-crumb a');
        assert.match(await back.textContent(),/资料库/);
        await back.click();
        await p.waitForSelector('#library-search');
        assert.equal(p.url(),prior);
      }
    }
    await filter('opportunity');
    await p.waitForSelector('#opportunities:visible');
    await check('opportunities');
    assert.deepEqual(errors,[]);
    console.log(width,'archive and library passed');
    await p.close();
  }
} finally { await browser.close(); }
