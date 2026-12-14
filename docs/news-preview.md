# 新版日报本地预览

在 newspaper 目录执行。ISSUE 是审核过的日报 JSON 路径，EXTERNAL 是同一期外部资讯审稿目录。不指定附件目录时预览使用独立的 dist-news 目录，服务根路径为 /。

```sh
node build.mjs --draft "$ISSUE" --draft-external "$EXTERNAL/reviewed-final.json" "$EXTERNAL/selection.json" --news
node scripts/preview-agents.mjs dist-news 8175
```

传入 `--attachment-dir "$BATCH"` 后，服务根目录改为 `$BATCH/news-preview`，不会覆盖其他批次。日报工作流的 `daily.mjs finish` 已自动使用此模式。周报可直接加载已组装的周稿，不写正式数据。

```sh
node build.mjs --news --draft-week "$BATCH/reader" --attachment-dir "$BATCH"
node scripts/preview-agents.mjs "$BATCH/news-preview" 8781
```

需要本地附件或活跃度时，在构建命令中加上对应的 `--attachment-dir "$BATCH"` 或 `--draft-activity "$BATCH/activity/snapshot.json"`。没有外部稿时省略 `--draft-external` 和它的两个参数。此模式只用于草稿，不更改线上构建。

- 外部资讯按审稿顺序全部显示。单篇分析写进正文，跨报道观察可用 `trends[].related` 指定归属。例如 `[6,9]` 在第 6 条文末展示，并链接第 9 条。若用 `desk.features[].observations` 指定观察序号（从 1 开始），观察只出现在该专题内。旧数据缺少关联序号时尝试匹配，匹配失败的观察不展示。
- 社区专题和外部资讯在构建时按话题自动生成内联 SVG。外部资讯保留来源或追踪天数，点击插图和标题进入同一篇正文。可用 `node test/news-external-art.mjs` 检查样刊的插图、窄屏排版和跳转。编辑可在 `desk.features[].illustration` 指定 game、handoff、mobile、code、world、grid、paper、cost、server、robot、team、benchmark、event、privacy、model、tools、science 或 discussion。省略时按内容选图，无法判断时用讨论图。头版单独使用大图。
- 复核时对照稿件顺序、观察归属和相关阅读，检查深浅主题及窄屏下的标题、插图、整卡点击与返回位置。12 月 10 日对照样例可用 `node test/news-sections.mjs` 检查。

## 周报与日报共用的阅读页

`lib/news.mjs` 中的 `reader` 负责顶部导航、目录、阅读进度和上一篇、下一篇。日报按群稿分节，周报由 `lib/news-week.mjs` 组织回顾、日期、同期日报和参考资料。只有一个段落入口时省略目录。正文和发言联动共用 `site/news-discussion.js`，时间线按当天首条可用发言定位。没有当天发言时不生成讨论入口。

11 月 30 日至 12 月 6 日样刊的标题修订由 `lib/news-week-titles.mjs` 按原题摘要匹配，仅用于本地预览。后续稿件使用当期审核标题。启动本地服务后用 `node test/news-week.mjs` 检查从追踪专题进入某一天、打开原话、返回目录和切换群组的流程。

## 社区专题排序

日报、周报共用 `planFront`。编辑选定和达到聚集条件的头条单独展示，不重复出现在专题列表。“推荐”和正文的前后篇按同一顺序。“最热”只改变列表，按群浏览保留每个群的原稿和顺序。切换视图后从文章返回，恢复之前的选择。

`lib/news-rank.mjs` 将信息价值、讨论热度、跨群覆盖、持续时间和社区独特性分别按 30%、25%、20%、15%、10% 加权。资料、引用、群内稿序、实测和原创表述都是估计信号，需在出稿时复核。热度按收录发言量和参与人数分别占 45%、55%，两者均采用对数缩放，在 100 条和 20 人处饱和。参与人数分群统计，跨群可能重复。缺少跨天或跨群证据时对应分量为零。各视图按同排两篇平均分相对可见均分的差异调整字号与摘要，不截断条数。

