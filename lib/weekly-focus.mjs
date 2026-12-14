// A dated editorial selection pins story titles, not positions in a mutable issue.
// Each stop must have a corresponding date in the source's timeline or date list.
const editions = {
  '2026-11-30_2026-12-06': [
    {
      label: '游戏评测',
      title: '游戏跑得起来，玩家就会觉得好玩吗？',
      deck: 'AAAWorld 让玩家试玩了 979 个生成的 3D 游戏。自动检查平均得分 84.84%，玩家给出的参考体验达成度只有 39.86%。两个指标给游戏排出的名次有多接近？秩相关系数只有 0.174。',
      stops: [
        ['12-01', 'group-9', 'AAAWorld', '让真人上场', '志愿者试玩了 321 小时。11,794 条评分都能回看录像和操作记录。'],
        ['12-04', 'group-10', 'GameAtlas', '拆开制作工序', 'GameAtlas 作者把问题拆成美术任务，逐项检查减面后能否保形、骨骼动画能否做对。'],
        ['12-05', 'group-10', 'GameAtlas', '两种验收方式相遇', 'AAAWorld 作者接着分享试玩结果。工序能逐项验收，成品的操作手感还得请人来试。'],
      ],
    },
    {
      label: '机器人学习',
      title: '机器人学会插钥匙后，换把锁还能用吗？',
      deck: 'Harness² 作者展示了两个真机任务，插充电器和插钥匙各成功 9 次，分别试了 10 次。接下来两晚，Robot 群追问这些经验存在哪里，又能带到哪些新场景。',
      stops: [
        ['12-01', 'group-7', 'Harness²', '经验存在哪里', '外层 Agent 拆任务、生成数据、复盘失败，再把操作经验训练进 VLA 和关键点定位器。'],
        ['12-02', 'group-7', 'Harness²', '换场景怎么办', '群友担心企业现场的细节过于零碎，单个策略能覆盖多少变化？'],
        ['12-03', 'group-7', 'Harness²', '作者回应', '作者谈到如何构造训练场景，并把教师模型的经验蒸馏给 VLA。跨场景效果仍需实测。'],
      ],
    },
    {
      label: '模型实测',
      title: 'MiniMax M4 发布后，群友先试了什么？',
      deck: '三群从技术报告里的 27 项评测聊到自己的 3D 生成任务。对一个写代码的人来说，模型能做出怎样的作品、套餐能撑多久，得分开看。',
      stops: [
        ['12-03', 'group-3', 'MiniMax M4', '先看对手', '技术报告进群，读者注意到有的项目缺少 Astra 的对比结果。'],
        ['12-04', 'group-3', 'MiniMax M4', '再看实作', '有人碰到旧套餐限速，也有人发现生成的 3D 自行车前叉悬空。这些是个人样例。'],
        ['12-06', 'external', 'MiniMax M4', '团队复盘', 'MiniMax 在伙伴日披露强化学习算力投入计划，并预告开源自研 harness。'],
      ],
    },
  ],
};

export function weeklyFocus(issue,{editorialOnly=false}={}) {
  const curated = editions[issue.id];
  if (curated) return curated.map(item => ({
    ...item,
    stops: item.stops.map(([day, group, phrase, title, text]) => {
      const page = issue.pages.find(p => p.id === group);
      const index = page?.stories.findIndex(s => s.title.includes(phrase) &&
        [...(s.dates || []), ...(s.timeline || []).map(t => t.date)].some(date => date.endsWith(day)));
      if (!(index >= 0)) throw new Error(`Weekly focus source unavailable: ${issue.id}/${group}/${phrase}/${day}`);
      return { page, index, date: issue.start.slice(0, 4) + '-' + day, title, text };
    }),
  }));
  if(editorialOnly)return [];
  // Editions without a custom selection feature a cross-day story from each of
  // up to three sections. No new narrative is inferred from an isolated message.
  return issue.pages.flatMap(page => {
    const entries = page.stories.map((story,index)=>({story,index}))
      .filter(({story}) => story.timeline?.length >= 2)
      .sort((a,b)=>b.story.timeline.length-a.story.timeline.length);
    if (!entries.length) return [];
    const {story,index} = entries[0];
    const timeline = story.timeline;
    const selected = timeline.length > 3 ? [timeline[0], timeline[Math.floor(timeline.length/2)], timeline.at(-1)] : timeline;
    return [{ label: page.label, title: story.title,
      stops: selected.map(({date,text}) => ({page,index,date,text})) }];
  }).slice(0,3);
}
