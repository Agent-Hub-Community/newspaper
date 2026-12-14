import {eventArt} from './news-scenes.mjs';
// Small editorial drawings. Only the scene key and numeric layout parameters
// come from stories. Do not put publisher text into inline SVG markup.
const motifs = {
  game: /GameAtlas|AAAWorld|游戏|试玩|打击感|gamebench|gamed[eé]v/i,
  handoff: /共享文档|交接|协作|协同|编排|多\s*(?:agent|智能体)|multi[- ]?agent|工作流/i,
  mobile: /手机|点屏幕|个人助手|用户历史|用户画像|移动端|android|ios\b|computer use/i,
  code: /网页开发|SWE\b|代码|编程|写码|码农|coding|swe[- ]?bench|开发环境|调试/i,
  world: /视频模型|世界模型|空间智能|三维|视频生成|worldaa|world model|3d\b|视觉序列/i,
  grid: /电网|电力|潮流计算|输电|能源|数学研究|组合优化/i,
  paper: /论文|期刊|引用|审稿|投稿|文献|arxiv|peer review/i,
  cost: /配额|成本|定价|预算|计费|价格|额度|订阅|费率|账单|调优|性价比|降价/i,
  server: /服务器|算力|显卡|机房|集群|云主机|运维|负载|显存|gpu\b|cuda\b/i,
  robot: /机器人|机械臂|具身(?!院)|robotics/i,
  team: /秋招|招聘|招募|招生|内推|求职|实习|社区机会|组队|找[人队]/i,
  benchmark: /评测|基准|评分|bench|测试集|考题|验收/i,
  event: /会议|聚会|neurips|icml|iclr|见闻|峰会/i,
  privacy: /安全|权限|密码|隐私|隔离|加密|safety/i,
  model: /模型|训练|蒸馏|参数|强化学习|预训练|注意力|调参|Recurloop|VLM|GPT|Gemini|Qwen|Claude|Astra|Neon/i,
  tools: /工具|组件|开源|接入|调试|框架|插件|skill|MCP|harness/i,
  science: /研究|数学|实验|猜想|物理|科研|证明/i,
};
export const ILLUSTRATIONS = Object.freeze([...Object.keys(motifs), 'discussion']);

export function illustrationKind(item) {
  if (ILLUSTRATIONS.includes(item.illustration)) return item.illustration;
  for (const field of [item.title, item.category, item.summary, item.rows?.map(r=>r.story?.title).join(' ')]) {
    if (!field) continue;
    const match = Object.keys(motifs).find(k=>motifs[k].test(field));
    if (match) return match;
  }
  return 'discussion';
}

