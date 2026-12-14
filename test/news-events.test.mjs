import test from 'node:test';
import assert from 'node:assert/strict';
import {eventGroups} from '../lib/news-events.mjs';

const page=(id,title,...urls)=>({id,stories:[{title,text:'sample',resources:urls.map(url=>({url}))}]});
test('different versions, broad model families and external news stay separate',()=>{
  const groups=eventGroups([page('a','Harness² GUI'),page('b','Harness² 机器人'),
    page('c','MotionBench v1'),page('d','MotionBench v2'),page('external','MotionBench v1')]);
  assert.equal(groups.length,4);
  assert.equal(groups.flatMap(g=>g.items).length,4);
});
test('merge only on common evidence and retain original indices',()=>{
  const a='https://arxiv.org/abs/2612.12345', b='https://github.com/org/tool';
  const first=page('1','甲',a);
  first.stories.unshift({title:'',text:''});
  const groups=eventGroups([first,page('2','乙',a,b),page('3','丙',b)]);
  assert.deepEqual(groups.map(g=>g.items.length),[2,1]);
  assert.equal(groups[0].items[0].index,1);
  assert.equal(eventGroups([page('1','OpenPhysics Bench 招募'),page('2','OpenPhysicsBench 征题')]).length,1);
});
