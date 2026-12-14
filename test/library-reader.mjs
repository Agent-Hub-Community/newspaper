import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { digests } from '../lib/digest.mjs';
import { readLibrary, normalizeLibrary } from '../lib/library.mjs';
import { renderLibraryPage } from '../lib/library-render.mjs';
import * as newsShell from '../lib/news.mjs';

const data = normalizeLibrary(await readLibrary(new URL('../data/', import.meta.url).pathname), digests);
const html = renderLibraryPage(data, { newsShell });
const base = 'http://localhost:8939/library/';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
try {
  for (const width of [1440, 390, 320]) {
    const page = await browser.newPage({viewport:{width,height:840}, colorScheme:width===390?'light':'dark'});
    const errors=[];
    page.on('pageerror', error=>errors.push(error.message));
    page.setDefaultTimeout(3000);
    await page.route('**/*', async route => {
      const path = new URL(route.request().url()).pathname;
      if (path==='/library/') return route.fulfill({contentType:'text/html;charset=utf-8',body:html});
      if (/^\/[a-z0-9-]+\.(js|css)$/.test(path)) {
        const body=await readFile(new URL('../site'+path, import.meta.url));
        return route.fulfill({body, contentType:path.endsWith('.js')?'text/javascript':'text/css'});
      }
      await route.abort();
    });
    await page.goto(base);
    const search = page.locator('#library-search');
    const title = page.locator('.entry:visible .entry-title a').first();
    const drawer = page.locator('#library-detail');
    const entries = page.locator('.entry:visible');
    const close = async () => {
      await page.keyboard.press('Escape');
      await page.waitForURL(url => !url.searchParams.has('item'));
    };
    await search.fill('type:paper has:code');
    await search.press('Enter');
    const expected=data.items.filter(item=>item.type==='paper' && item.links.some(link=>link.kind==='code'));
    assert.equal(await entries.count(),expected.length);
    await page.click('#library-search-clear');
    await page.locator('.entry:visible .entry-save').first().click();
    await page.click('#library-saved-toggle');
    assert.equal(await entries.count(),1);
    const id=await title.getAttribute('data-detail-id');
    const before=page.url();
    await title.click();
    await drawer.waitFor();
    const active=page.url();
    assert.equal(new URL(active).searchParams.get('item'),id);
    await page.reload();
    await drawer.waitFor();
    await close();
    assert.equal(page.url(),before);
    assert.equal(await entries.count(),1);
    await page.goForward();
    await drawer.waitFor();
    await page.goBack();
    await drawer.waitFor({state:'hidden'});
    await page.click('.export-toggle');
    const download=page.waitForEvent('download');
    await page.click('[data-export="download-json"]');
    const exported=JSON.parse(await readFile(await (await download).path(),'utf8'));
    assert.equal(exported.length,1);
    assert.equal(exported[0].id,id);
    await page.goto(exported[0].url);
    await drawer.waitFor();
    await close();
    assert.equal(page.url(),base);
    const pair=data.items.find(item=>data.items.some(peer=>peer.id!==item.id && peer.title===item.title));
    if (pair) {
      await page.goto(base+'?item='+encodeURIComponent(pair.id));
      await drawer.waitFor();
      await page.locator('.source-tabs button').first().click();
      assert.notEqual(new URL(page.url()).searchParams.get('item'),pair.id);
      await page.click('[data-drawer-back]');
      assert.equal(new URL(page.url()).searchParams.get('item'),pair.id);
      await close();
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(width,'library reader passed');
  }
} finally { await browser.close(); }
