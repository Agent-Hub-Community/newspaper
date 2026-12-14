import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const context = { window: {}, URL };
vm.runInNewContext(readFileSync(new URL('../site/front.js', import.meta.url), 'utf8'), context);
const { clusters, render } = context.window.DailyFront;
const story = (...urls) => ({text:'正文',resources:urls.map(url=>({ url }))});
const page = (id,...stories) => ({id,stories});
const repo = 'https://github.com/org/project';
const paper = 'https://arxiv.org/abs/2612.13082v1';

test('match across paper mirrors without merging unrelated repositories via a third story', () => {
  const groups = clusters([page('a',{text:''},story(paper)), page('b',story('https://huggingface.co/papers/2612.13082',repo)), page('c',story(repo))]);
  assert.equal(groups.length,2);
  assert.equal(groups[0].items.length,2);
  assert.equal(groups[0].items[0].index,0);
});
test('preserve separate items within a group and ignore generic homepages', () => {
  assert.equal(clusters([page('a',story(repo),story(repo)),page('b',story('https://github.com/')),page('c',story('https://github.com/'))]).length,4);
});
test('no empty feed for small editions', () => {
  assert.equal(render([], '', null, null), '');
  assert.equal(render([page('a',story(repo))], '', null, null), '');
});
test('an uncurated edition keeps every article and switches stories without news', () => {
  const p = page('group-1', {text:''}, ...Array.from({length:7},(_,i)=>({...story(), title:'topic '+i})));
  p.label = '一群';
  const html = render([p], '', (id,anchor)=>id+anchor, String);
  assert.equal((html.match(/data-pick=/g)||[]).length,3);
  assert.equal((html.match(/data-lead=/g)||[]).length,3);
  assert.match(html,/group-1#topic-7/);
  assert.doesNotMatch(html,/data-scroll=".front-news"|data-feed="multi"/);
});
