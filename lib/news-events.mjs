import '../site/front.js';
// Identities are scoped to one edition. A vendor, a model family or a generic
// word such as "Agent" does not by itself identify a shared event.
export function eventKeys(story) {
  const keys=[];
  const title=story.title||'';
  const project=title.match(/\b(?:AAAWorld|OpenPhysics\s*Bench|MediaStormBench|Recurloop|KFC-VLA|AgentDoG\s+2|GameAtlas|[A-Za-z0-9-]{3,}Bench)\b/i);
  if(project){
    const suffix=title.slice(project.index+project[0].length);
    const version=suffix.match(/^\s*v?\d+(?:\.\d+)*\b/i)?.[0]||'';
    keys.push('project:'+(project[0]+version).replace(/\s/g,'').toLowerCase());
  }
  if(/NeurIPS/i.test(title)&&/悉尼/.test(title)&&/聚会|Happy Hour/i.test(title))keys.push('event:neurips-sydney-social');
  if(/Step 5 Pro/i.test(title)&&/训练步数|预训练成本/.test(title))keys.push('report:step5-pretraining');
  for(const {url} of story.resources||[]){
    try{
      const u=new URL(url);
      if(!/^https?:$/.test(u.protocol))continue;
      if(/^(?:www\.)?(?:arxiv\.org|github\.com|huggingface\.co)$/.test(u.hostname))continue;
      // Only article-specific URLs. Ignore portals and query-based sharing endpoints.
      if(!/\/(?:blog|posts?|papers?|research|abs|articles?)\/[^/]{7,}/.test(u.pathname))continue;
      keys.push('article:'+u.hostname+u.pathname.replace(/\/$/,'')+u.search);
    }catch{continue;}
  }
  return keys;
}

export function eventGroups(pages){
  const groups=DailyFront.clusters(pages.filter(p=>p.id!=='external'),eventKeys);
  // Legacy anchors count readable entries. Article routes use the source array.
  for(const group of groups)for(const item of group.items)item.index=item.page.stories.indexOf(item.story);
  return groups;
}

// Editorial introductions for the local comparison issue. The sources remain
// individually addressable, including when only part of a report overlaps.
const intros = {
  'project:recurloop':['Recurloop 用一套参数同时处理层间循环和跨词记忆','从二群群友的架构工作说起，三个群都在讨论 Recurloop 如何复用参数。'],
  'project:mediastormbench':['MediaStormBench 的相机评测引来争议，作者回应工具选择','三群讨论怎样评测相机操作，五群记录了作者与影视飓风合作后的反馈。'],
  'project:openphysicsbench':['OpenPhysics Bench 征集前沿物理问题，邀请研究者合作','二群聊起怎样向研究者征题，AI4S 群补充了项目方的招募信息。'],
  'report:step5-pretraining':['Step 5 Pro 披露训练步数，成本估算还缺哪些条件？','五群关注公开的训练步数，四群则追问榜单里的预训练成本怎样计算。'],
  'project:agentdog2':['AgentDoG 2 开源，团队介绍长任务安全评测','从四群转来的项目到 AI Safety 群的团队说明，讨论集中在长任务中如何识别隐藏风险。'],
  'event:neurips-sydney-social':['悉尼 NeurIPS 海边聚会，三个群接力分享邀请和见闻','从会前邀请到现场见闻，三份群稿还记录了会议期间的技术讨论。'],
  'project:kfc-vla':['KFC-VLA 把具身论文的宣传套路变成了玩笑','一群看到了仿真的项目官网，四群聊起研究宣传中熟悉的措辞。'],
  'paper:2612.02428':['从生成式渲染综述到 AnyFlow，视频模型怎样参与物理模拟？','Robot 群梳理了视频模型与具身任务的关系，五群讨论了视频生成和物理模拟的分工。'],
  'paper:2612.01681':['Self-Context 尝试让 Agent 自己管理工具输出','长任务里，Agent 可以暂时收起冗长的工具输出，需要时再恢复原文。项目团队报告，三项基准的平均分从 64.1% 提高到 69.8%。']
};
export function eventCopy(week,keys){
  if(week.end!=='2026-12-06')return;
  const copy=keys.map(k=>intros[k]).find(Boolean);
  return copy&&{title:copy[0],summary:copy[1]};
}

// A reviewed digest can focus on one part of a broader source. Keep the
// original article, date links and transcript indices separately addressable.
function reviewedSections(item){
  if(!item.keys?.includes('paper:2612.01681') || item.rows.length!==2)return;
  const sections={
    'group-9':{
      title:'收起工具输出，保留找回原文的路',
      text:'想象一下，Agent 跑了十轮测试，最后要回头查第一次失败的报错。每轮日志都留在上下文里，新的线索就容易被淹没。只留一句“测试失败”，又可能把最关键的报错删掉。\nSelf-Context 在模型和工具执行框架之间加了一层。Agent 把目标、试过的办法、失败原因和结论记在一张可编辑的工作图里。长日志可以先折叠，等需要核对报错时，再把对应轮次的原文展开。',
      emphasis:['再把对应轮次的原文展开']
    },
    'group-2':{
      title:'平均分提高了 5.7 个百分点',
      text:'据项目团队报告，保持 Qwen3.8-27B 的模型参数不变，接入 Self-Context 后，BrowseComp-Plus、Terminal-Bench 2.1 和 QwenClawBench 三项基准的平均分从 64.1% 升至 69.8%。两群转发的是同一份发布说明，没有提供独立复现结果。\n这个对比还不能说明工作图和可逆折叠各自贡献了多少。如果要在自己的 Agent 上验证，可以固定模型和工具预算，比较只保留摘要与允许恢复原文两种做法，记录任务成功率、重复尝试次数和总 token 用量。',
      emphasis:['没有提供独立复现结果']
    }
  };
  if(item.rows.every(r=>sections[r.id]&&r.story.text.includes('64.1')&&r.story.text.includes('69.8')))return sections;
}

// Narrow the mixed roundup only for its topic page. The group route retains
// every report and message. Require the same announcement in both sources.
export function focusEditionTopic(week,keys,rows){
  const original={rows,copy:rows.length>1?eventCopy(week,keys):undefined};
  if(week.end!=='2026-12-06'||!keys.includes('paper:2612.01681'))return original;
  const edits=reviewedSections({keys,rows});
  const announcement=rows.find(r=>r.id==='group-9')?.story.discussion?.[0];
  const roundup=rows.find(r=>r.id==='group-2');
  if(!edits||!roundup||!announcement?.text||!/Self-Context/i.test(announcement.text))return {rows};
  const message=roundup.story.discussion.find(m=>m.text===announcement.text);
  if(!message)return {rows};
  const focused=rows.map(row=>{
    const {title,text,emphasis}=edits[row.id];
    const story={...row.story,title,text,emphasis};
    if(row===roundup){
      story.dates=['2026-12-02'];
      story.timeline=[];
      story.discussion=[message];
      story.resources=story.resources.filter(r=>/self-context|2612\.01681/i.test(r.url));
    }
    return {...row,story};
  });
  return {rows:focused,copy:{...original.copy,edits}};
}