const canvas = 'var(--paper,#000)';
const shade = 'var(--wash,#12151a)';
const blue = 'var(--accent,#8fbbe0)';
const warm = '#de8a52';
const repeat = (n,draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
const line = (d,width=2,opacity=1) => `<path d="${d}" stroke-width="${width}" opacity="${opacity}"/>`;
const shape = (d,fill=shade) => `<path d="${d}" fill="${fill}"/>`;
const dot = (x,y,r=3,fill=blue) => `<circle cx="${x}" cy="${y}" r="${r}" stroke="none" fill="${fill}"/>`;
const ring = (x,y,r,fill='none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const box = (x,y,w,h,r=4,fill=shade) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const group = (transform,content) => `<g transform="${transform}">${content}</g>`;
const guide = d => `<path d="${d}" stroke-width="1.5" stroke-dasharray="3 5" opacity=".55"/>`;
const star = (x,y) => group(`translate(${x} ${y})`,line('M-5 0H5 M0 -5V5',2.5));
const person = (x,y,scale=1) => group(`translate(${x} ${y}) scale(${scale})`,
  shape('M-20 17C-20 -5 20 -5 20 17Z')+ring(0,-10,10,canvas));

// Keep recurring subjects recognizable while varying the drawing for each
// article. Only decorative features vary, never measurements or point counts.
function composition(item) {
  let seed=0;
  for(const ch of item.title || item.summary || '')seed=(Math.imul(seed,31)+ch.codePointAt(0))>>>0;
  return {angle:seed%7-3, shift:(seed>>>5)%11-5, variant:(seed>>>10)%4};
}

const draw = {
  game: ({shift,variant}) => {
    const pad='M37 60Q44 36 67 44Q91 50 113 44Q136 36 143 60L154 100C158 125 138 128 123 104L114 93H66L57 104C42 128 22 125 26 100Z';
    return line('M90 49V32Q90 16 105 16H118Q132 16 132 29',2.5)+dot(132,29,4,warm)+
      group(`rotate(${-6+shift} 90 80)`, group('translate(0 6)',shape(pad))+shape(pad,canvas)+
      shape('M51 56H60V65H69V74H60V83H51V74H42V65H51Z',blue)+
      [[118,60],[108,70],[128,70],[118,80]].map(([x,y],i)=>i===variant?dot(x,y,5,warm):dot(x,y,4)).join('')+line('M78 81H84M92 81H98',3))+
      line('M18 44H26M18 32L29 38M29 23L34 31',2)+star(149,25);
  },
  handoff: ({shift}) => guide('M29 64C34 3 127 -3 145 53M149 79C135 139 51 143 31 88')+
    ring(29,75,17,shade)+ring(151,67,17,shade)+line('M19 75H39M29 65V85',2.5)+
    line('M144 61L138 67L144 73M156 61L162 67L156 73',2.5)+
    group(`rotate(${6+shift} 90 70)`,shape('M65 34H98L115 51V105H65Z',canvas)+shape('M98 34V51H115')+
      line('M76 57H91M76 69H104M76 81H99M76 93H92',2.5))+
    shape('M37 49H52V43L62 52L52 61V55H37Z',blue)+
    shape('M112 85H127V79L137 88L127 97V91H112Z',blue)+dot(69,18,5,warm),
  mobile: ({shift}) => guide('M10 78C11 14 167 8 168 63C168 119 39 144 18 98')+
    group(`rotate(${-9+shift} 78 68)`,box(43,12,65,113,10)+box(48,17,55,98,7,canvas)+
      line('M69 24H84M71 120H81',2.5)+person(75,53,.75)+line('M60 80H91M60 90H82',2.5,.6))+
    ring(112,74,17)+ring(112,74,9)+shape('M110 73L120 120L129 108L140 123L148 117L137 102L152 97Z',shade)+
    dot(112,74,4,warm)+star(137,27),
  code: ({shift}) => group(`rotate(${-5+shift} 80 64)`,box(21,25,125,86,7)+line('M22 43H145')+
    dot(32,34,2.5,warm)+dot(42,34,2.5)+dot(52,34,2.5)+
    line('M57 59L42 74L57 89M87 59L102 74L87 89M79 55L66 93',4))+
    box(104,75,60,45,5,canvas)+line('M104 88H164M116 98L123 104L116 110M130 110H142',2.5)+
    dot(114,82,2,warm)+star(158,29)+star(24,122),
  world: () => line('M11 94L91 55L169 94L90 133Z M31 84L110 123M51 74L130 113M71 64L150 104 M31 104L110 64M51 114L130 74M71 124L149 84',1.6,.55)+
    guide('M50 48V94M130 48V94M90 69V115')+
    shape('M50 38L90 17L130 38V81L90 103L50 81Z',canvas)+shape('M50 38L90 59L130 38L90 17Z')+
    line('M90 59V103M101 56L126 43M101 65L126 52M101 74L126 61M101 83L126 70',1.6,.7)+
    guide('M50 81L90 60L130 81M90 17V60')+dot(90,59,5,warm)+star(30,45)+star(143,29),
  grid: () => {
    const tower = (x,y,s) => group(`translate(${x} ${y}) scale(${s})`,
      shape('M0 0L-17 96H17Z')+line('M-7 36L10 56L-14 78L17 96M7 36L-10 56L14 78L-17 96M-21 21L0 11L21 21ZM-29 43L0 29L29 43Z'));
    return line('M12 33Q29 50 45 40Q72 60 87 40Q116 95 136 70Q151 82 170 65M12 55Q21 68 37 62Q66 84 95 62Q116 110 142 84Q154 94 170 82',1.8,.8)+
      tower(66,19,1)+tower(136,56,.65)+line('M16 120Q60 107 104 114Q130 117 166 101')+
      shape('M123 13L100 41H114L108 58L133 29H119Z',warm);
  },
  paper: ({shift}) => group(`rotate(${-9+shift} 74 65)`,box(25,27,74,89,3)+box(34,19,74,89,3,canvas)+
    line('M46 34H92',4)+line('M46 44H95M46 51H81M46 87H57M46 95H75M46 62V78H73',2)+
    line('M50 72L57 66L62 69L72 60',2.5))+
    line('M104 48L130 34L151 63L124 87L104 48M130 34L124 87L147 110',2)+
    ring(104,48,6,shade)+ring(130,34,7,shade)+ring(151,63,6,shade)+ring(124,87,10,canvas)+dot(124,87,5,warm)+ring(147,110,5,shade),
  cost: () => {
    const coin = y=>group(`translate(50 ${y})`,shape('M-27 0A27 8 0 0 0 27 0V10A27 8 0 0 1 -27 10Z')+
      '<ellipse rx="27" ry="8" fill="'+canvas+'"/>'+line('M-18 7V15M-11 8V16M-4 8V16',1.5,.65));
    return ring(107,62,44,shade)+line('M77 73A32 32 0 1 1 137 73',3)+
      repeat(7,i=>group(`rotate(${i*36-108} 107 62)`,line('M107 31V37',2.5)))+
      line('M107 62L127 44',3)+dot(107,62,5,warm)+line('M97 83H117',3,.7)+coin(103)+coin(91)+coin(79)+star(44,39);
  },
  server: ({shift,variant}) => group(`rotate(${-4+shift} 90 70)`,repeat(3,i=>group(`translate(0 ${i*31})`,box(30,23,119,26,5)+
    dot(42,36,3,i===variant%3?warm:blue)+dot(53,36,3)+repeat(7,j=>line(`M${105+j*5} 31v10`,1.8,.75)))))+
    group('translate(0 1)',box(84,79,78,43,6,canvas)+line('M91 102H104L110 95L117 112L125 87L133 105L137 102H155',2.6)+dot(125,87,3,warm))+
    line('M18 78V100M18 106V111M158 44V55',2,.6),
  robot: () => line('M15 122H163',2,.6)+box(20,106,62,15,4,canvas)+
    shape('M30 106L57 37L79 46L64 106Z',canvas)+
    shape('M65 29L133 47L127 66L59 48Z',canvas)+
    ring(65,40,17,canvas)+ring(65,40,7,shade)+dot(65,40,3,warm)+
    ring(130,56,12,canvas)+line('M130 68V76M120 88V76H140V88',3)+
    guide('M130 86V109')+box(117,111,26,10,2)+dot(130,98,4,warm)+star(153,32),
  team: () => guide('M16 77C12 23 156 -3 165 60Q176 103 99 122Q33 130 16 77')+
    line('M41 75L87 40L137 75M41 75L90 101L137 75',1.8,.75)+
    person(41,75,.92)+person(137,75,.92)+person(89,41,1.08)+ring(90,100,19,canvas)+line('M81 100H99M90 91V109',3)+dot(139,29,5,warm),
  benchmark: ({shift}) => group(`rotate(${shift} 90 70)`,
    box(46,21,88,101,8,canvas)+box(69,14,42,15,5)+
    repeat(3,i=>group('translate(0 '+i*24+')',line('M61 50L66 55L76 44',3)+line('M86 50H116',3,.75))))+
    ring(133,99,20,canvas)+line('M133 99L142 89',3)+dot(133,99,3,warm)+star(26,38),
  event: () => box(28,21,124,76,8,canvas)+box(28,21,124,21,7)+
    line('M54 12V30M126 12V30',4)+
    repeat(4,i=>repeat(2,j=>dot(48+i*28,57+j*19,4,i===2&&!j?warm:blue)))+
    group('translate(0 4)',person(52,99,.81)+person(128,99,.81)+person(90,103,1.08)),
  privacy: () => guide('M16 69H164M90 9V130')+
    shape('M90 15Q111 30 141 33V61Q141 103 90 125Q39 103 39 61V33Q69 30 90 15Z',canvas)+
    line('M75 64V53A15 15 0 0 1 105 53V64',3)+box(65,61,50,35,6)+
    line('M90 77V86',3)+dot(90,75,5,warm)+star(154,92),
  model: ({variant}) => {
    const layers=[[40,70,100],[24,55,85,116],[46,94]];
    return layers.map((ys,i)=>ys.map(y=>(layers[i+1]||[]).map(z=>line(`M${30+i*60} ${y}l60 ${z-y}`,1.6,.55)).join('')).join('')).join('')+
      layers.map((ys,i)=>ys.map((y,j)=>ring(30+i*60,y,9,canvas)+(i===1&&j===variant?dot(90,y,5,warm):'')).join('')).join('');
  },
  tools: () => box(19,26,112,77,7,canvas)+line('M19 44H131')+
    dot(32,35,2.5,warm)+dot(42,35,2.5)+dot(52,35,2.5)+
    line('M40 60L52 71L40 82M60 82H81',3)+
    group('rotate(24 124 86)',line('M113 66V47M135 66V47M124 96V119',4)+
    shape('M98 65H150V78Q150 102 124 102Q98 102 98 78Z',canvas)+line('M98 75H150')+dot(124,88,4,warm)),
  science: ({shift}) => group('rotate('+shift+' 90 70)',
    shape('M70 21H110V29H104V57L141 109Q146 120 132 120H48Q34 120 39 109L76 57V29H70Z',canvas)+
    shape('M59 82Q74 74 90 82T120 82L139 110Q143 118 132 118H48Q37 118 41 110Z')+
    dot(77,98,5,warm)+ring(100,106,5)+dot(94,68,3)+ring(116,35,4)+star(45,55)),
  discussion: ({variant},item) => {
    // One satellite per related story. These are deliberately unlabelled,
    // not quantitative claims about a topic or its popularity.
    const n=Math.min(12,Math.max(1,item.rows?.length||1));
    return guide('M11 73C11 11 153 -4 167 59C181 122 22 143 11 73Z')+
      repeat(n,i=>{
        const a=2*Math.PI*i/n+variant*.5;
        return dot(Math.round(90+74*Math.cos(a)),Math.round(68+52*Math.sin(a)),4,i?blue:warm);
      })+
      shape('M30 34H111V82H62L45 96V82H30Z')+line('M44 50H93M44 61H74',3)+
      shape('M75 65H145V105H133V117L118 105H75Z',canvas)+dot(95,85,4)+dot(110,85,4)+dot(125,85,4);
  },
};

export function storyArt(item) {
  const custom=!ILLUSTRATIONS.includes(item.illustration)&&eventArt(item);
  if(custom)return custom;
  const kind=illustrationKind(item);
  const layout=composition(item);
  const scene=group(`rotate(${layout.angle} 90 70)`,draw[kind](layout,item));
  return `<svg class="story-art" data-illustration="${kind}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140" fill="none" stroke="${blue}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${scene}</svg>`;
}
