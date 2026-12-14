// A few archived reports describe a finding without naming it as the
// headline does. Match reviewed title fragments, never old array offsets:
// the same date may later be rebuilt with re-ordered or additional stories.
const archivedSources = {
  '2026-09-25': [
    ['持续任务怎样验证', '微软改版 Copilot', 'Matt Pocock 评述'],
    ['单价之外', 'Anthropic 详述 Opus'],
  ],
  '2026-10-28': [['AI agent 深入高专业', 'Anthropic 披露新药', 'Axiom Math 开源']],
  '2026-11-01': [['欧盟AI法案', 'SpaceXSI将于11月7日']],
  '2026-11-17': [['OpenAI 的 agent 安全', '加州总检察长起诉', 'OpenAI 引入四家']],
  '2026-11-21': [['从 API 思考链', 'OpenAI 公布反蒸馏', 'Signal 默认限制']],
  '2026-12-02': [['前沿 AI 研究开始', 'NSA 急催加速']],
};

// Only older, unannotated editions need inference. Require multiple literal
// terms from a headline, including one distinctive to that article. Do not
// infer a relationship from a company, product name or generic "AI" alone.
const generic = new Set(['ai','agent','agents','gpu','api','llm','model','the','for','and','token','tokens']);
function terms(value) {
  const result=new Set();
  for(const [term] of value.normalize('NFKC').toLowerCase().matchAll(/[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*|\p{Script=Han}+/gu)){
    if(/^[a-z]/.test(term)){
      if(term.length>=3 && !generic.has(term))result.add(term);
    }else{
      for(let i=0;i+4<=term.length;i++)result.add(term.slice(i,i+4));
    }
  }
  return result;
}

function historicalMatches(date,external){
  const frequency=new Map();
  const titles=external.map(item=>{
    const words=terms(item.title);
    for(const word of words)frequency.set(word,(frequency.get(word)||0)+1);
    return words;
  });
  return trend=>{
    const archived=archivedSources[date]?.find(([start])=>trend.title.startsWith(start));
    if(archived){
      return archived.slice(1).flatMap(start=>{
        const hits=external.flatMap((item,i)=>item.title.startsWith(start)?[i+1]:[]);
        return hits.length===1?hits:[];
      });
    }
    const words=[...terms(trend.text)];
    return titles.flatMap((title,i)=>{
      const common=words.filter(word=>title.has(word));
      if(common.length<2 || !common.some(word=>frequency.get(word)===1))return [];
      return [{index:i+1,position:words.indexOf(common[0])}];
    }).sort((a,b)=>a.position-b.position).map(m=>m.index);
  };
}

// Indices use the edition's 1-based editorial order, never the current filter.
// Each observation appears once, with links to the other supporting reports.
export function attachObservations(issue,topics,external){
  const trends=issue.pages.find(p=>p.id==='external')?.trends||[];
  const result=new Map();
  if(!trends.length)return result;
  const topicByIndex=new Map();
  for(const topic of topics){
    for(const index of topic.observations||[]){
      if(!Number.isInteger(index)||index<1||index>trends.length||topicByIndex.has(index))
        throw new Error('Invalid or duplicate topic observation in '+issue.date);
      topicByIndex.set(index,topic.url);
    }
  }
  let infer;
  trends.forEach((trend,i)=>{
    if(trend.related===undefined)infer??=historicalMatches(issue.date,external);
    const ids=trend.related===undefined?infer(trend):trend.related;
    if(!Array.isArray(ids)||ids.some(id=>!Number.isInteger(id)||id<1||id>external.length))
      throw new Error('Invalid related article for observation '+(i+1)+' in '+issue.date);
    const urls=[...new Set(ids.map(id=>external[id-1].url))];
    const target=topicByIndex.get(i+1)||urls[0];
    if(!target)return;
    if(!result.has(target))result.set(target,[]);
    result.get(target).push({
      title:trend.title,text:trend.text,relatedUrls:urls.filter(url=>url!==target)
    });
  });
  return result;
}
