import test from 'node:test';
import assert from 'node:assert/strict';
import {concentrated,weeklyLeads} from '../lib/news-leads.mjs';
import '../site/front.js';

function group(id,volume,days=1){
  return {id,stories:[{title:'Topic '+id,text:'Summary',discussionMeta:{count:volume},
    timeline:Array.from({length:days},(_,i)=>({date:'2026-12-0'+(i+1)}))}]};
}
const select=(pages,manual=[])=>weeklyLeads(pages,manual,DailyFront.clusters);
test('recurrence and engagement matter, with no minimum or maximum number of leads',()=>{
  assert.equal(concentrated([]),0);
  assert.equal(select([group('a',200),group('b',3,6)]).length,0);
  assert.equal(select([group('a',40,4)]).length,1);
  assert.equal(select(Array.from({length:14},(_,i)=>group(String(i),30,5))).length,14);
});
test('the same paper in multiple groups is one lead and a curated selection keeps priority',()=>{
  const pages=['a','b','c'].map(id=>group(id,8));
  assert.equal(select(pages).length,0);
  for(const p of pages)p.stories[0].resources=[{url:'https://arxiv.org/abs/2601.12345'}];
  assert.equal(select(pages).length,1);
  assert.equal(select(pages)[0].stops.length,3);
  const chosen=[{label:"Editor's pick",stops:[{page:pages[1],index:0}]}];
  assert.deepEqual(select(pages,chosen),chosen);
});
