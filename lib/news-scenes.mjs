// Event illustrations for the shared reader. No story text, URLs or raw chat
// are interpolated into SVG. A numeric caption requires the matching headline.
const ink='var(--ink)', paper='var(--paper)', blue='var(--accent)';
const hue=c=>'color-mix(in srgb,'+c+' 78%,var(--ink))';
const mint=hue('#24b79e'), coral=hue('#f07156'), violet=hue('#9971ee'), gold=hue('#e6a13c');
const wash=(color,amount=22)=>'color-mix(in srgb,'+color+' '+amount+'%,var(--paper))';
const path=(d,fill='none',stroke=ink,width=2.4)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const line=(d,c=ink,w)=>path(d,'none',c,w);
const rect=(x,y,w,h,r=4,fill=paper,stroke=ink)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
const dot=(x,y,r,c=ink,stroke='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}"/>`;
const g=(transform,body)=>`<g transform="${transform}">${body}</g>`;
const at=(x,y,body)=>g('translate('+x+' '+y+')',body);
const rotate=(a,x,y,body)=>g('rotate('+a+' '+x+' '+y+')',body);
const label=(x,y,text,size=19,color=ink)=>`<text x="${x}" y="${y}" text-anchor="middle" stroke="none" fill="${color}" font-family="var(--sans)" font-size="${size}" font-weight="750" letter-spacing="-.5">${String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}</text>`;
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const glint=(x,y,c=gold)=>at(x,y,path('M0 -9L2 -2L9 0L2 2L0 9L-2 2L-9 0L-2 -2Z',c,c,1));
const orbit=(x,y,r,c)=>at(x,y,repeat(3,i=>rotate(i*60,0,0,`<ellipse rx="${r}" ry="${r*.36}" stroke="${c}"/>`))+dot(0,0,r*.13,gold));
const cube=(x,y,c)=>at(x,y,path('M0 0L20 -10L40 0V22L20 32L0 22Z',wash(c,35),c)+path('M0 0L20 10L40 0L20 -10Z',c,c)+line('M20 10V32',c));
const arrow=(x,y,c)=>at(x,y,line('M-11 0H10M4 -6L10 0L4 6',c,3));
const arrowDown=(x,y,c)=>rotate(90,x,y,arrow(x,y,c));
const dotted=(d,c)=>`<path d="${d}" stroke="${c}" stroke-dasharray="3 6"/>`;
const plate=(x,y,txt,c,width=90)=>at(x,y,rect(-width/2,-16,width,32,8,c,c)+label(0,8,txt,22,paper));

// Topic thumbnails use wide silhouettes so they remain legible in three columns.
const pane=()=>rect(18,20,140,96,10,wash(blue,10),blue)+line('M18 42H158',blue)+repeat(3,i=>dot(31+i*10,31,2.6,[coral,gold,mint][i]));
const chip=()=>rect(50,27,80,82,9,wash(blue),blue)+repeat(4,i=>rotate(i*90,90,68,repeat(5,j=>line('M'+(62+14*j)+' 16v11',blue,5))));
const coins=(x,y)=>at(x,y,repeat(3,i=>rect(0,22-i*12,51,12,6,wash(gold,45),gold)));
const turn=(x,y,c)=>at(x,y,dot(0,0,27,paper,c)+line('M13 -3A14 14 0 1 1 -9 -11L-5 -14M-5 -14H-16M-5 -14V-3',c,4));
const chart=()=>line('M19 16V117H164',blue,3)+repeat(3,i=>dotted('M23 '+(36+i*27)+'h136',wash(blue,50)));
const topics=[
  ['loss-curves',/训练损失曲线|loss curves?/i,()=>chart()+
    line('M30 21C44 79 51 64 74 82S122 95 156 100',mint,5)+
    line('M30 35L43 48L49 44L59 60Q81 73 101 71L111 77L123 74L155 80',gold,4)+dot(155,80,5,gold)+dot(156,100,5,mint)],
  ['memory-pack',/节省显存|显存压缩|显存优化/,()=>chip()+repeat(3,i=>rect(62,40+20*i,56,12,3,i===2?mint:paper,mint))+
    arrow(27,68,gold)+rotate(180,153,68,arrow(153,68,gold))],
  ['orbital-compute',/太空计算|太空算力|轨道数据中心/,()=>
    path('M13 128Q70 76 166 112',wash(blue),blue)+glint(28,28)+glint(145,86,mint)+
    rotate(-22,90,60,line('M17 60H163',ink,5)+repeat(2,i=>at(13+i*115,42,rect(0,0,39,36,2,wash(blue,35),blue)+line('M13 0V36M26 0V36M0 18H39',blue)))+
    rect(65,35,50,50,6,paper,gold)+rect(77,47,26,26,3,wash(gold),gold)+line('M90 35V19',gold)+dot(90,16,5,gold))],
  ['capital-flow',/资本投向|融资流向/,()=>coins(12,57)+line('M65 73H90M90 32V111M90 32H116M90 73H116M90 111H116',blue,3)+
    dot(137,32,14,mint)+rect(124,60,26,26,4,violet,violet)+path('M137 96L152 122H122Z',coral,coral)],
  ['arc-prize',/ARC Prize|ARC-AGI.*冠军/i,()=>repeat(9,i=>rect(12+i%3*22,37+Math.floor(i/3)*22,19,19,2,[mint,blue,blue,blue,mint,blue,blue,blue,coral][i],paper))+
    line('M104 40H87Q87 67 110 65M146 40H163Q163 67 140 65M125 76V101M107 102H143',gold,5)+
    path('M102 28H148Q148 78 125 78Q102 78 102 28Z',wash(gold,42),gold)+glint(125,49,gold)],
  ['editor-update',/开发工具.*更新|Cursor 更名/,()=>pane()+line('M57 58L38 76L57 94M85 58L104 76L85 94M76 55L65 98',mint,5)+
    path('M122 66L167 93L146 96L156 116L143 122L133 102L120 117Z',gold,ink)],
  ['office-music',/办公.*音乐|音乐分成/,()=>rect(17,43,108,74,9,wash(blue),blue)+line('M51 43V26H88V43M18 72H124',blue,4)+
    rect(59,65,18,15,3,gold,gold)+line('M114 81V32L156 21V69M114 44L156 33',mint,6)+dot(104,82,12,mint)+dot(146,70,12,mint)],
  ['tool-access',/第三方.*(?:编码|编程)工具/,()=>pane()+line('M53 60L36 77L53 94M74 60L91 77L74 94',blue,5)+
    rotate(30,127,83,rect(106,66,42,32,9,paper,mint)+line('M117 66V49M137 66V49M127 98V119',mint,5))],
  ['svg-pen',/Qwen-SVG|矢量绘图/i,()=>pane()+line('M28 99Q55 17 136 91',mint,4)+line('M40 50L123 67',gold)+
    dot(40,50,5,gold)+dot(123,67,5,gold)+path('M86 87L124 62L144 86L108 115L77 122Z',paper,ink)+line('M77 122L101 94',ink,3)+dot(101,94,5,mint)],
  ['market-listing',/IPO\b|上市申请/i,()=>chart()+line('M34 88L64 58L90 76L148 23M123 23H148V48',mint,5)+plate(115,99,'IPO',gold,77)],
  ['mcp-hub',/MCP 连接器|合作伙伴插件/i,()=>repeat(6,i=>rotate(i*60,90,70,line('M90 70V25',blue,4)+rect(78,9,24,23,5,wash(mint),mint)))+dot(90,70,26,paper,blue)+label(90,77,'+',28,gold)],
  ['quota-clock',/小时.*用光.*额度/,()=>dot(82,70,53,wash(blue,12),blue)+line('M82 29A41 41 0 1 1 64 33',coral,10)+line('M82 46V70L103 80',ink,5)+dot(82,70,6,gold)],
  ['kinase',/激酶|AlphaFold/i,()=>repeat(2,i=>line('M20 '+(i?88:52)+'q22 '+(i?'-66':'66')+' 44 0t44 0t44 0',i?mint:blue,6))+
    repeat(4,i=>dot(42+i*30,70+(i%2?31:-31),7,gold,paper))],
  ['crumple-zone',/吸能盒|碰撞吸能/,()=>rect(21,28,15,85,3,wash(blue),blue)+rect(143,28,15,85,3,wash(blue),blue)+line('M40 49L55 92L72 49L89 92L106 49L123 92L139 49',gold,7)+arrow(60,26,coral)+rotate(180,118,26,arrow(118,26,coral))],
  ['image-preview',/Midjourney|边打字边预览/i,()=>pane()+dot(59,65,12,gold)+path('M24 110L85 65L107 87L127 72L152 110Z',wash(mint,45),mint)+glint(139,35)],
  ['cryo-em',/冷冻电镜|CryoAnalysis/i,()=>rotate(30,88,55,rect(68,14,39,66,4,wash(blue),blue)+rect(77,80,21,15,2,mint,mint))+
    line('M111 53C159 59 149 118 107 118H42M38 99H92',ink,6)+dot(111,53,10,gold)+dot(54,87,5,coral)],
  ['hidden-language',/自创语言|错对齐/,()=>rect(15,25,115,69,12,wash(blue),blue)+line('M28 46H95M28 61H70M28 76H50',blue,4)+
    rect(68,57,96,60,10,paper,violet)+line('M79 97L91 74L103 97ZM115 75V99M126 75V99M141 75L154 98M154 75L141 98',violet,3)],
  ['stream-retry',/断流|触发重试/,()=>line('M12 71H29L40 45L54 96L63 71H76M96 71H113L124 51L136 87L145 71H168',blue,5)+line('M82 53L90 63L82 74L90 84',coral,4)+turn(111,104,mint)],
  ['cache-release',/释放.*缓存|归还系统/,()=>chip()+repeat(4,i=>rect(61+32*(i%2),40+31*Math.floor(i/2),25,25,4,i===1?paper:mint,mint))+rect(135,13,25,25,4,gold,gold)+line('M106 53L132 31',gold,3)],
  ['stock-award',/留任股|基本年薪/,()=>coins(14,79)+rotate(8,107,65,rect(65,19,86,92,5,paper,blue)+line('M80 37H133M80 51H122M80 65H107',blue,4)+path('M114 94L108 122L125 113L141 122L136 94Z',coral,coral)+dot(125,84,18,gold))],
  ['local-notebook',/Notebook.*联网|离线资料/i,()=>rect(34,15,91,110,7,wash(blue),blue)+repeat(5,i=>line('M25 '+(33+18*i)+'h19',blue,5))+line('M58 37H103M58 52H91',ink,4)+dot(126,88,32,paper,coral)+line('M106 108L146 68',coral,5)],
  ['smart-glasses',/智能眼镜/,()=>line('M12 64H168M20 64L37 32H54M160 64L143 32H126',ink,5)+repeat(2,i=>rect(18+80*i,61,64,46,16,wash(blue,30),blue))+label(50,93,'A',24,mint)+label(130,92,'文',22,gold)],
  ['bird-audio',/认鸟|鸟鸣/,()=>path('M20 91Q45 96 57 55Q73 17 99 48L115 56L97 65Q83 120 20 91Z',wash(mint,45),mint)+dot(83,47,4,ink)+line('M36 94L65 77M65 102V116M44 117H88',gold,4)+repeat(3,i=>at(123+i*13,56,line('M0 -'+(8+i*8)+'V'+(8+i*8),blue,5)))],
  ['repeat-fix',/重复调用|重复执行/,()=>pane()+turn(62,77,blue)+line('M100 78L115 92L143 59',mint,6)],
  ['call-trace',/追踪的编号|工具调用.*追踪/,()=>line('M21 33H48V104H82M48 68H82',blue,4)+repeat(3,i=>rect(75,19+i*35,77,26,5,wash(blue),blue)+dot(88,32+i*35,5,[gold,coral,mint][i])+line('M103 '+(32+i*35)+'h34',ink,3))],
  ['rollback',/退回旧版|版本回滚/,()=>cube(45,40,blue)+cube(107,72,mint)+line('M144 54Q122 5 72 24M79 10L70 24L87 31',gold,5)],
  ['sync-desktop',/桌面端.*跟着|跨端同步/,()=>rect(53,18,109,78,6,wash(blue),blue)+line('M108 96V114M84 114H132',blue,5)+rect(17,44,49,78,7,paper,ink)+dot(41,112,3,mint)+turn(89,66,mint)],
  ['timed-gpu',/按秒计费.*GPU/i,()=>chip()+dot(130,92,32,paper,gold)+line('M130 69V92L145 101M121 53H139',gold,5)],
  ['cloud-alert',/告警.*云端|云端.*排查/,()=>path('M43 94C1 92 9 42 50 48C61 6 125 10 129 54C170 47 174 94 139 94Z',wash(blue),blue)+path('M105 53L143 119H67Z',gold,gold)+line('M105 77V95',paper,6)+dot(105,106,3,paper)],
  ['table-scan',/表格识别|OCRia/i,()=>rect(40,15,99,110,5,wash(blue),blue)+line('M55 33H124M55 48H124V106H55ZM78 48V106M102 48V106M55 69H124M55 88H124',blue)+line('M17 74H162',mint,6)],
  ['team-review',/互审|同一对话里分工/,()=>repeat(3,i=>at(39+51*i,i===1?33:59,dot(0,0,14,[blue,mint,gold][i])+line('M-20 31Q0 5 20 31',[blue,mint,gold][i],5)))+line('M67 103L84 119L115 87',mint,6)],
  ['funding',/轮融资|完成融资/,()=>coins(22,83)+coins(76,83)+coins(76,46)+line('M27 65L62 30L82 40L146 12M128 11H149V32',mint,5)],
  ['packing',/控制.*打包|机器人打包/,()=>cube(70,86,gold)+line('M90 13V36M54 36H126M54 36V80L63 91M126 36V80L117 91',blue,6)+dot(90,36,8,mint)],
  ['checkout',/对话内结账|降价再买/,()=>rect(14,28,121,80,9,wash(blue),blue)+line('M17 50H132',blue,9)+line('M30 87H66',ink,5)+dot(133,88,32,paper,mint)+line('M116 87L130 101L152 76',mint,5)],
];

// Each recipe shows the specific action or contrast in the headline.
const scenes=[
  ['six-week-delay',/推迟预训练六周|预训练推迟六周/,()=>
    rect(20,22,119,92,9,wash(blue,12),blue)+line('M20 46H139M42 12V32M116 12V32',blue,4)+
    repeat(6,i=>rect(31,54+i*9,54,5,2,coral,'none'))+
    dot(133,87,32,paper,gold)+line('M124 74V100M142 74V100',gold,7)],
  ['overfit',/过拟合/,()=>
    line('M22 16V117H163',ink,2)+
    line('M32 103Q74 57 151 41',blue,3)+
    line('M32 92C51 18 61 109 80 60S107 115 125 38Q140 10 153 64',coral,3)+
    [[32,92],[52,60],[68,73],[80,60],[108,76],[125,38],[153,64]].map(([x,y])=>dot(x,y,5,mint,paper)).join('')],
  ['human-confirmation',/RoboDojo.*确认|请人.*操作可行/,()=>
    rect(14,42,77,57,12,wash(blue,20),blue)+line('M52 42V27M29 99V114M76 99V114',blue,4)+dot(52,22,5,blue)+
    dot(38,65,5,ink)+dot(67,65,5,ink)+line('M42 83H63',mint,4)+
    path('M89 13H162V68H124L104 84V68H89Z',paper,violet)+label(123,55,'?',40,violet)+
    dot(138,99,22,paper,mint)+line('M127 100L135 108L151 91',mint,4)],
  ['error-replay',/复盘错题|错题.*复盘/,()=>
    rotate(-8,68,72,rect(24,22,87,96,5,wash(blue),blue)+line('M37 42H86M37 56H67M37 100H75',blue,3)+
    line('M45 68L65 88M65 68L45 88',coral,5))+
    dot(121,80,37,paper,paper)+line('M151 78A30 30 0 1 0 143 100M140 71L152 81L164 71',mint,3)+
    line('M107 80L117 90L134 68',mint,4)],
  ['tool-swap',/Harness².*换掉|GUI.*组件/i,()=>
    rect(17,17,145,95,7,wash(blue,12),blue)+line('M17 36H162M63 36V111',blue)+
    rect(26,46,27,20,3,blue,blue)+rect(26,78,27,20,3,violet,violet)+
    dotted('M85 54H128V86H85Z',mint)+arrowDown(106,92,gold)+
    rotate(-9,112,111,rect(89,101,47,26,4,paper,mint)+line('M99 113H125',mint,4))],
  ['evaluation-lifespan',/基准.*撑多久|评测.*保质期/,()=>
    line('M24 18H107M24 120H107',blue,6)+
    path('M33 22Q35 56 59 69Q35 81 33 116H98Q96 81 72 69Q96 56 98 22Z',wash(blue,12),blue)+
    path('M44 46H88L66 68ZM41 112L66 94L91 112Z',gold,gold)+dotted('M66 69V95',gold)+
    rotate(9,129,74,rect(103,49,55,64,4,paper,mint)+line('M113 64L120 70L131 58M115 83H146M115 95H139',mint,3))],
  ['deploy-chip',/单卡部署|单卡推理/,()=>
    rect(17,31,148,77,8,wash(blue,20),blue)+line('M10 19H17V121M37 115H106',gold,5)+
    [57,125].map(x=>dot(x,69,29,paper,ink)+repeat(6,i=>rotate(i*60,x,69,at(x,69,path('M0 -4Q-12 -16 2 -23L8 -8Z',blue,blue))))+dot(x,69,6,ink)).join('')+glint(146,17)],
  ['subscription-clock',/额度重置|配额面板/,()=>
    rect(14,18,144,89,9,wash(blue),blue)+line('M16 40H156M26 60H122M26 77H78M26 93H51',blue,3)+
    dot(127,86,35,paper,gold)+line('M127 62V86L144 95',gold,4)+
    line('M93 53L103 60L104 44',mint,4)],

  ['svg-media',/Qwen-SVG.*(?:画面|声音)/i,()=>
    rect(15,20,150,98,8,wash(blue,10),blue)+line('M16 38H164',blue)+
    dot(27,29,3,coral)+dot(38,29,3,gold)+dot(49,29,3,mint)+
    line('M28 94C37 28 75 111 89 50',violet,3.5)+line('M28 94L37 50M89 50L75 97',violet,1.5)+
    [[28,94],[37,50],[89,50],[75,97]].map(([x,y])=>rect(x-3,y-3,6,6,1,paper,violet)).join('')+
    [6,15,27,10,22,13,4].map((h,i)=>line(`M${104+7*i} ${77-h}v${2*h}`,mint,3.5)).join('')+
    plate(90,115,'<svg>',gold,84)],
  ['folded-cloth',/叠衣|折叠衣物/,()=>
    path('M47 23L70 16Q91 42 110 16L133 23L158 53L134 72L122 58V120H58V58L46 72L22 53Z',wash(blue),blue)+
    dotted('M74 36V118M106 36V118M59 88H121',mint)+
    line('M15 86Q30 112 64 97L53 94M64 97L58 109M165 86Q150 112 116 97L127 94M116 97L122 109',gold,3)],
  ['review-code',/写代码和审代码|代码审查/,()=>
    rect(20,21,113,89,9,wash(blue),blue)+line('M21 40H133M47 57L34 72L47 87M79 57L92 72L79 87M69 53L56 91',blue,3)+
    dot(119,78,30,paper,mint)+line('M105 79L116 90L135 65M140 99L162 121',mint,5)],
  ['redaction',/处理受阻.*开源模型|数据处理.*受限/,()=>
    rect(18,20,75,100,5,wash(blue),blue)+repeat(4,i=>rect(29,32+i*21,43+i%2*9,9,2,i===1?coral:blue,'none'))+
    dot(93,74,15,paper,coral)+line('M84 65L102 83',coral,3)+
    line('M130 68V52A15 15 0 0 1 160 52',mint,4)+rect(116,67,43,38,6,paper,mint)+dot(137,84,5,mint)+line('M137 84V94',mint,3)],
  ['cache',/Self-Context|收起工具输出/i,()=>
    repeat(3,i=>rect(24+i*6,16+i*9,74,56,5,wash(blue),blue))+
    line('M47 48H90M47 60H73M47 72H96',blue,3)+
    path('M18 72H53L62 82H135L124 122H30Z',wash(violet,75),violet)+
    line('M64 99H94',ink,4)+line('M145 79Q168 41 124 34L133 26M124 34L131 45',mint,3)],
  ['watch-headset',/手表.*头显/,()=>
    rect(36,15,31,110,9,wash(blue),blue)+rect(20,42,63,58,13,paper,ink)+
    line('M33 57L45 70L33 82M51 83H69',mint,4)+
    path('M102 49Q132 31 163 49L169 76Q163 93 148 82L136 74L123 82Q100 94 97 76Z',wash(violet),violet)+
    line('M108 57Q131 46 156 57',violet,3)+dotted('M75 27Q98 12 123 26',gold)+arrow(121,26,gold)],
  ['camera-pipeline',/渲染管线.*盲测|渲染.*WebGL/i,()=>
    rect(12,22,156,94,8,wash(blue,10),blue)+
    path('M29 60L57 43L82 60V85L57 100L29 85Z',paper,violet)+line('M29 60L57 75L82 60M57 75V100M57 75V43M29 85L82 60M82 85L29 60',violet,1.7)+
    line('M90 29V109',blue)+cube(107,62,mint)+glint(140,44,gold)],
  ['paper-bucket',/KFC-VLA/i,()=>
    rotate(-10,61,68,rect(22,17,80,96,6,paper,blue)+label(62,43,'VLA',20,blue)+line('M34 55H90M34 68H83M34 80H66',blue))+
    repeat(4,i=>dot(90+i*16,65-i%2*10,13,gold,paper))+
    path('M73 66H159L147 122H85Z',paper,coral)+path('M90 68L98 121H110L106 68ZM126 68L122 121H134L142 68Z',coral,coral)],
  ['multi-tools',/编程任务.*多款工具/,()=>
    rect(12,46,60,48,6,wash(blue),blue)+line('M23 58L35 70L23 82M41 82H58',ink,3)+
    line('M72 70H114M89 70V28H114M89 70V112H114',blue,3)+
    [mint,violet,gold].map((c,i)=>at(118,12+i*42,rect(0,0,46,32,5,wash(c),c)+line('M10 11H35M10 21H24',c,3))).join('')],
  ['personal-assistant',/个人助手.*跨设备/,()=>
    rect(48,23,114,78,6,wash(blue),blue)+line('M95 103V116H127V103M80 116H144',blue)+
    rect(15,43,47,82,7,paper,ink)+dot(38,67,8,mint)+line('M24 91Q38 69 52 91M33 115H43',mint,3)+
    arrow(81,67,gold)+path('M107 46L114 86L123 77L135 92L143 85L132 71L146 68Z',violet,violet)],

  ['key-transfer',/机器人.*插钥匙.*锁/,()=>
    line('M25 15V33M56 15V33M20 50V31H62V50',blue,5)+
    dot(41,58,16,wash(gold),gold)+dot(41,58,6,paper,gold)+line('M57 58H106M89 58V69M101 58V66',gold,6)+
    rect(117,29,44,57,9,wash(mint),mint)+dot(139,51,7,mint)+line('M139 51V66',mint,6)+
    dotted('M48 87Q69 120 108 106',violet)+arrow(103,106,violet)+
    rect(119,97,32,26,6,paper,violet)+label(135,118,'?',23,violet)],
  ['floating-fork',/前叉悬空.*自行车|自行车.*前叉悬空/,()=>
    dot(42,91,30,wash(blue,8),blue)+dot(138,91,30,wash(blue,8),blue)+
    dot(42,91,4,blue)+dot(138,91,4,blue)+line('M42 91L66 47L84 91H42L66 47L115 42L84 91L61 34M50 34H70',mint,4)+
    line('M117 49L109 24H130',ink,4)+dot(84,91,8,paper,ink)+line('M84 91L93 100H100',ink,3)+
    dotted('M120 55L137 87',coral)+line('M145 40L152 31M134 34V22M149 52H160',coral,3)],
  ['model-switch',/Claude.*(?:转试|换到).*Gemini/,()=>
    rect(12,19,104,74,10,wash(coral,18),coral)+repeat(9,i=>rotate(i*20,50,54,line('M50 35V73',coral,3)))+
    rect(66,52,102,72,10,paper,blue)+path('M118 62Q118 88 145 88Q118 88 118 114Q118 88 91 88Q118 88 118 62Z',violet,violet)+
    line('M131 24H149V41M141 34L149 41L157 34M51 116H33V102M25 109L33 101L41 109',mint,3)],
  ['harbor-run',/Astra.*Harbor/i,()=>
    rect(14,37,79,61,7,wash(violet),violet)+line('M15 50H92M28 63L39 74L28 85M49 85H63',violet,3)+
    path('M67 61L114 37L164 60V105L115 126L67 104Z',paper,blue)+
    path('M67 61L115 82L164 60L114 37Z',wash(blue,40),blue)+line('M115 82V126M78 75V99M89 80V104M100 85V109',blue)+
    line('M125 93L134 101L154 76',mint,4)+glint(109,18)],
  ['lattice',/格密码|后量子/,()=>
    repeat(5,i=>line(`M${18+i*23} 107l35 -83M${18+i*9} ${107-i*20.75}h92`,wash(violet,70),1.6))+
    repeat(25,i=>dot(18+(i%5)*23+Math.floor(i/5)*8.75,107-Math.floor(i/5)*20.75,3.6,blue))+
    line('M108 84V66A16 16 0 0 1 140 66V84',gold,5)+rect(96,78,56,44,8,paper,gold)+dot(124,96,6,gold)+line('M124 96V107',gold,4)],
  ['recurrent-layers',/Recurloop|Looped Transformer/i,()=>
    repeat(3,i=>at(0,89-i*30,path('M43 0L89 -19L137 0L90 21Z',wash(violet,25+i*15),violet)))+
    line('M36 91C1 81 13 22 51 27L43 17M51 27L40 35',mint,3.5)+
    line('M130 84C177 85 164 127 107 116L116 108M107 116L113 126',gold,3.5)+
    line('M65 32Q90 13 114 30L103 31M114 30L108 22',ink,2.7)],
  ['task-graph',/三层.*(?:任务图|DAG)/i,()=>
    line('M90 27V43H41V64M90 43H139V64M90 43V64M41 66V89H23V108M41 89H59V108M90 66V108M139 66V89H121V108M139 89H157V108',blue)+
    rect(63,12,54,24,7,wash(blue),blue)+repeat(3,i=>dot(41+i*49,64,11,paper,violet))+
    [23,59,90,121,157].map((x,i)=>rect(x-9,101,18,18,4,i===1?gold:mint,'none')).join('')],
  ['quota-drain',/两天.*两周额度/,()=>
    rect(15,18,100,85,9,wash(blue),blue)+line('M15 42H115M38 10V29M92 10V29',blue,4)+
    repeat(14,i=>rect(23+i%7*12,53+Math.floor(i/7)*16,8,10,2,i<2?coral:wash(blue,25),'none'))+
    rect(69,81,89,37,6,paper,ink)+rect(159,91,6,17,3,ink,ink)+rect(76,88,12,23,2,coral,coral)+label(120,106,'2d',20,coral)],
  ['code-diff',/意外修改代码|写代码和审代码|代码审查/,()=>
    rotate(-9,74,64,rect(21,17,101,91,7,wash(blue),blue)+line('M33 35H80M33 49H96M33 63H90',blue))+
    rect(50,44,116,81,7,paper,ink)+line('M63 65H78M91 65H140',coral,4)+
    line('M63 88H78M71 80V96M91 88H126M91 102H153',mint,4)+glint(143,23)],
  ['molecule',/Mol-1|分子结构预测/i,()=>
    line('M30 67L62 31L109 49L149 27M30 67L73 107L125 92L109 49L63 31M73 107L109 49',blue,4)+
    [[30,67,16,mint],[62,31,10,blue],[109,49,21,violet],[149,27,10,gold],[73,107,12,blue],[125,92,15,mint]].map(([x,y,r,c])=>dot(x,y,r,wash(c,68),c)+dot(x-3,y-4,3,ink)).join('')+
    glint(151,115)],
  ['camera-test',/MediaStormBench.*相机|相机评测/i,()=>
    path('M19 40H50L60 24H101L111 40H157V112H19Z',wash(blue),blue)+
    dot(83,76,33,paper,blue)+dot(83,76,24,wash(violet),violet)+
    repeat(6,i=>rotate(60*i,83,76,line('M62 64H89L96 76',violet,2)))+
    dot(136,54,6,coral)+line('M27 30H41M124 95H147',ink,4)+glint(140,21)],
  ['video-code',/代码生成视频|视频.*代码生成/,()=>
    rect(18,24,144,92,6,wash(blue,12),blue)+repeat(8,i=>rect(25+i*17,30,10,8,1,blue,'none')+rect(25+i*17,102,10,8,1,blue,'none'))+
    line('M48 57L35 70L48 83M72 57L85 70L72 83M65 52L55 88',mint,3.5)+path('M112 51L142 70L112 89Z',gold,gold)],
  ['device-inference',/iPhone.*(?:推理|算力)|端侧.*推理/i,()=>
    rotate(-10,65,69,rect(26,14,74,112,12,wash(blue),blue)+line('M54 24H72M47 115H79',blue,4)+
    path('M33 75H49L57 48L69 89L78 64H93','none',mint,3))+
    rect(91,39,63,63,6,paper,violet)+rect(103,51,39,39,4,wash(violet),violet)+label(122,77,'AI',19)+
    repeat(5,i=>line(`M${101+i*11} 30v8M${101+i*11} 103v8`,violet,3))],
  ['distill',/轨迹.*蒸馏|模型蒸馏/,()=>
    rect(22,18,52,76,9,wash(blue,24),blue)+repeat(5,i=>line(`M33 ${34+i*11}h30`,blue,3))+
    line('M74 37H109Q135 37 135 65',mint,4)+path('M135 65Q117 86 135 91Q153 86 135 65Z',mint,mint)+
    path('M107 80V119H162V80M109 100H160',wash(mint),mint)+line('M92 80V99Q92 116 70 116H53',violet,3)],
  ['sparse-attention',/稀疏注意力/,()=>
    repeat(49,i=>rect(36+i%7*16,14+Math.floor(i/7)*16,12,12,2,i%8===0?gold:i%7===0||i%5===1?violet:wash(blue,15),'none'))+
    line('M26 15H19V122H26M152 15H159V122H152',blue)],
  ['punctuation',/感叹号|!!!Bench/,()=>
    rotate(-8,77,66,path('M22 25H133V94H73L49 115V94H22Z',wash(blue,22),blue)+label(77,78,'!!!',53,gold))+
    dot(139,87,24,paper,mint)+line('M156 105L169 119',mint,5)+label(139,97,'!',29,mint)],
  ['resume',/筛简历|自动化招聘/,()=>
    rotate(-11,80,65,rect(29,21,82,96,5,wash(blue),blue))+
    rect(49,14,81,103,5,paper,ink)+dot(72,37,9,blue)+line('M60 57Q72 37 84 57M92 36H116M92 48H111M61 72H109M61 85H90M61 99H85',blue,3)+
    dot(126,90,28,paper,mint)+line('M112 89L122 99L141 78M146 110L160 124',mint,4)],
  ['memory-access',/记忆.*隔离|隔离.*记忆/,()=>
    rect(12,24,64,89,8,wash(violet),violet)+rect(104,24,64,89,8,wash(blue),blue)+
    [44,136].map(x=>dot(x,46,10,ink)+at(x,0,line('M-16 75C-16 55 16 55 16 75M-14 92H14',ink,3))).join('')+
    line('M90 13V125',gold,3)+rect(74,63,32,26,4,paper,gold)+dot(90,76,4,gold)],
  ['draft-price',/(?<![\d.,])(\d{1,3}(?:\.\d{1,2})?)\s*美元.*(?:论文|初稿)/,price=>
    rotate(-7,84,65,path('M39 13H106L130 37V122H39Z',wash(blue,16),blue)+path('M106 13V37H130Z',blue,blue)+
    line('M51 36H84M51 52H115M51 66H104',ink,3)+rect(52,78,21,23,2,wash(mint),mint))+
    plate(112,100,'$'+price,gold,104)],
  ['server-relapse',/服务器.*(?:进程|卡死)/,()=>
    repeat(3,i=>at(18,21+i*32,rect(0,0,98,25,4,wash(blue),blue)+dot(14,12,4,i===1?coral:mint)+line('M34 12H78',blue,3)))+
    dot(123,79,38,paper,paper)+line('M152 77A29 29 0 1 0 141 102M141 69L152 80L164 69',coral,4)+label(123,92,'!',35,coral)],
  ['world-comparison',/五类世界模型/,()=>
    repeat(5,i=>at(90,70,rotate(i*72,0,0,dotted('M0 0V-41',blue)+g('translate(-13 -54) scale(.65)',cube(0,0,[mint,coral,violet,blue,gold][i])))))+
    dot(90,70,17,paper,ink)+label(90,77,'5',22)],
  ['data-handoff',/共享文档.*Gemini.*Codex/i,()=>
    dot(37,43,25,wash(violet),violet)+path('M37 25Q37 43 55 43Q37 43 37 61Q37 43 19 43Q37 43 37 25Z',violet,violet)+
    rect(62,38,54,72,4,paper,blue)+line('M72 54H104M72 66H101M72 78H95M72 90H85',blue,3)+
    arrow(77,21,gold)+arrow(120,119,gold)+rect(113,65,56,40,6,paper,mint)+line('M123 76L132 85L123 94M139 94H155',mint,3)],
  ['mesh-rigging',/GameAtlas.*美术/,()=>
    path('M11 50L36 23L67 37L79 79L45 110L16 90Z',wash(blue),blue)+
    line('M11 50L67 37L16 90L79 79L11 50M36 23L45 110',blue,1.4)+arrow(91,66,gold)+
    line('M136 39V82L118 113M136 82L155 113M111 57H160',violet,4)+dot(136,27,11,paper,violet)+
    [[111,57],[136,57],[160,57],[136,82],[118,113],[155,113]].map(([x,y])=>dot(x,y,5,mint)).join('')],

  ['robot-calibration',/RUA.*框架|机器人.*标定/i,()=>
    path('M11 102L61 78L163 95L114 125Z',wash(blue,12),blue)+
    repeat(4,i=>line(`M${26+i*22} ${105+i*4}l46 -24`,wash(blue,46),1.3))+
    path('M29 100L44 40L62 47L55 103Z',wash(blue,40),blue)+
    path('M50 32L116 21L121 37L54 53Z',wash(blue),blue)+
    dot(51,43,14,paper,ink)+dot(51,43,6,blue)+dot(119,29,10,paper,ink)+
    line('M119 40V48M106 61V48H132V61M106 59L112 65M132 59L126 65',ink,3.4)+
    dotted('M106 65L99 86M132 65L139 86',mint)+cube(99,85,coral)+
    line('M139 20H157V37M19 35V19H34',mint,3)],
  ['physics-collaboration',/Open(?:RSI[- ]?)?Physics.*(?:合作|招募|招人)/i,()=>
    dot(89,68,46,wash(violet,12))+orbit(89,64,46,violet)+
    path('M9 90L29 81L54 91L72 93Q80 100 72 105L48 102L67 109L88 105L78 119L56 124L25 111L13 115',wash(blue,25),blue)+
    path('M171 90L151 81L126 91L108 93Q100 100 108 105L132 102L113 109L92 105L102 119L124 124L155 111L167 115',wash(mint,25),mint)+
    glint(34,34)+line('M141 18V40M130 29H152',gold,4)],
  ['inference-lag',/(?<![\d.,])(\d{1,3})\s*(?:毫秒|ms).*?(?:延迟|推理)/i,ms=>
    rect(54,17,110,75,8,wash(blue,14),blue)+line('M54 77H164M98 93L94 104H124L120 93',blue)+
    line('M17 43H39M8 55H34M24 67H40',mint,3)+
    path('M77 30L80 60L86 54L92 64L98 61L92 50L102 49Z',wash(blue,34),blue,1.8)+
    arrow(108,45,gold)+path('M125 30L128 60L134 54L140 64L146 61L140 50L150 49Z',ink,ink,1.5)+
    dot(43,95,26,paper,gold)+line('M36 63H50M43 63V69M43 80V95L55 101',gold,3.5)+
    plate(115,110,ms+' ms',gold,88)],
  ['pretrain-mixture',/预训练.*(?:配比|数据混合)|数据配比.*规模/,()=>
    [blue,violet,mint].map((c,i)=>at(13+i*36,16,rect(0,0,26,28,4,wash(c),c)+
      (i===0?line('M6 8H20M6 14H20M6 20H13',c):i===1?line('M10 7L5 14L10 21M16 7L21 14L16 21',c):line('M5 20L12 10L16 17L21 12',c))+
      line('M13 34V41',c,3))).join('')+
    path('M11 61H113L73 91V108L51 119V91Z',wash(blue,18),blue)+
    line('M35 72H89M48 81H76',violet)+arrow(94,107,gold)+
    path('M109 117V99H125V75H141V49H159V117Z',wash(mint,35),mint)+line('M115 74L152 22M139 24L152 22L155 35',mint,3)],
  ['physics-submissions',/Open(?:RSI[- ]?)?Physics(?:-Bench)?.*(?:征集|出题|问题|题库|登顶|贡献)/i,()=>
    rotate(-14,69,60,rect(30,22,72,81,5,wash(blue),blue)+line('M41 37H80M41 47H70',blue))+
    rotate(8,103,58,rect(65,11,74,91,6,paper,violet)+orbit(101,45,26,violet)+line('M83 77H119',violet))+
    path('M18 78H60L70 91H112L122 78H162L151 124H29Z',wash(mint,30),mint)+
    line('M71 106H109',mint,4)+arrowDown(40,61,gold)+glint(153,42)],
  ['rank-agreement',/AAAWorld.*(?:相关系数|秩相关)[^\d.\-]*(-?0\.\d{1,3})(?!\d)/i,coefficient=>
    rect(21,18,35,53,6,wash(blue,20),blue)+rect(124,18,35,53,6,wash(coral,20),coral)+
    repeat(3,i=>line(`M30 ${31+13*i}h${17-i*4}M133 ${31+13*i}h${17-i*4}`,ink,3))+
    line('M63 28C90 28 90 60 117 60',blue,3)+line('M63 60C90 60 90 28 117 28',coral,3)+
    line('M63 44H117',gold,2)+plate(90,101,'ρ = '+coefficient,blue,133)],
  ['game-playtest',/(?<![\d.,])(\d{2,4})\s*(?:款|个)(?:\s*3D)?\s*游戏.*(?:玩|评分|体验|手感)/i,count=>
    rect(17,18,145,80,8,wash(blue,16),blue)+line('M17 34H162M69 110H109M89 99V110',blue)+
    dot(26,26,2.4,coral)+dot(35,26,2.4,gold)+dot(44,26,2.4,mint)+
    path('M26 86V72H53V60H75V50H93V86Z',wash(mint,28),mint)+
    line('M76 50V39H90L84 43L90 47H76',gold)+
    plate(121,71,count,gold,62)+
    path('M59 91Q63 80 77 85H103Q117 80 121 91L127 115Q127 129 111 113L105 108H75L69 113Q53 129 53 115Z',paper,ink)+
    line('M66 97H79M72 91V103',ink,3)+dot(108,94,3,coral)+dot(115,101,3,blue)],
  ['pick-and-place',/Neso.*成功率[^\d]*(\d{1,2}(?:\.\d)?%)/i,rate=>
    line('M18 115H162',blue)+cube(22,82,blue)+dotted('M41 67Q70 14 139 49',mint)+
    line('M114 22V32M100 51V32H129V51',ink,4)+
    cube(94,59,gold)+arrowDown(114,99,mint)+plate(50,31,rate,mint,78)],
  ['keyposes',/SOLVE.*(?:六个|6\s*个).*姿态.*百帧/i,()=>
    line('M14 95Q24 63 38 58T68 62Q84 65 92 42T129 74Q146 91 164 57',blue,3)+
    [[14,95],[38,58],[68,62],[92,42],[129,74],[164,57]].map(([x,y])=>dot(x,y,6,gold,paper)).join('')+
    label(95,119,'100 → 6',24,mint)],
  ['orbit-lift',/太空电梯/,()=>
    path('M13 124Q75 49 165 117',wash(blue),blue)+line('M40 114L66 96L83 101L104 93L130 105',mint,3)+
    line('M86 92L99 18M93 92L106 18',ink)+
    rotate(10,98,56,rect(83,46,26,25,4,wash(gold),gold)+rect(67,12,64,13,1,wash(blue),blue))+
    glint(40,42)+glint(146,63,mint)],
  ['spectrum',/频谱|语音.*波形/,()=>
    rect(15,25,150,81,7,wash(violet,12),violet)+
    [7,11,25,13,8,20,37,28,14,19,30,24,9,13,20,6,4].map((h,i)=>line(`M${26+i*8} ${65-h}v${2*h}`,i<6?mint:i<11?blue:coral,4)).join('')+
    line('M31 119H150',violet)+dot(68,119,5,coral)],
  ['compute-day',/(?<!\d)16\s*张\s*H100.*一天/i,()=>
    repeat(16,i=>rect(15+(i%4)*21,21+Math.floor(i/4)*24,16,19,3,wash(blue,30),blue))+
    dot(131,67,34,paper,gold)+line('M131 42V67L146 54',gold,3)+label(131,89,'24h',16,gold)],

  // Dec 11-14 flagship community & external scenes, plus reusable AI-community motifs.
  ['jepa-reverse',/解决\s*JEPA|open_solved_jepa|JEPA.*(?:复现|刷屏|辟谣|打假|专题群|开源|抢先)/i,()=>
    rect(16,18,104,80,8,wash(blue,12),blue)+line('M16 36H120',blue)+
    repeat(12,i=>rect(26+(i%4)*21,45+Math.floor(i/4)*15,17,11,2,[wash(blue,24),wash(violet,32),wash(mint,28),wash(gold,28)][i%4],'none'))+
    line('M131 28Q157 46 146 74L154 67M146 74L137 68',coral,3.2)+
    dot(114,82,31,paper,mint)+
    repeat(4,i=>rect(97+(i%2)*18,65+Math.floor(i/2)*18,15,15,2,i===0||i===3?mint:wash(mint,35),mint))+
    line('M136 104L158 126',mint,6)+glint(150,24,gold)],
  ['route-ablation',/消融争议|延期传闻|消融跑偏|GRPO.*PPO/i,()=>
    dot(28,70,12,wash(blue,30),blue)+
    line('M40 66L92 34H136',mint,3.5)+dot(148,34,12,wash(mint,35),mint)+
    line('M40 74L92 106H136',coral,3)+dotted('M92 106H136',coral)+
    dot(148,106,12,paper,coral)+line('M141 99L155 113M155 99L141 113',coral,3)+
    line('M40 70H122',violet,2.8)+rect(124,58,34,24,5,wash(violet,22),violet)],
  ['guardrail-switch',/中文.*(?:护栏|降级)|英文.*放行|拒干活|hook\s*审查/i,()=>
    rect(16,22,66,94,8,wash(coral,14),coral)+line('M28 56H70M28 74H70',coral,5)+
    dot(49,96,11,paper,coral)+line('M43 90L55 102M55 90L43 102',coral,3)+
    rect(98,22,66,94,8,wash(mint,16),mint)+
    line('M112 68L125 81L149 52',mint,5)+arrow(131,99,mint)+
    label(49,42,'中',18,coral)+label(131,42,'EN',16,mint)],
  ['video-podium',/HappyWan|视频榜第一/i,()=>
    rect(18,24,100,66,8,wash(violet,16),violet)+path('M58 43L84 57L58 71Z',mint,mint)+
    rect(92,66,68,52,7,paper,gold)+line('M104 98V86M126 98V76M148 98V82',gold,7)+glint(126,50,gold)],
  ['leaderboard-crown',/七榜领跑|领跑.*榜|包揽.*榜|Agent\s*Arena/i,()=>
    rect(22,74,36,44,5,wash(blue,24),blue)+
    rect(72,46,36,72,5,wash(gold,38),gold)+
    rect(122,62,36,56,5,wash(mint,28),mint)+
    path('M72 38L78 20L90 30L102 20L108 38Z',gold,gold)+
    label(90,82,'#1',20,ink)+glint(142,30,violet)],
  ['deepseek-flash',/DeepSeek.*(?:Flash|1214|V4\.1\s*(?:新版|Flash)|CUA|算子自训|自主执行|TBS|六毛八)/i,()=>
    pane()+
    path('M98 28L67 74H89L78 112L118 62H94Z',wash(gold,45),gold)+
    line('M31 66H55M26 80H51M123 68H146M126 82H143',mint,3.5)+
    path('M136 96L158 110L147 112L152 124L144 127L139 115L131 122Z',paper,violet)+
    glint(142,36,gold)],
  ['model-handoff-drop',/降智.*分工|多模型分工|多模编排|跨模编排|多模协作/,()=>
    rect(14,22,74,60,8,wash(coral,16),coral)+line('M25 40L44 46L61 62L77 72',coral,3.5)+dot(77,72,4,coral)+
    line('M88 48Q108 32 120 50',gold,3.2)+arrow(116,49,gold)+
    rect(92,54,74,64,8,paper,mint)+line('M104 98L122 86L138 78L155 66',mint,3.8)+dot(155,66,4.5,mint)+
    line('M36 98Q62 120 90 104',blue,3)+glint(152,32,violet)],
  ['quota-queue',/额度乌龙|排队抢卡|Colab.*排队|配额.*排队/i,()=>
    rect(16,20,76,66,8,wash(coral,15),coral)+line('M28 52A26 26 0 0 1 80 52',coral,4)+line('M54 52L68 38',gold,3.5)+dot(54,52,4,coral)+
    line('M36 70H72',ink,3)+
    repeat(3,i=>rect(100+i*14,44+i*14,42,56,6,i===2?paper:wash(blue,24),blue))+
    dot(132,96,24,paper,gold)+line('M132 80V96L143 102',gold,3.5)],
  ['acoustic-handwriting',/听声.*(?:猜|笔迹|修车|爆火)|看笔杆.*猜字|纸笔声.*书写|听键声.*打字/,()=>
    rect(18,22,78,96,6,wash(blue,12),blue)+line('M30 44H74M30 60H82M30 76H68M30 92H78',blue,3)+
    rotate(-32,126,56,path('M116 18H134V82L125 102L116 82Z',wash(gold,35),gold)+line('M116 32H134',gold,3))+
    line('M112 96Q122 106 112 116M124 89Q139 106 124 123M136 83Q156 106 136 129',mint,3.2)+
    dot(100,106,4,coral)],
  ['aesthetic-reward',/审美.*reward|书生.*妙析/i,()=>
    line('M90 22V114M62 114H118M36 44H144',ink,3.5)+dot(90,22,5,gold)+
    line('M36 44L22 78H50ZM144 44L130 78H158Z',blue,2.2)+
    rect(18,78,36,24,5,wash(violet,28),violet)+dot(36,90,6,paper,violet)+
    rect(126,78,36,24,5,wash(gold,35),gold)+glint(144,90,gold)],
  ['coding-3d-survey',/3D\s*Coding.*综述|(?<![\d.,])(\d{2,3})\s*页.*综述/i,()=>
    path('M20 30Q54 20 90 32Q126 20 160 30V114Q126 104 90 116Q54 104 20 114Z',wash(blue,14),blue)+
    line('M90 32V116',blue,2.6)+
    cube(35,58,violet)+
    line('M106 50H144M106 66H140M106 82H132',ink,3)+
    dot(142,96,16,paper,mint)+line('M134 96L140 102L151 90',mint,3.2)],
  ['wetlab-silo',/湿实验|设备协议不通/,()=>
    path('M28 24H54V34H48V64L68 106Q71 114 61 114H21Q11 114 14 106L34 64V34H28Z',wash(mint,24),mint)+
    line('M22 86H60',mint,2.6)+
    rect(104,24,56,36,6,wash(blue,20),blue)+line('M116 42H148',blue,3)+
    rect(104,76,56,36,6,wash(violet,20),violet)+line('M116 94H148',violet,3)+
    dotted('M62 56H102M66 94H102',coral)+line('M78 48L90 64M90 48L78 64M78 86L90 102M90 86L78 102',coral,3)],
  ['embodied-loop',/具身.*?(?<![\d.,])(\d{2,3})\s*ms|KV\s*Cache\s*重算/i,ms=>
    dot(68,68,44,wash(blue,10),blue)+
    line('M68 24A44 44 0 0 1 112 68',mint,4.5)+line('M112 68A44 44 0 0 1 68 112',coral,4.5)+
    rect(50,52,36,32,6,paper,violet)+line('M58 63H78M58 73H72',violet,3)+
    (ms?plate(128,104,ms+' ms',gold,90):plate(128,104,'KV',gold,64))+glint(134,34,mint)],
  ['audio-edm',/哼唱.*电音|ACE\s*Music|流式出歌/i,()=>
    rect(16,24,148,92,9,wash(violet,12),violet)+
    [12,26,18,34,24,38,20,30,14].map((h,i)=>line(`M${30+i*11} ${84-h}v${h}`,i%3===0?mint:i%3===1?blue:coral,5)).join('')+
    line('M136 88V40L154 34V78',gold,4)+dot(129,89,8,gold)+dot(147,79,8,gold)],
  ['mesh-4k',/Seed3D|4K\s*几何|8K\s*纹理|3D.*(?:绑骨|捏脸|展馆)|千里江山图|Blender|初音.*展馆|圆明园/i,()=>
    path('M22 104L58 46L88 80L116 34L158 104Z',wash(mint,26),mint)+
    line('M58 46L70 104M116 34L104 104M42 74H138',blue,2)+
    cube(68,26,violet)+glint(142,32,gold)+
    [[58,46],[88,80],[116,34],[22,104],[158,104]].map(([x,y])=>dot(x,y,4,gold)).join('')],
  ['rsi-redline',/RSI.*红线|无人自进化|呼吁停训|上调研发风险/i,()=>
    turn(56,70,blue)+dot(56,70,8,violet)+
    line('M102 18V122',coral,5.5)+
    rect(114,44,50,52,8,wash(mint,20),mint)+dot(139,62,9,mint)+line('M124 86Q139 68 154 86',mint,3.5)],
  ['valuation-surge',/营收增\s*(?<![\d.,])(\d+(?:\.\d+)?)\s*倍|估值达?\s*\d|营收低于目标/i,mult=>
    chart()+
    rect(34,86,20,28,3,wash(blue,35),blue)+rect(64,66,20,48,3,wash(violet,35),violet)+
    rect(94,42,20,72,3,wash(mint,40),mint)+rect(124,22,20,92,3,wash(gold,45),gold)+
    line('M36 74L72 52L104 34L138 16',mint,3.5)+
    (mult?plate(122,102,mult+'×',gold,76):glint(146,32,gold))],
  ['book-scan',/购扫.*册书|扫.*书.*训|版权.*败诉|模型权重非侵权|版权与言论/i,()=>
    rect(24,26,70,90,6,wash(blue,18),blue)+line('M36 26V116M48 48H82M48 64H78M48 80H72',blue,3)+
    line('M16 70H104',mint,4.5)+
    arrow(118,70,gold)+
    repeat(3,i=>dot(146,38+i*32,11,wash(violet,32),violet))+line('M146 49V59M146 81V91',violet,3)],
  ['video-timeline',/(?:Kling|可灵).*?直出\s*(?<![\d.,])(\d{2,3})\s*秒|直出\s*(?<![\d.,])(\d{2,3})\s*秒|生成\s*(?<![\d.,])(\d{2,3})\s*秒动画|Kling|可灵/i,(s1,s2,s3)=>{
    const sec=s1||s2||s3;
    return rect(16,24,148,68,8,wash(blue,12),blue)+
    repeat(6,i=>rect(24+i*22,30,14,8,2,blue,'none'))+
    path('M76 46L106 60L76 74Z',gold,gold)+
    rect(16,100,148,20,6,wash(violet,18),violet)+
    rect(24,104,44,12,3,mint,mint)+rect(74,104,52,12,3,violet,violet)+line('M112 94V126',coral,3.5)+
    (sec?plate(134,58,sec+'s',gold,62):'');
  }],
  ['coding-agent',/开源编码\s*Agent|Sakana.*编码|Fugu\s*Max|codex-run-mcp|监督\s*Codex/i,()=>
    pane()+line('M48 62L34 76L48 90M74 62L88 76L74 90M66 58L56 94',blue,4)+
    turn(126,82,mint)+line('M116 82L123 89L138 73',mint,4)+glint(146,26,gold)],
  ['kl-zero',/\bKL0\b|训推偏差/i,()=>
    line('M18 70C40 24 68 116 92 70S140 24 162 70',blue,5.5)+
    dotted('M18 70C40 24 68 116 92 70S140 24 162 70',mint)+
    plate(90,108,'KL = 0',mint,92)],
  ['cluster-decode',/昇腾.*(?:解码|超节点|吞吐|发货)|(?<![\d.,])(\d{2,3})\s*卡.*昇腾|64\s*卡|RedRSI-Serve|Vera\s*Rubin/i,cards=>
    repeat(6,i=>rect(20+(i%3)*46,22+Math.floor(i/3)*44,36,34,5,wash(i%2?blue:mint,28),i%2?blue:mint))+
    line('M56 39H66M102 39H112M56 83H66M102 83H112M38 56V66M84 56V66M130 56V66',gold,3.5)+
    (cards?plate(90,114,cards+'×',gold,72):glint(156,22,gold))],
  ['bench-slap',/打脸|刷榜|大Bench理论|PSIVal|九项横评|Roll-JEPA.*泼冷水/i,()=>
    chart()+
    rect(42,28,34,86,4,wash(gold,35),gold)+
    rect(104,76,34,38,4,wash(coral,32),coral)+
    dotted('M76 34Q98 34 114 68',coral)+arrowDown(121,64,coral)],
  ['speed-boost',/Highspeed|提速\s*(?<![\d.,])(\d+(?:\.\d+)?)\s*(?:倍|×)|快\s*(?<![\d.,])(\d{1,2})\s*倍|推速翻倍|吞吐飙/i,(m1,m2)=>
    path('M28 96A62 62 0 1 1 152 96',wash(blue,14),blue,4)+
    line('M112 38A62 62 0 0 1 152 96',mint,5)+
    line('M90 96L134 56',gold,4.5)+dot(90,96,7,ink)+
    line('M22 48H46M16 62H38',mint,3.2)+
    (m1||m2?plate(90,114,(m1||m2)+'×',mint,76):glint(142,30,gold))],
  ['dialect-asr',/方言|\bASR\b|转写模型/i,()=>
    rect(34,26,32,54,16,wash(blue,24),blue)+line('M24 62A26 26 0 0 0 76 62M50 88V108M34 108H66',blue,4)+
    [12,24,18,30,16].map((h,i)=>line(`M${92+i*10} ${62-h}v${2*h}`,i%2?mint:violet,4.5)).join('')+
    plate(122,108,'ASR',gold,74)],
  ['disk-overflow',/(?:写盘\s*Bug.*?)?写满\s*(?<![\d.,])(\d{2,4})\s*GB|写盘\s*Bug/i,gb=>
    rect(22,26,136,68,9,wash(blue,14),blue)+
    rect(32,40,116,24,5,wash(coral,38),coral)+rect(32,40,108,24,5,coral,coral)+
    dot(42,78,4,coral)+dot(56,78,4,gold)+line('M74 78H142',ink,3)+
    (gb?plate(90,112,gb+' GB',coral,104):plate(90,112,'FULL',coral,82))],
  ['payout-delay',/拖欠.*款项|Sponsors.*拖欠/i,()=>
    rect(18,30,104,72,9,wash(blue,16),blue)+line('M18 52H122M34 80H78',blue,4)+
    dot(126,86,32,paper,coral)+line('M126 68V86L138 94',coral,4)+label(58,45,'$',20,gold)],
  ['game-honeypot',/藏游戏.*黑客|Tracebit/i,()=>
    path('M48 20Q74 30 98 32V62Q98 98 48 118Q18 98 18 62V32Q34 30 48 20Z',wash(blue,18),blue)+
    path('M78 66Q84 48 104 54H130Q150 48 156 66L162 96Q160 112 144 98L136 90H98L90 98Q74 112 72 96Z',paper,violet)+
    line('M92 74H106M99 67V81',mint,3.5)+dot(134,71,4,coral)+dot(142,79,4,gold)],
  ['auto-rl-world',/自主造题|PA-World|九轮自生成/i,()=>
    dot(90,68,48,wash(violet,10),violet)+
    cube(70,56,mint)+
    line('M42 46Q90 12 138 46L128 46M138 46L134 36',gold,3.5)+
    line('M138 92Q90 124 42 92L52 92M42 92L46 102',blue,3.5)+glint(34,26,gold)],
  ['memory-vault',/memory-persistence|Memory\s*实验|记忆.*持久/i,()=>
    rect(28,22,124,96,10,wash(violet,14),violet)+
    repeat(3,i=>rect(42,36+i*24,96,16,4,i===1?wash(mint,35):paper,i===1?mint:blue))+
    dot(144,34,14,paper,gold)+line('M138 34L142 38L151 29',gold,3)],
  ['gui-vs-cli',/GUI\s*Agent.*CLI|豆包手机|手机端.*XML/i,()=>
    rect(18,20,56,98,9,wash(coral,12),coral)+dot(46,66,14,wash(coral,25),coral)+line('M38 108H54',coral,3)+
    arrow(90,68,gold)+
    rect(104,32,62,74,8,paper,mint)+line('M116 56L128 68L116 80M134 80H154',mint,4)],
  ['moe-surgery',/MoE.*切除|定向切除|躲监管|不被抓|组合红队/i,()=>
    repeat(9,i=>dot(36+(i%3)*54,32+Math.floor(i/3)*38,11,i===4?wash(coral,35):wash(blue,24),i===4?coral:blue))+
    line('M47 32H79M101 32H133M47 108H79M101 108H133M36 43V59M144 43V59',blue,2)+
    line('M79 59L101 81M101 59L79 81',coral,4)],
  ['motion-capture',/动捕|real\s*2\s*sim/i,()=>
    dot(48,30,10,wash(blue,28),blue)+line('M48 40V76L32 108M48 76L64 108M24 56H72',blue,4)+
    [[24,56],[72,56],[48,76],[32,108],[64,108]].map(([x,y])=>dot(x,y,4.5,mint)).join('')+
    arrow(92,68,gold)+
    rect(108,24,54,90,6,wash(violet,14),violet)+dot(135,38,8,paper,violet)+line('M135 46V78L122 104M135 78L148 104M118 58H152',violet,3)],
  ['alien-math',/外星数学|数学稿.*机检/i,()=>
    rect(18,20,144,96,9,wash(blue,12),blue)+
    line('M40 46H74M40 46L60 68L40 90H74',violet,4.5)+
    line('M94 54H138M94 74H126',blue,3.5)+
    dot(138,94,20,paper,mint)+line('M128 94L135 101L149 86',mint,4)+glint(34,30,gold)],
  ['routing-save',/(?:分级路由.*?)?省\s*(?<![\d.,])(\d{2})%|分级路由|单任务仅?\s*\$\d|百万输入\s*1\s*元/i,pct=>
    dot(28,70,12,wash(blue,30),blue)+
    line('M40 66L88 38H126',mint,4)+rect(128,26,34,24,6,wash(mint,30),mint)+
    line('M40 74L88 102H126',violet,3)+rect(128,90,34,24,6,wash(violet,24),violet)+
    (pct?plate(88,70,'-'+pct+'%',gold,82):coins(68,54))],
  ['torrent-weights',/权重\s*BT|做种分裂/i,()=>
    repeat(6,i=>rotate(i*60,90,68,line('M90 68V26',blue,2.6)+dot(90,22,9,wash(i%2?mint:violet,35),i%2?mint:violet)))+
    cube(70,56,gold)],
  ['cyber-emergency',/网攻.*紧急|密钥外泄|链式攻击|别拦查漏/i,()=>
    path('M90 18Q120 30 144 34V66Q144 102 90 124Q36 102 36 66V34Q60 30 90 18Z',wash(coral,16),coral)+
    path('M96 42L74 72H92L84 100L110 66H92Z',gold,gold)+glint(148,26,coral)],
  ['waterless-cooling',/无水散热|Karman/i,()=>
    repeat(5,i=>rect(34+i*18,28,10,82,3,wash(blue,30),blue))+
    line('M16 52Q38 42 62 52T110 52',mint,3.5)+line('M16 84Q38 74 62 84T110 84',mint,3.5)+
    dot(140,84,22,paper,coral)+path('M140 70Q131 82 131 87A9 9 0 0 0 149 87Q149 82 140 70Z',wash(blue,35),blue)+line('M124 100L156 68',coral,3.5)],
  ['retina-ai',/眼底筛查|医疗\s*AI/i,()=>
    path('M18 70Q90 16 162 70Q90 124 18 70Z',wash(blue,14),blue)+
    dot(90,70,26,wash(mint,32),mint)+dot(90,70,10,blue)+
    line('M90 36V44M90 96V104M56 70H64M116 70H124',gold,3.5)],
  ['bot-cleanup',/大肥鱼|处置.*评论/i,()=>
    path('M24 24H156L106 76V116L74 104V76Z',wash(blue,16),blue)+
    dot(64,44,8,coral)+dot(94,38,9,coral)+dot(118,48,7,coral)+
    dot(90,118,6,mint)+line('M74 60H106',gold,3.5)],
  ['sound-wall',/隔音墙|SpaceX/i,()=>
    path('M44 104V52Q44 26 58 20Q72 26 72 52V104Z',wash(blue,24),blue)+line('M44 86L32 104M72 86L84 104',coral,3.5)+
    rect(104,26,14,88,3,wash(gold,40),gold)+
    line('M128 52Q138 70 128 88M140 40Q154 70 140 100',coral,3)+line('M122 36L154 102',mint,3)],
  ['rubik-solve',/魔方|\bFTO\b/i,()=>
    path('M90 18L142 46V98L90 124L38 98V46Z',wash(blue,14),ink)+
    path('M90 18L142 46L90 74L38 46Z',wash(gold,35),ink)+
    path('M38 46L90 74V124L38 98Z',wash(mint,30),ink)+
    path('M142 46L90 74V124L142 98Z',wash(violet,30),ink)+
    line('M64 32L116 60M116 32L64 60M64 60V111M116 60V111',ink,1.8)],
  ['vision-coding',/视觉代码模型|Code as Pixels|多模态生成/i,()=>
    rect(18,24,68,90,8,wash(violet,18),violet)+
    repeat(9,i=>rect(28+(i%3)*18,36+Math.floor(i/3)*22,13,16,2,[mint,blue,gold][i%3],'none'))+
    arrow(96,70,gold)+
    rect(108,32,56,74,8,paper,blue)+line('M124 56L116 68L124 80M146 56L154 68L146 80M138 52L132 84',mint,3.5)],
  ['code-as-action',/PyRUA-Coder|代码.*动作|控双臂/i,()=>
    rect(16,22,74,56,7,wash(blue,14),blue)+line('M36 40L26 50L36 60M64 40L74 50L64 60M54 37L46 63',mint,3.5)+
    dotted('M90 50H122V74',gold)+
    line('M104 114L122 74L148 92M148 92L160 76',violet,5)+dot(122,74,7,gold)+dot(148,92,6,mint)],
  ['gift-equity',/赠股|24\s*亿美元/i,()=>
    rect(34,50,86,66,7,wash(coral,20),coral)+line('M77 50V116M34 76H120',gold,5)+
    path('M77 50C54 24 44 48 77 50C110 48 100 24 77 50Z',wash(gold,40),gold)+
    line('M124 98L140 72L152 80L164 44',mint,4)+glint(156,30,gold)],
  ['rust-fork',/自己造语言|Rust\s*分叉|Rust\s*引擎/i,()=>
    dot(44,70,22,wash(gold,26),gold)+dot(44,70,9,paper,gold)+
    line('M66 70H100M100 70L138 38M100 70L138 102',blue,4.5)+
    dot(146,36,12,wash(mint,35),mint)+dot(146,104,12,wash(violet,35),violet)],
  ['paper-review-reject',/审稿.*拒稿|先投顶会|纯编论文/i,()=>
    rect(30,18,86,104,6,wash(blue,12),blue)+line('M44 40H102M44 56H96M44 72H88M44 88H74',blue,3)+
    rotate(-18,118,82,rect(78,66,80,32,6,paper,coral)+label(118,89,'REVIEW',16,coral))],
  ['world-renderer',/生成式渲染器|逆向渲染|WebGPU|肉鸽/i,()=>
    rect(16,24,148,92,8,wash(blue,10),blue)+line('M90 24V116',gold,3)+
    path('M30 88L54 44L78 88Z',paper,violet)+line('M54 44V88M42 66H66',violet,2)+
    path('M102 88L126 44L150 88Z',wash(mint,42),mint)+glint(142,40,gold)],
  ['omni-embed',/Omni2Vec|WeMM-Embedding-Omni|全模态\s*Embedding/i,()=>
    dot(34,36,12,wash(blue,30),blue)+dot(34,104,12,wash(mint,30),mint)+dot(146,36,12,wash(violet,30),violet)+dot(146,104,12,wash(gold,35),gold)+
    line('M46 42L78 62M46 98L78 78M134 42L102 62M134 98L102 78',blue,2.8)+
    dot(90,70,18,paper,ink)+glint(90,70,gold)],
  ['overload-proxy',/报过载|换节点|虚拟网卡/i,()=>
    rect(18,34,54,72,7,wash(coral,20),coral)+line('M34 56L56 78M56 56L34 78',coral,4)+
    line('M72 48Q92 18 112 48',mint,3.5)+arrow(108,46,mint)+
    rect(108,34,54,72,7,wash(mint,20),mint)+line('M122 70L132 80L148 58',mint,4.5)],
  ['game-catalog',/GameMap|引擎\s*MCP|1725\s*款/i,()=>
    repeat(6,i=>rect(22+(i%3)*48,24+Math.floor(i/3)*48,38,38,6,wash([blue,mint,violet,gold,coral,blue][i],26),[blue,mint,violet,gold,coral,blue][i]))+
    dot(90,70,14,paper,ink)+glint(90,70,gold)],
  ['latent-vs-token',/连续潜空间.*离散\s*Token|去噪锚点/i,()=>
    rect(14,22,68,94,8,wash(violet,14),violet)+
    line('M22 86C34 36 52 104 74 44',violet,3.8)+dotted('M22 92C38 48 56 112 76 58',coral)+
    line('M90 18V122',gold,2.5)+
    rect(98,22,68,94,8,wash(mint,14),mint)+
    repeat(6,i=>rect(108+(i%2)*26,34+Math.floor(i/2)*26,20,18,4,i%2?wash(mint,40):wash(blue,30),i%2?mint:blue))+
    dot(118,43,4,gold)+dot(144,69,4,gold)+dot(118,95,4,gold)],
  ['fake-paper-audit',/(?:AI\s*速成.*?论文.*?)?脚本揪出\s*(?<![\d.,])(\d{2,3})\s*个公式点|AI\s*速成.*论文/i,pts=>
    rect(18,18,104,96,6,wash(blue,12),blue)+
    line('M30 94L50 78L70 62L90 46L110 30',coral,3)+
    [[30,94],[50,78],[70,62],[90,46],[110,30]].map(([x,y])=>dot(x,y,4.5,coral)).join('')+
    dot(126,84,28,paper,mint)+line('M146 104L162 120',mint,5)+
    (pts?plate(126,84,pts+' pts',coral,76):label(126,91,'1e-7',15,coral))],
  ['jepa-papers',/PEIRA.*SADL|JEPA\s*文献/i,()=>
    rect(16,22,68,92,7,wash(blue,16),blue)+dot(50,64,20,wash(mint,30),mint)+dot(50,64,6,paper,mint)+
    rect(96,22,68,92,7,wash(violet,16),violet)+dot(130,64,20,wash(gold,35),gold)+dot(130,64,6,paper,gold)+
    line('M74 64H106',ink,3)+glint(90,34,gold)],
  ['humanize-paper',/(?:humanize-ml-paper.*?)?检出降至\s*(?<![\d.,])(\d{1,2})%|humanize-ml-paper/i,pct=>
    rect(18,20,76,98,6,wash(blue,14),blue)+line('M30 42H78M30 58H72M30 74H82M30 90H62',blue,3.2)+
    line('M110 34L148 92',mint,4.5)+arrowDown(148,88,mint)+
    dot(110,34,7,coral)+dot(148,92,7,mint)+
    (pct?plate(132,110,pct+'%',mint,72):plate(132,110,'OK',mint,64))],
  ['kyc-proxy',/频弹\s*KYC|静态\s*IP\s*防封/i,()=>
    rect(16,24,84,64,8,wash(coral,15),coral)+dot(40,54,11,wash(coral,30),coral)+line('M58 46H88M58 60H82',coral,3.2)+
    path('M108 54Q132 62 156 64V90Q156 116 132 126Q108 116 108 90V64Q120 62 132 54Z',paper,mint)+
    line('M122 89L129 96L143 80',mint,4)+label(58,108,'IP',18,blue)],

  // Dec 15 flagship community & external scenes.
  ['skydive-stream',/(?:OpenAI.*)?Skydive|Freefall|全双工|实时视频控\s*Mac|流式执行/i,()=>
    pane()+
    line('M30 74Q46 56 62 74T94 74',mint,4)+line('M30 88Q46 102 62 88T94 88',violet,3.2)+
    path('M108 54L142 74L124 78L132 96L121 100L113 82L102 92Z',paper,gold)+
    line('M126 30Q154 44 150 74',mint,3.5)+glint(146,28,gold)],
  ['mosaic-decode',/马赛克/,()=>
    rect(16,24,62,92,8,wash(coral,14),coral)+
    repeat(9,i=>rect(24+(i%3)*16,36+Math.floor(i/3)*22,13,16,2,[wash(coral,35),wash(blue,30),wash(violet,30)][i%3],'none'))+
    arrow(90,70,gold)+
    rect(104,24,62,92,8,wash(mint,16),mint)+line('M116 48H154M116 66H148M116 84H152M116 100H138',mint,3.8)],
  ['sens-evolve',/SENS.*?(?:自进化|数学).*?(?<![\d.,])(\d{2}(?:\.\d{1,2})?)%|SENS.*?(?:自进化|数学)/i,pct=>
    dot(64,72,44,wash(blue,10),blue)+
    line('M34 94L54 76L70 82L94 46',mint,4.5)+dot(94,46,6,gold)+
    line('M64 28A44 44 0 0 1 108 72',violet,3.5)+
    (pct?plate(128,104,pct+'%',mint,82):plate(128,104,'RSI',mint,68))+glint(140,34,gold)],
  ['chip-ban',/停供.*芯片|暂停对华交付|L20.*RTX/i,()=>
    chip()+
    dot(126,90,30,paper,coral)+line('M107 71L145 109',coral,5.5)],
  ['gemini-agent-hub',/Gemini\s*智能体|新增\s*Agent\s*页/i,()=>
    pane()+
    path('M72 52Q72 78 98 78Q72 78 72 104Q72 78 46 78Q72 78 72 52Z',wash(violet,45),violet)+
    rect(106,56,42,46,7,paper,mint)+line('M116 74L124 82L139 66',mint,4)+glint(138,32,gold)],
  ['work-quota-merge',/合并\s*Work|共享额度/i,()=>
    rect(16,24,78,60,8,wash(blue,18),blue)+line('M28 46H74M28 62H62',blue,3.2)+
    rect(86,56,78,60,8,wash(mint,20),mint)+line('M102 76L94 86L102 96M126 76L134 86L126 96',mint,3.2)+
    dot(90,70,18,paper,gold)+line('M82 70H98M90 62V78',gold,3.5)],
  ['apple-qwen-cn',/Apple\s*智能|接入千问/i,()=>
    rect(24,20,64,100,11,wash(blue,14),blue)+line('M46 30H66M44 110H68',blue,3)+
    path('M56 50Q56 68 74 68Q56 68 56 86Q56 68 38 68Q56 68 56 50Z',wash(violet,42),violet)+
    rect(108,36,48,68,12,wash(coral,12),coral)+line('M120 70H144',coral,3.5)+line('M114 48L150 92',coral,3)],
  ['mobile-widget',/主屏小组件|后台刷新/i,()=>
    rect(34,14,78,112,12,wash(blue,12),blue)+
    rect(46,30,54,34,7,wash(mint,35),mint)+line('M56 44H86M56 54H76',mint,3)+
    repeat(4,i=>rect(46+(i%2)*29,74+Math.floor(i/2)*22,24,16,4,wash(violet,28),violet))+
    turn(132,52,gold)],
  ['datacenter-cashflow',/负现金流|提前交.*园区/i,()=>
    repeat(3,i=>rect(22+i*36,24+(i%2)*12,28,50-(i%2)*12,4,wash(blue,24),blue))+
    line('M18 82H162',ink,2.5)+
    rect(30,86,26,20,3,wash(coral,30),coral)+rect(70,86,26,32,3,wash(coral,45),coral)+rect(110,86,26,42,3,coral,coral)+
    glint(146,34,gold)],
  ['whatsapp-open',/开放\s*WhatsApp|CMA\s*责令/i,()=>
    path('M22 30H108V88H62L40 106V88H22Z',wash(mint,22),mint)+
    line('M114 48H154M114 70H154M114 92H154',blue,3.5)+
    dot(154,48,8,gold)+dot(154,70,8,violet)+dot(154,92,8,mint)],
  ['video-60s-crown',/PixVerse.*?(?<![\d.,])(\d{2,3})\s*秒|(?<![\d.,])(\d{2,3})\s*秒.*?文生视频榜|PixVerse|文生视频榜/i,(s1,s2)=>{
    const sec=s1||s2;
    return rect(18,34,144,76,8,wash(violet,14),violet)+path('M68 54L98 72L68 90Z',mint,mint)+
    path('M70 28L78 12L90 22L102 12L110 28Z',gold,gold)+
    (sec?plate(130,96,sec+'s',gold,62):glint(142,48,gold));
  }],
  ['supernode-rack',/(?:单柜|深算四号).*?(?<![\d.,])(\d{2,3})\s*卡|(?<![\d.,])(\d{2,3})\s*卡.*超节点|深算四号/i,(c1,c2)=>{
    const cards=c1||c2;
    return rect(46,16,88,108,8,wash(blue,14),blue)+
    repeat(5,i=>rect(56,26+i*18,68,12,3,i%2?wash(mint,35):wash(violet,30),i%2?mint:violet))+
    (cards?plate(132,104,cards+'卡',gold,78):glint(148,26,gold));
  }],
  ['cs-enrollment',/CS\s*招生|经济报告.*失业/i,()=>
    path('M24 38L66 20L108 38L66 56Z',wash(blue,28),blue)+line('M40 46V64Q66 76 92 64V46',blue,3)+
    line('M26 94L62 102L96 116',coral,4)+arrowDown(96,112,coral)+
    line('M112 88H158',mint,4.5)+dot(158,88,5,mint)],
  ['enterprise-share',/企业输出\s*(?<![\d.,])(\d{2})%|头部用量/i,pct=>
    dot(64,70,42,wash(blue,12),blue)+
    path('M64 70V28A42 42 0 1 1 28 92Z',wash(mint,40),mint)+
    (pct?plate(128,102,pct+'%',gold,80):plate(128,102,'8×',gold,70))+
    line('M116 58L134 38L152 46L162 24',violet,3.5)],
  ['self-bias',/隐性护短|自保信号|审稿反差|图灵奖.*weak/i,()=>
    rect(22,22,60,94,8,wash(violet,16),violet)+line('M90 16V124',gold,3)+
    rect(98,22,60,94,8,wash(blue,14),blue)+
    glint(52,56,gold)+line('M38 84H66',violet,3.5)+
    line('M116 56L140 80M140 56L116 80',coral,4)],
  ['weight-edit-004',/改\s*0\.04%|去拒答|Fool's Gold/i,()=>
    repeat(25,i=>dot(34+(i%5)*22,26+Math.floor(i/5)*22,5,i===12?gold:wash(blue,35),i===12?gold:blue))+
    line('M124 22L86 64',coral,3.5)+dot(78,70,15,'none',coral)],
  ['model-coop',/(?:强弱模型协作.*?)?胜路由\s*(?<![\d.,])(\d{1,2})\s*分|强弱模型协作|胜路由/i,pts=>
    dot(48,58,28,wash(violet,22),violet)+dot(126,84,18,wash(mint,30),mint)+
    line('M76 58Q108 58 126 66',gold,3.5)+line('M108 86Q76 92 56 84',blue,3.5)+
    (pts?plate(126,34,'+'+pts,mint,66):glint(126,34,gold))],
  ['pr-flood',/AI\s*代写代码|临时\s*PR|合并率腰斩/i,()=>
    line('M20 34H66M20 68H66M20 102H66',coral,4)+
    path('M66 24L114 54V84L66 114Z',wash(blue,18),blue)+
    line('M114 69H158',mint,4.5)+arrow(152,69,mint)],
  ['pano-jepa',/360°-JEPA|全景视觉/i,()=>
    dot(90,70,46,wash(blue,14),blue)+
    `<ellipse cx="90" cy="70" rx="46" ry="18" stroke="${mint}"/>`+
    `<ellipse cx="90" cy="70" rx="18" ry="46" stroke="${violet}"/>`+
    plate(90,116,'360°',gold,76)],
  ['roboverify-boost',/RoboVerify|拉升.*19/i,()=>
    dot(26,70,9,blue)+
    dotted('M35 70Q84 22 146 36',blue)+dotted('M35 70Q84 48 146 58',blue)+
    line('M35 70Q84 70 146 72',mint,4.5)+dotted('M35 70Q84 96 146 102',coral)+
    dot(150,72,14,paper,mint)+line('M143 72L148 77L158 66',mint,3.5)],
  ['humanoid-wb',/(?:宇树\s*G1|WB-RSI).*?(?<![\d.,])(\d{2})%|宇树\s*G1|WB-RSI|冻结权重/i,pct=>
    dot(64,28,11,wash(blue,28),blue)+rect(48,44,32,36,7,wash(violet,22),violet)+
    line('M28 54H48M80 54H100M56 80V116M72 80V116',blue,4.5)+
    glint(64,62,mint)+(pct?plate(128,96,pct+'%',mint,76):glint(134,34,gold))],
  ['robot-arm-buy',/入门机械臂|LeRobot.*Piper/i,()=>
    rect(16,24,66,92,8,wash(mint,16),mint)+line('M32 98L48 54L68 64',mint,4.5)+dot(48,54,5,gold)+
    rect(98,24,66,92,8,wash(blue,16),blue)+line('M114 98L130 48L152 62',blue,5)+dot(130,48,6,coral)],
  ['rl-sandbox',/RL\s*Env\s*沙箱|沙箱基建|推理轨迹重建/i,()=>
    repeat(4,i=>rect(20+(i%2)*44,24+Math.floor(i/2)*44,34,34,6,wash(i%2?mint:blue,24),i%2?mint:blue))+
    arrow(114,68,gold)+rect(128,36,36,64,7,wash(violet,24),violet)+line('M138 56H154M138 72H154M138 88H148',violet,3)],
  ['arxiv-vanish',/arXiv\s*提交后.*消失|后台.*消失/i,()=>
    dotted('M34 22H106V116H34Z',blue)+line('M48 48H92M48 66H84',wash(blue,55),3)+
    dot(126,86,28,paper,gold)+line('M126 68V86L139 93',gold,4)],
  ['rua-scaffold',/RUA\s*脚手架|HexaShell.*清私货|Show-Harness/i,()=>
    pane()+rect(32,54,38,44,5,wash(coral,22),coral)+line('M42 66L60 84M60 66L42 84',coral,3)+
    arrow(86,76,gold)+rect(104,54,42,44,5,wash(mint,28),mint)+line('M114 76L122 84L137 68',mint,4)],
  ['chat-limit-flag',/频报长度上限|疑遭标号|重连疑遭/i,()=>
    rect(18,32,96,84,8,wash(blue,12),blue)+line('M18 32H114',coral,5.5)+
    line('M32 58H96M32 76H84M32 94H68',blue,3)+
    turn(134,82,coral)+glint(134,30,gold)],
  ['sadl-geometry',/\bSADL\b|供需几何/i,()=>
    path('M90 18L148 56L126 116H54L32 56Z',wash(violet,16),violet)+
    line('M90 18V116M32 56H148M54 116L148 56M126 116L32 56',blue,2)+
    dot(90,68,9,gold)],

  // Dec 16-17 flagship community & external scenes.
  ['pi-action-model',/π[₁1]|动作原生(?:预训练)?模型|动作模型\s*π/i,()=>
    rect(18,22,74,94,9,wash(violet,16),violet)+label(55,78,'π₁',34,violet)+
    arrow(102,68,gold)+
    line('M114 108L128 60L154 74L162 56',mint,5)+dot(128,60,7,gold)+dot(154,74,6,mint)],
  ['stock-limit-up',/概念股一字板|概念板块涨\s*(?<![\d.,])(\d{1,2})%|买保本理财|股灾/i,pct=>
    chart()+
    line('M28 96L58 84L86 64L114 34H154',coral,5)+
    dot(114,34,6,gold)+dot(154,34,6,coral)+(pct?plate(120,98,'+'+pct+'%',coral,72):glint(142,20,gold))],
  ['paper-fee',/收\s*(?<![\d.,])(\d{1,3})\s*(?:美元|刀).*投稿|投稿.*收\s*(?<![\d.,])(\d{1,3})\s*(?:美元|刀)|投稿费|投稿收费/i,(p1,p2)=>{
    const fee=p1||p2;
    return rect(22,18,86,102,6,wash(blue,14),blue)+line('M36 42H94M36 58H88M36 74H76',blue,3)+
    (fee?plate(122,94,'$'+fee,gold,78):plate(122,94,'FEE',gold,74))+glint(142,32,coral);
  }],
  ['dag-dream-code',/\bDAG\b.*(?:扩散|Diffusion|写码|构想|梦想家)/i,()=>
    dot(48,68,34,wash(violet,18),violet)+glint(48,68,gold)+
    arrow(90,68,gold)+
    rect(104,30,60,76,8,wash(mint,16),mint)+line('M124 56L114 68L124 80M144 56L154 68L144 80M137 52L131 84',mint,3.5)],
  ['iclr-decisions',/ICLR\s*2027|112\s*(?:分)?(?:录用|问号图)|一稿三投/i,()=>
    rect(18,20,92,98,7,wash(blue,12),blue)+line('M32 42H96M32 58H88M32 74H74',blue,3)+
    dot(132,54,24,paper,mint)+line('M120 54L128 62L144 45',mint,4.5)+
    dot(132,102,20,paper,coral)+label(132,110,'?',24,coral)],
  ['mhs-hardware',/\bMHS\b|控硬件|直连硬件|直连实验仪器/i,()=>
    chip()+
    line('M22 68H50M130 68H158',mint,4.5)+dot(22,68,8,gold)+dot(158,68,8,mint)+
    plate(90,116,'MHS',violet,76)],
  ['titanium-cyber',/Titanium|挖百余零日|专攻网安/i,()=>
    path('M90 16Q126 28 150 34V68Q150 106 90 126Q30 106 30 68V34Q54 28 90 16Z',wash(violet,18),violet)+
    dot(90,66,18,paper,mint)+line('M80 66L87 73L101 58',mint,4)+glint(148,24,gold)],
  ['lawsuit-halt',/四州起诉|停研禁令/i,()=>
    line('M30 112H112',ink,5)+
    rotate(-28,76,66,rect(46,42,60,26,5,wash(coral,28),coral)+line('M76 68V108',ink,5))+
    dot(136,84,24,paper,coral)+line('M122 84H150',coral,5)],
  ['decision-router',/Decision\s*2|决策模型.*提速|决策模型\s*81\s*分/i,()=>
    dot(34,70,16,wash(blue,28),blue)+
    line('M50 64L104 34H142',mint,4)+line('M50 70H142',gold,4)+line('M50 76L104 106H142',violet,4)+
    dot(148,34,9,mint)+dot(148,70,11,gold)+dot(148,106,9,violet)],
  ['seedance-arr',/Seedance|ARR\s*破\s*(?<![\d.,])(\d{2,3})\s*亿/i,arr=>
    rect(16,22,86,74,8,wash(violet,16),violet)+path('M48 44L76 59L48 74Z',mint,mint)+
    line('M108 98L128 66L142 74L162 32',gold,4.5)+
    (arr?plate(122,110,arr+'亿',gold,82):glint(156,28,gold))],
  ['lyria-music',/Lyria\s*4|曲式.*分轨/i,()=>
    repeat(3,i=>rect(18,24+i*32,144,24,5,wash([blue,mint,violet][i],16),[blue,mint,violet][i])+
      line(`M32 ${36+i*32}Q54 ${28+i*32} 76 ${36+i*32}T120 ${36+i*32}`,[blue,mint,violet][i],3))+
    dot(142,36,7,gold)+dot(142,68,7,mint)+dot(142,100,7,coral)],
  ['jalapeno-asic',/Jalapeño|能效\s*(?<![\d.,])(\d{1,2})\s*倍/i,mult=>
    chip()+path('M90 42Q106 58 98 78Q90 92 80 78Q74 62 90 42Z',coral,coral)+
    (mult?plate(130,110,mult+'×',gold,72):glint(144,28,gold))],
  ['agent-bureaucracy',/4\.3\s*万智能体|官僚内耗/i,()=>
    repeat(6,i=>rect(22+(i%3)*48,22+Math.floor(i/3)*48,38,34,6,wash(i%2?blue:violet,22),i%2?blue:violet))+
    line('M60 39H70M108 39H118M60 87H70M108 87H118M89 56V70',coral,3)+
    dot(89,63,9,paper,gold)],
  ['nemotron-fast',/Nemotron.*?(?<![\d.,])(\d{2,3})\s*毫秒|Nemotron.*决策/i,ms=>
    rect(22,26,84,84,9,wash(mint,16),mint)+line('M42 68L58 84L86 48',mint,5)+
    (ms?plate(126,96,ms+'ms',gold,82):plate(126,96,'8B',gold,68))+glint(140,34,mint)],
  ['weird-machine',/怪机编程|攻破\s*NGINX/i,()=>
    pane()+line('M36 62L48 74L36 86M56 86H74',mint,3.5)+
    path('M112 52L134 74L112 96L90 74Z',wash(coral,32),coral)+dot(112,74,5,gold)],
  ['ctf-crown',/黑客夺冠|复测.*黑客/i,()=>
    path('M28 32H112V94H28Z',wash(blue,14),blue)+line('M42 56L54 68L42 80M62 80H82',mint,3.5)+
    path('M108 42L116 22L128 34L140 22L148 42Z',gold,gold)+dot(128,84,22,paper,violet)+label(128,91,'#1',18,violet)],
  ['agent-worm',/自复制蠕虫|AI-Hulud/i,()=>
    line('M22 76C38 40 58 106 78 68S118 36 146 72',coral,6)+dot(148,72,9,coral)+
    rect(24,20,44,24,4,wash(blue,20),blue)+rect(112,96,44,24,4,wash(violet,20),violet)],
  ['allstate-outage',/Allstate|大规模宕机/i,()=>
    repeat(3,i=>rect(22,22+i*32,102,24,5,wash(coral,16),coral)+dot(36,34+i*32,4,coral))+
    path('M140 36L118 72H136L126 108L158 64H138Z',gold,gold)],
  ['open-source-letter',/联署致国会|保护开源模型|反对实名追踪/i,()=>
    rect(24,18,92,104,6,wash(blue,14),blue)+line('M38 40H102M38 56H96M38 72H86M38 92Q54 84 70 94T100 90',blue,3)+
    dot(132,90,24,paper,mint)+line('M120 90L128 98L144 82',mint,4)],
  ['crawler-bot-report',/Cloudflare\s*年报|爬虫超人类/i,()=>
    rect(18,28,62,82,8,wash(coral,16),coral)+dot(49,58,12,paper,coral)+line('M36 92H62',coral,3.5)+
    rect(100,48,62,62,8,wash(blue,16),blue)+dot(131,68,9,blue)+line('M116 96Q131 80 146 96',blue,3)+
    line('M18 118H162',ink,2.5)],
  ['credit-pushback',/扩信贷|银行抵制/i,()=>
    path('M24 44L78 20L132 44Z',wash(blue,20),blue)+rect(32,48,92,62,5,wash(blue,12),blue)+
    dot(134,88,26,paper,coral)+line('M120 74L148 102M148 74L120 102',coral,4.5)],
  ['circular-loan',/循环融资|157\s*亿美元贷款/i,()=>
    coins(20,56)+line('M76 58Q108 26 140 58',coral,4)+arrow(136,56,coral)+
    line('M140 84Q108 116 76 84',gold,4)+rotate(180,80,86,arrow(80,86,gold))+
    rect(126,52,38,38,7,wash(blue,22),blue)],
  ['openpilot-car',/openpilot\s*1\.0|转向与加减速/i,()=>
    dot(90,70,46,wash(blue,12),blue)+dot(90,70,12,wash(gold,40),gold)+
    line('M46 70H78M102 70H134M90 82V114',ink,4.5)+glint(142,28,mint)],
  ['ai-off-switch',/生成式\s*AI\s*关闭开关|关闭开关|关搜索\s*AI/i,()=>
    rect(24,42,132,56,28,wash(coral,16),coral)+
    dot(54,70,22,paper,coral)+label(112,78,'OFF',20,coral)],
  ['mopd-experts',/28\s*专家|MOPD\s*融合|分训再.*融合/i,()=>
    repeat(4,i=>dot(34,26+i*28,10,wash([blue,mint,violet,gold][i],35),[blue,mint,violet,gold][i])+line(`M44 ${26+i*28}L112 68`,blue,2.2))+
    dot(128,68,26,wash(mint,24),mint)+label(128,75,'M4',18,ink)],
  ['mac-agent-free',/Mac\s*版\s*Gemini|电脑操控|接管苹果原生应用/i,()=>
    rect(20,22,140,86,9,wash(blue,12),blue)+line('M66 108V120M114 108V120M52 120H128',blue,3.5)+
    path('M76 42Q76 66 100 66Q76 66 76 90Q76 66 52 66Q76 66 76 42Z',wash(violet,42),violet)+
    path('M112 62L138 78L124 81L130 95L122 98L116 84L108 92Z',paper,mint)],
  ['nyt-license',/纽约时报|AI\s*内容授权/i,()=>
    rect(18,22,74,94,6,wash(blue,14),blue)+line('M30 42H80M30 58H76M30 74H68M30 90H56',ink,3)+
    dot(128,48,20,paper,mint)+line('M118 48L125 55L139 40',mint,4)+
    dot(128,96,20,paper,coral)+line('M120 88L136 104M136 88L120 104',coral,3.5)],
  ['mistral-open',/Mistral.*5\s*代|Flash\s*40\s*分/i,()=>
    repeat(5,i=>rect(26+i*24,84-i*14,18,32+i*14,4,wash([blue,mint,gold,coral,violet][i],36),[blue,mint,violet,gold,coral][i%5]))+
    glint(142,26,gold)],
  ['ftc-settlement',/FTC\s*和解|10\s*亿美元与\s*FTC/i,()=>
    line('M90 22V114M62 114H118M34 46H146',blue,3.5)+
    rect(20,76,36,24,5,wash(gold,35),gold)+rect(124,76,36,24,5,wash(mint,30),mint)+
    line('M38 46L38 76M142 46L142 76',blue,2.4)+plate(90,104,'FTC',violet,72)],
  ['annas-farewell',/Anna[’']s\s*Archive|发告别信|锁服停运/i,()=>
    rect(26,22,128,92,8,wash(blue,10),blue)+
    line('M44 48H136M44 68H112',wash(blue,45),3)+
    line('M70 84V70A20 20 0 0 1 110 70V84',coral,4)+rect(62,82,56,36,6,paper,coral)+dot(90,100,5,coral)],
  ['hydra-research',/Hydra\s*1|321B\s*研究模型/i,()=>
    dot(90,94,18,wash(violet,28),violet)+
    line('M78 80L46 42M90 76V34M102 80L134 42',blue,3.5)+
    dot(44,38,13,wash(mint,35),mint)+dot(90,30,13,wash(gold,40),gold)+dot(136,38,13,wash(coral,35),coral)],
  ['cyera-funding',/Cyera|AI\s*安全商.*融资/i,()=>
    path('M58 20Q84 30 104 34V66Q104 100 58 118Q18 100 18 66V34Q38 30 58 20Z',wash(mint,18),mint)+
    coins(108,68)+line('M46 66L54 74L70 56',mint,4)+glint(142,30,gold)],
  ['ma-acquire',/收购\s*Cline/i,()=>
    rect(18,36,56,66,8,wash(blue,20),blue)+rect(106,36,56,66,8,wash(mint,22),mint)+
    line('M74 69H106',gold,4)+dot(90,69,14,paper,gold)+line('M83 69H97M90 62V76',gold,3)],
  ['double-acquire',/收购\s*Zellic|连买两家/i,()=>
    rect(60,20,60,42,8,wash(violet,22),violet)+
    line('M90 62V82M48 82H132M48 82V94M132 82V94',gold,3.5)+
    rect(22,94,52,30,6,wash(mint,24),mint)+rect(106,94,52,30,6,wash(blue,24),blue)+glint(142,28,gold)],
  ['whistleblower-oath',/宣誓作证|放宽安全线/i,()=>
    rect(26,18,86,104,6,wash(coral,12),coral)+line('M40 44H98M40 62H92M40 80H80',coral,3)+
    dot(134,76,26,paper,gold)+line('M134 58V78',gold,5)+dot(134,89,4,gold)],
  ['hy-image-price',/Hy\s*Image.*?(?<![\d.,])(\d+(?:\.\d+)?)\s*元|Hy\s*Image/i,yuan=>
    rect(18,22,120,86,8,wash(blue,14),blue)+dot(48,48,10,gold)+
    path('M24 100L68 62L92 82L112 68L134 100Z',wash(mint,40),mint)+(yuan?plate(128,104,'¥'+yuan,gold,78):plate(128,104,'2K',gold,64))],
  ['colm-lottery',/COLM\s*2027|抽签(?:入审|送审)|举孝廉/i,()=>
    rect(34,42,112,76,9,wash(violet,16),violet)+line('M60 42H120',gold,5)+
    rotate(-14,90,34,rect(70,14,40,36,4,paper,mint)+label(90,38,'?',20,mint))+
    glint(144,28,gold)],
  ['ecc-crypto',/椭圆曲线密码|密码理论攻击/i,()=>
    line('M18 70H162M50 18V122',wash(blue,45),2)+
    path('M32 70C32 34 64 26 84 48S126 30 154 22M32 70C32 106 64 114 84 92S126 110 154 118','none',violet,3.5)+
    dot(54,40,5,coral)+dot(96,52,5,mint)+dot(134,30,5,gold)+line('M44 37L144 27',coral,2)],
  ['conjecture-code',/41\s*项猜想|混淆代码惹怒/i,()=>
    rect(18,22,74,94,7,wash(violet,14),violet)+label(55,78,'∑',34,violet)+
    rect(100,22,64,94,7,wash(coral,14),coral)+line('M112 46H152M112 62H144M112 78H150M112 94H136',coral,3)+
    dot(90,70,16,paper,mint)+line('M82 70L88 76L98 64',mint,3.5)],
  ['endless-perf',/EndlessPerf|无上限性能榜/i,()=>
    chart()+line('M28 104Q64 98 92 68T154 20',mint,4.5)+glint(154,20,gold)+
    line('M140 20H154V34',mint,3.5)],
  ['smol-swarm',/SmolSwarm|4\s*节点追平\s*16/i,()=>
    repeat(4,i=>dot(36+(i%2)*28,46+Math.floor(i/2)*44,11,wash(mint,35),mint))+
    line('M84 64H104M84 74H104',gold,3.5)+
    repeat(9,i=>dot(118+(i%3)*18,40+Math.floor(i/3)*28,5,wash(blue,30),blue))],
  ['raven-cost',/(?:raven-1|轨评成本).*?1\/(?<![\d.,])(\d{2,4})|raven-1|轨评成本/i,denom=>
    line('M20 70L54 44L90 78L128 38L160 60',blue,3.5)+
    (denom?plate(90,104,'1/'+denom,mint,92):plate(90,104,'EVAL',mint,82))+glint(128,38,gold)],
  ['wealth-agents',/财富\s*AI\s*平台|1\.1\s*万顾问/i,()=>
    path('M24 44L90 18L156 44Z',wash(blue,24),blue)+
    repeat(4,i=>rect(34+i*32,48,16,56,3,wash(gold,30),gold))+
    rect(20,104,140,14,4,wash(blue,24),blue)+glint(148,26,mint)],
  ['blackwell-smuggle',/走私.*Blackwell|12\s*亿美元\s*Blackwell/i,()=>
    cube(32,58,coral)+dotted('M74 68Q104 38 134 68',coral)+cube(122,58,blue)+
    dot(90,98,20,paper,gold)+label(90,106,'!',22,coral)],
  ['dynamic-island-voice',/语音助手.*灵动岛|四音色/i,()=>
    rect(44,14,92,112,14,wash(blue,12),blue)+
    rect(66,24,48,14,7,ink,ink)+
    [10,22,16,28,14,20].map((h,i)=>line(`M${62+i*11} ${76-h}v${2*h}`,i%2?mint:violet,4.5)).join('')],
  ['lip-reading-side',/猜密码读唇语|侧信道玩法|手机号打码/i,()=>
    path('M22 68Q58 34 94 68Q58 102 22 68Z',wash(violet,18),violet)+dot(58,68,12,violet)+
    line('M106 54Q118 68 106 82M118 44Q136 68 118 92',mint,3.5)+
    rect(134,44,30,48,6,wash(coral,20),coral)+dot(149,68,5,coral)],
  ['wechat-cua-lock',/操作微信.*风控|被锁截图|按住转文字/i,()=>
    rect(18,22,94,86,9,wash(mint,14),mint)+line('M32 52H88M32 70H72',mint,3)+
    line('M124 68V52A16 16 0 0 1 156 52V68',coral,4)+rect(112,66,56,44,7,paper,coral)+dot(140,86,5,coral)],
  ['attention-mismatch',/注意力错位|预判用户关注点|最高仅\s*43\.7%/i,()=>
    rect(18,22,74,94,7,wash(blue,14),blue)+line('M30 44H80M30 62H80M30 80H80',wash(blue,45),3)+line('M30 98H80',mint,5)+
    dot(132,70,28,paper,coral)+dot(132,70,12,wash(coral,30),coral)+line('M132 34V106M96 70H168',coral,2)],
  ['reinforce-k',/REINFORCE-K|异步\s*RL|分层\s*MD/i,()=>
    rect(18,24,62,88,7,wash(blue,14),blue)+line('M30 46H68M30 62H62M30 78H66',mint,3.5)+
    line('M80 48H116M80 84H116',gold,3.5)+
    rect(118,32,46,30,6,wash(violet,24),violet)+rect(118,72,46,30,6,wash(mint,24),mint)],
  ['agent-graph',/AgentGraph|跨会话任务图/i,()=>
    dot(34,68,14,wash(blue,28),blue)+dot(90,34,14,wash(mint,28),mint)+dot(90,104,14,wash(violet,28),violet)+dot(146,68,14,wash(gold,35),gold)+
    line('M48 60L76 42M48 76L76 96M104 42L132 60M104 96L132 76M90 48V90',blue,3)],
  ['stream-duo',/StreamDuo|流式视频超\s*8B|SGLive/i,()=>
    rect(18,28,64,82,8,wash(violet,16),violet)+path('M42 54L64 69L42 84Z',violet,violet)+
    line('M82 69H104',gold,4)+
    rect(104,28,60,82,8,wash(mint,16),mint)+line('M116 52H152M116 68H146M116 84H138',mint,3.5)],
  ['anyone-3d',/Anyone3D|单图数字人|3D\s*生成质量/i,()=>
    rect(18,26,56,84,7,wash(blue,16),blue)+dot(46,56,11,blue)+line('M30 88Q46 68 62 88',blue,3)+
    arrow(88,68,gold)+
    dot(132,38,13,wash(violet,30),violet)+line('M132 51V88L116 116M132 88L148 116M110 66H154',mint,4)],
  ['sleep-meme',/好好睡觉|劝睡|大模型公转图|疯狂星期四/i,()=>
    path('M114 34A42 42 0 1 0 114 106A32 32 0 1 1 114 34Z',wash(violet,35),violet)+
    glint(134,36,gold)+glint(148,66,mint)+label(134,98,'Zzz',16,blue)],
  ['ssh-terminal',/原生支持\s*SSH|蒸馏群聊/i,()=>
    pane()+line('M38 66L50 78L38 90M58 90H82',mint,4)+plate(122,78,'SSH',gold,64)],
  ['b200-salary',/私家\s*B200|日薪传到\s*5k|月薪超\s*6\s*万/i,()=>
    chip()+coins(120,66)+glint(142,30,gold)],
  ['lens-bench',/LensBench|单次设计镜头/i,()=>
    dot(90,70,44,wash(blue,14),blue)+dot(90,70,26,wash(violet,28),violet)+dot(90,70,10,mint)+
    line('M18 54L162 86M18 86L162 54',gold,2.5)],
  ...topics,
];

export const SCENE_KEYS = Object.freeze(scenes.map(([kind]) => kind));

export function eventArt(item){
  const title=item.title||'';
  const explicit=item.illustration?scenes.find(([kind])=>kind===item.illustration):null;
  if(explicit){
    const [kind,pattern,render]=explicit;
    const matched=title.match(pattern);
    if(render.length===0||matched){
      const values=matched?matched.slice(1):[];
      return `<svg class="story-art" data-illustration="${kind}" data-event-art="" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140" fill="none" stroke="${blue}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${render(...values)}</svg>`;
    }
  }
  const scene=scenes.find(([,matches])=>matches.test(title));
  if(!scene)return null;
  const [kind,pattern,render]=scene;
  const values=title.match(pattern).slice(1);
  return `<svg class="story-art" data-illustration="${kind}" data-event-art="" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 140" fill="none" stroke="${blue}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${render(...values)}</svg>`;
}
