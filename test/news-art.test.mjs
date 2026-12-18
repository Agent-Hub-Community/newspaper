import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { ILLUSTRATIONS, illustrationKind, storyArt } from '../lib/news-art.mjs';
import { SCENE_KEYS, eventArt } from '../lib/news-scenes.mjs';

test('illustrations track the subject of each community story before its broader summary',()=>{
  const titles=['评测游戏 Agent','计划如何交接','用户历史与点屏幕','写代码的问题','五类世界模型','电网调度与数学研究','论文质量','自我调优的成本','服务器负载','机械臂','团队招募','基准','学术会议','隐私','模型训练','工具','数学','无特定主题'];
  assert.deepEqual(titles.map(title=>illustrationKind({title})),[...ILLUSTRATIONS]);
  assert.equal(illustrationKind({title:'交接',summary:'游戏'}),'handoff');
  assert.equal(illustrationKind({category:'社区机会'}),'team');
  assert.equal(illustrationKind({rows:[{story:{title:'CUDA'}}]}),'server');
  assert.equal(illustrationKind({title:'游戏',illustration:'world'}),'world');
});

test('scenes are self-contained and accessible as decorative art for both themes',()=>{
  for(const illustration of ILLUSTRATIONS){
    const item={title:'示例',illustration,rows:[{}]};
    const markup=storyArt(item);
    const {document}=parseHTML(markup);
    const svg=document.querySelector('svg.story-art');
    assert.equal(svg.getAttribute('viewBox'),'0 0 180 140');
    assert.equal(svg.getAttribute('aria-hidden'),'true');
    assert.equal(svg.getAttribute('data-illustration'),illustration);
    assert.ok(svg.querySelectorAll('path').length);
    assert.match(markup,/var\(--accent/);
    assert.doesNotMatch(markup,/NaN|undefined|<image|<script|<style|\sid=|href=|url\(/);
    assert.equal(markup,storyArt(item));
  }
  assert.notEqual(storyArt({title:'游戏 A'}),storyArt({title:'游戏 B'}));
});

test('unrecognized art hints fall back to local drawings without serializing story data',()=>{
  const injected='</svg><script>alert(1)</script>';
  const markup=storyArt({title:injected,illustration:injected,rows:[{story:{text:injected}}]});
  assert.match(markup,/data-illustration="discussion"/);
  assert.doesNotMatch(markup,/script|alert/);
});

test('specific events take precedence over generic topics and honor literal measurements',()=>{
  const draw=title=>storyArt({title});
  const headlines=['RUA 框架落地','OpenPhysics Bench 招募合作者','60 毫秒的推理延迟','预训练数据配比和规模实验','OpenPhysics Bench 征集难题','AAAWorld 排名相关系数只有 0.174'];
  const scenes=headlines.map(title=>draw(title).match(/data-illustration="([^"]+)"/)[1]);
  assert.equal(new Set(scenes).size,6);
  assert.match(draw('135 毫秒的推理延迟'),/>135 ms</);
  assert.match(draw('AAAWorld 排名相关系数只有 0.352'),/>ρ = 0.352</);
  assert.doesNotMatch(draw('AAAWorld 开放游戏试玩'),/0\.174|979/);
  assert.doesNotMatch(draw('6000 毫秒的推理延迟'),/60 ms/);
  assert.match(draw('Qwen-SVG 让代码有了画面和声音'),/&lt;svg&gt;/);
  assert.doesNotMatch(draw('40 毫秒的推理延迟 <script>'),/<script>/);
  assert.match(storyArt({title:headlines[2],illustration:'game'}),/data-illustration="game"/);
});

test('expanded event scenes honor explicit scene keys, literal numbers, and strict SVG safety',()=>{
  const draw=title=>storyArt({title});
  assert.equal(new Set(SCENE_KEYS).size,SCENE_KEYS.length);
  const dec14Leads=[
    '“解决 JEPA”七群刷屏十小时，热捧反转后看糊图复现',
    'DeepSeek V4.1 Flash 突袭，六群实测口碑分化',
    'GPT-6.3 Astra 被吐槽降智，四群晒多模型分工',
    'AGY Ultra 额度乌龙与 Colab 排队抢卡吐槽',
  ];
  const leadKinds=dec14Leads.map(title=>draw(title).match(/data-illustration="([^"]+)"/)[1]);
  assert.deepEqual(leadKinds,['jepa-reverse','deepseek-flash','model-handoff-drop','quota-queue']);
  assert.match(draw('具身推理冲向 150ms 闭环'),/>150 ms</);
  assert.doesNotMatch(draw('具身推理冲向 2000ms 闭环'),/>200 ms</);
  assert.match(draw('工具曝写盘Bug，写满128GB'),/>128 GB</);
  assert.match(draw('写盘 Bug 排查'),/>FULL</);
  assert.match(draw('发视频模型，单次直出30秒'),/>30s</);
  assert.match(draw('快手可灵发Kling 4.5预览版，单次直出45秒'),/>45s</);
  assert.doesNotMatch(draw('快手可灵发Kling预览版'),/>45s</);
  assert.match(draw('Perplexity营收增4.5倍，估值达350亿美元'),/>4\.5×</);
  assert.match(draw('营收增3.2倍'),/>3\.2×</);
  assert.match(draw('实测分级路由，单会话省38%'),/>-38%</);
  assert.match(draw('AI 速成 JEPA 论文遭拒，脚本揪出 88 个公式点'),/>88 pts</);
  assert.match(draw('humanize-ml-paper 开源：检出降至 29%'),/>29%</);
  assert.match(draw('连续潜空间对决离散 Token：去噪锚点与无损记忆之争'),/data-illustration="latent-vs-token"/);
  assert.match(draw('Skydive 实测刷屏七群：接管微信被踢、当晚跑通真机'),/data-illustration="skydive-stream"/);
  assert.match(draw('深夜连环实测破文字马赛克，6.3 还原而 Opus 想作弊'),/data-illustration="mosaic-decode"/);
  assert.match(draw('SENS 千题九轮自进化涨至 68%'),/>68%</);
  assert.match(draw('WB-RSI 开源，宇树 G1 冻结权重跑出 85%'),/>85%</);
  assert.doesNotMatch(draw('普通测试成功率 85%'),/data-illustration="humanoid-wb"/);
  assert.match(draw('PixVerse V7开放45秒直出，登顶AA文生视频榜'),/>45s</);
  assert.match(draw('海光发深算四号DCU-4G，曙光推单柜192卡超节点'),/>192卡</);
  assert.match(draw('ICML 2027 收 35 美元投稿费'),/>\$35</);
  assert.doesNotMatch(draw('ICML 投稿收费'),/>\$20</);
  assert.match(draw('英伟达开源Nemotron决策模型，8B参数75毫秒'),/>75ms</);
  assert.match(draw('LangChain发raven-1，轨评成本仅1/300'),/>1\/300</);
  assert.match(draw('腾讯混元发Hy Image 3.5，2K图0.5元'),/>¥0\.5</);
  assert.match(storyArt({title:'任意标题',illustration:'jepa-reverse'}),/data-illustration="jepa-reverse"/);
  // Explicit parameterized scene key without matching number falls back cleanly without undefined.
  const noParam=storyArt({title:'普通文章标题',illustration:'draft-price'});
  assert.doesNotMatch(noParam,/NaN|undefined/);
  // Validate every parameterless explicit scene renders clean, safe SVG.
  for(const key of SCENE_KEYS){
    const svg=eventArt({title:'测试',illustration:key});
    if(!svg)continue;
    assert.match(svg,new RegExp(`data-illustration="${key}"`));
    assert.match(svg,/var\(--accent/);
    assert.doesNotMatch(svg,/NaN|undefined|<image|<script|<style|\sid=|href=|url\(/);
  }
});
