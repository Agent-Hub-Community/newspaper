import test from 'node:test';
import assert from 'node:assert/strict';
import {attachObservations} from '../lib/news-observations.mjs';

const issue=(...trends)=>({date:'2026-12-10',pages:[{id:'external',trends}]});
const external=[
  {title:'Studio 开发 Atlas Bridge',url:'/bridge/'},
  {title:'Enterprise 开放 SampleBench',url:'/sample/'},
  {title:'Studio 组件升级',url:'/upgrade/'},
];
const observation={title:'评测工具',text:'Enterprise 的 SampleBench 与 Studio 的 Atlas Bridge 均更新。'};

test('editorial order controls the host and links without repeating the observation',()=>{
  const data=issue({...observation,related:[1,2,2,1]});
  assert.deepEqual([...attachObservations(data,[],external)],[
    ['/bridge/',[{...observation,relatedUrls:['/sample/']}]],
  ]);
  assert.deepEqual(data.pages[0].trends[0].related,[1,2,2,1]);
});

test('an explicitly selected feature may host several observations',()=>{
  const topics=[{url:'/feature/',observations:[1,2]}];
  const data=issue({...observation,related:[1,2]}, {title:'测试',text:'另一条',related:[3]});
  assert.deepEqual([...attachObservations(data,topics,external)],[
    ['/feature/',[
      {...observation,relatedUrls:['/bridge/','/sample/']},
      {title:'测试',text:'另一条',relatedUrls:['/upgrade/']},
    ]],
  ]);
});

test('legacy observations need corroborating terms, not just a brand or generic wording',()=>{
  const data=issue(observation,{title:'行业动态',text:'Studio 与 AI Agent'}, {title:'无关',text:'Atlas 近况'});
  assert.deepEqual([...attachObservations(data,[],external)],[
    ['/sample/',[{...observation,relatedUrls:['/bridge/']}]],
  ]);
  assert.equal(attachObservations({pages:[]},[],[]).size,0);
  assert.equal(attachObservations(issue({...observation,related:[]}),[],external).size,0);
});

test('archived links follow the reviewed titles after articles are re-ordered',()=>{
  const data={...issue({title:'从 API 思考链到手机屏幕',text:'观察正文'}),date:'2026-11-21'};
  const articles=[{title:'Signal 默认限制截图',url:'/phone/'},{title:'OpenAI 公布反蒸馏防护',url:'/api/'}];
  assert.deepEqual(attachObservations(data,[],articles).get('/api/')[0].relatedUrls,['/phone/']);
});

test('invalid editorial references fail instead of silently targeting another story',()=>{
  for(const id of [0,-1,4,1.2,'2']){
    assert.throws(()=>attachObservations(issue({...observation,related:[id]}),[],external),/Invalid related article/);
  }
  assert.throws(()=>attachObservations(issue(observation),[{observations:[1,1]}],external),/duplicate topic observation/);
});
