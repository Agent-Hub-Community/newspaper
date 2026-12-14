import test from 'node:test';
import assert from 'node:assert/strict';
import {rankStory} from '../lib/news-rank.mjs';

const chat = (n, people = 1) => Array.from({length:n}, (_, i) => ({speaker:i % people + 1}));
const row = (story, id = 'group-1') => ({id, story});
const rank = (...rows) => rankStory({rows});

test('missing signals stay zero and repeated headlines add no weight', () => {
  assert.deepEqual(rank(row({})), {score:0, heat:0, value:0, reach:0, continuity:0, unique:0});
  const title = '群友发布实测复现开源';
  assert.deepEqual(rankStory({title, rows:[row({title})]}), rank(row({})));
  assert.deepEqual(rank(row({text:'亲测'})), rank(row({text:'亲测'.repeat(100)})));
});

test('speaker IDs are scoped to groups, with logarithmic saturation and compact metadata support', () => {
  const a = row({discussion:chat(2)}), b = {...a, id:'group-2'};
  assert.ok(rank(a,b).heat > rank(a,a).heat);
  assert.ok(rank(a,b).reach > rank(a,a).reach);
  assert.equal(rank(a,a).reach, 0);
  assert.equal(rank(a,b).heat, rank(row({discussionMeta:{count:4, speakers:2}})).heat);
  const heat = n => rank(row({discussion:chat(n)})).heat;
  assert.ok(heat(10) - heat(1) > heat(19) - heat(10));
  assert.equal(rank(row({discussion:chat(1000, 50)})).heat, 100);
});

test('a documented community release beats a crowded rumor', () => {
  const project = row({text:'群友开源了工具，实测耗时缩短 40%。', discussion:chat(2),
    resources:[{kind:'repo', url:'https://example.com/repo'}]});
  const rumor = row({category:'闲聊', text:'网传某产品即将上线。', discussion:chat(300, 30)});
  assert.ok(rank(project).score > rank(rumor).score);
  assert.ok(rank(project).unique > rank(rumor).unique);
  assert.ok(rank({...project,order:0}).value > rank({...project,order:5}).value);
});

test('only distinct valid sources and in-range citations count as evidence', () => {
  const link = {url:'https://example.com/post', kind:'post'};
  const sample = (resources, refs) => rank(row({resources, points:[{refs}], discussion:chat(1)}));
  assert.deepEqual(sample([link],[1]), sample([link,link,{url:'javascript:void(0)'}],[1,1,0,2]));
  assert.ok(sample([link],[1]).value > sample([],[]).value);
});

test('weekly continuity counts distinct reporting days and scores follow the published weights', () => {
  const dates = ['2026-12-01', '2026-12-02'];
  const rows = [row({dates, timeline:[{date:dates[1]}], text:'群友开源了工具。'}), row({discussion:chat(7,3)},'group-2')];
  const {score, heat, value, reach, continuity, unique} = rank(...rows);
  assert.equal(continuity, rankStory({days:2}).continuity);
  assert.ok(continuity > 0 && continuity < rankStory({days:3}).continuity);
  assert.equal(score, (30*value + 25*heat + 20*reach + 15*continuity + 10*unique)/100);
});
