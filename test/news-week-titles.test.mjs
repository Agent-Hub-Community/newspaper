import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editWeekTitles} from '../lib/news-week-titles.mjs';
import {weeklyFocus} from '../lib/weekly-focus.mjs';

test('weekly preview keeps source articles and dated focus links intact',async()=>{
  const issue=JSON.parse(await readFile(new URL('../data/weekly-editions/2026-11-30_2026-12-06.json',import.meta.url)));
  const original=structuredClone(issue);
  const edited=editWeekTitles(issue);
  const links=w=>weeklyFocus(w).map(f=>f.stops.map(t=>[t.page.id,t.index,t.date]));
  assert.deepEqual(links(edited),links(original));
  assert.deepEqual(issue,original);
  assert.deepEqual(editWeekTitles(edited),edited);
  const stories=w=>w.pages.flatMap(p=>p.stories);
  const source=stories(issue);
  assert.equal(stories(edited).length,source.length);
  for(const [i,s] of stories(edited).entries()){
    assert.ok(s.title.trim());
    assert.deepEqual({...s,title:source[i].title},source[i]);
  }
  issue.pages[0].stories[0].title='后续审稿已经修改';
  assert.equal(editWeekTitles(issue).pages[0].stories[0].title,'后续审稿已经修改');
});
