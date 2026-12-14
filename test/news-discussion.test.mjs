import {test} from 'node:test';
import assert from 'node:assert/strict';
import {discussionGuide,discussionLink} from '../lib/news-discussion.mjs';

test('only unique full quotes and in-range editorial references get links',()=>{
  const discussion=['唯一一段足够长的发言','另一段重复出现的发言','另一段重复出现的发言'].map(text=>({text,time:'14:00',speaker:1}));
  const story={text:'“唯一一段足够长的发言。”\n“另一段重复出现的发言”\n“未收录的发言内容”',discussion,points:[{text:'要点',refs:[0,2,2,4]}]};
  const guide=discussionGuide(story);
  assert.deepEqual(guide.paragraphs,[[1],[],[]]);
  assert.deepEqual(guide.points[0].refs,[2]);
});
test('chapter navigation respects day boundaries and keeps message data inert',()=>{
  const discussion=Array.from({length:24},(_,i)=>({time:i<2?'10.07 12:00':'10.08 12:00',text:'</script>',speaker:2}));
  const story={discussion,text:'测试'};
  const guide=discussionGuide(story);
  assert.deepEqual(guide.chapters.map(([n])=>n),[1,3,23]);
  assert.equal(discussionLink(story,'五群',0,guide,String).match(/<\/script>/g).length,1);
  assert.equal(discussionLink({},'一群',1,discussionGuide({}),String),'');
});