优先使用日报已有的专题编排。自动归并由 `lib/news-events.mjs` 识别同一期中不同群共同引用的论文、仓库、文章或明确项目。核对归并是否确属同一事件，尤其注意同一资源被不同综述引用的情况。每篇原稿保留独立链接和讨论。用 `node test/news-order.mjs` 验证两种刊期的排序、筛选、返回和多群讨论。

## 头版与频道

两种刊期都由 `lib/news.mjs` 的 `front` 输出头条、专题、按群浏览和外部资讯。头条主文不再占用专题卡片，按群浏览仍含全部群稿。日期链接保留原文章和时间线锚点。专题卡片优先展示单句摘录，完整稿件在阅读页。

`lib/news-channels.mjs` 同时生成日报和周报频道。周报使用 `/weeks/channel/`，日期参数对应当期结束日。周报归档入口为 `/weeks/archive/`。旧版日期、群组和头条链接仍可访问。

## 动态头条

新版预览保留当期编辑指定的头条，随后由 `lib/news-leads.mjs` 按聚集程度补充。先使用群稿编辑已合并的专题，或依靠同一论文标识、同一项目仓库识别跨群讨论。周报另外读取时间线中的独立日期。仅有相同关键词不合并。

头条自动入选的规则为 `max(1.4 × (群数 − 1), 进展日期数 − 1) × log2(1 + 发言数)`。至少 10 条发言且得分达到 10 才自动入选。发言数使用稿件中可用的统计或收录消息，不能代表完整群聊热度。规则没有条数上限，也不补足最低条数。未匹配的内容仍保留在专题和群组列表。可用 `node test/news-rail.mjs` 检查本地样刊的多头条导航。

## 专题插图

日报和周报共用 `lib/news-art.mjs`。有明确的人工指定时优先使用指定图案。否则先由 `lib/news-scenes.mjs` 匹配标题中的事件和动作，例如同为物理评测时区分征集题目与招募合作者，再按主题选用通用插图。图中的延迟、价格、样本量、成功率和排名相关系数使用受限的数字匹配，不从群聊原文取数。插画中的线条和轨迹为示意，不应当作实际数据点。核对标题与单位后，在深浅色及手机宽度检查图形和数字。新增规则须用不同数值的反例检查，避免沿用旧值。

## 版面宽度和目录

总览在 1250 像素及以上使用左侧目录，较窄时切换为吸顶横栏。头条按实际按钮宽度分页，字体加载和窗口缩放后重算，保留当前选项。用 `node test/news-directory.mjs` 验证两种刊期下的分页、板块定位和回到顶部。正文上限为 900 像素，目录与原始讨论展开后的布局用 `node test/news-toc.mjs` 检查。

## Agent 接入

使用上面的 Node 服务。/agents/ 只提供一段可复制的接入提示词，Agent 从 agents/start.json 自动发现查询方式，无需打开资料库或解析 HTML。静态服务器只能读取文件，没有查询处理器。本地服务绑定 127.0.0.1，读取同批构建的目录和资料，不调用线上语义模型或记录检索。只把生成的站点目录交给预览服务，不要传原始批次目录。

按问题查询 /content/search，沿 detail_url 取单篇，或将同一版本下的完整 id 用英文逗号连接，传给 /content/items 的 ids 参数，检查 missing_ids。接口不可用时先读 agents/manifest.json，按 latest.daily.path 或 latest.weekly.path 读取单期，再选 items 中的 markdown 或 json。所有相对路径从站点根解析。清单的 coverage 是各内容类型实际收录记录的日期范围，不保证每天都有内容。

- 按关键词查询可加 view=compact 和 facets=1。统计覆盖整个匹配集，翻页用 next_url，版本失效则重新查询。资料分享按 from、to、group 联合过滤，查看 matched_shared 核对日期和群。
- /content/edition?view=linked 可取单篇标识、详情和网页地址。web_url 直达网页，旧数据用 url。搜索范围不含微信群原始消息。
- 资料库详情用 /library/?item=资料ID，保留原来的锚点地址。栏目与关键词筛选可叠加。
- 验收执行 node test/agent-guide.mjs 构建目录，再执行 node test/library-reader.mjs。
