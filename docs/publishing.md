# 入库与发布

这篇文档讲审好的日报、周报、资料库、机会和黑话批次怎么在本地预览、正式写入 `data/`、更新 Cloudflare D1 与语义向量，并推送到 GitHub Pages 上线。

前面的微信采集、调模型写稿和审稿校验在 [bot-workflow](https://github.com/Agent-Hub-Community/bot-workflow) 仓库完成；本仓库从 `scratch/` 下已经审好的批次目录接手。

```text
审好的批次目录 ──► 本地预览 ──► 写入 data/ ──► 公开构建与测试
 (scratch/，忽略)                                   │
                                                    ▼
线上核对 ◄── GitHub Pages ◄── GitHub Actions ◄── 推送 main ◄── 登记 D1 赞踩目录、更新语义向量
```

警告：执行入库和 `git push` 会直接把内容发到公开网站上。只推送已经拿到当期发布同意的审核稿。

## 批次目录里读哪些文件

批次目录放在被 `.gitignore` 忽略的 `scratch/` 下（对于走完 `finalize-batch.mjs` 的日报批次，用的是里面的 `final/` 子目录）：

| 栏目 | 入库脚本读取的文件 |
|---|---|
| 群聊日报 | `issues.json`（只含公开读者字段，结构见[数据格式](data-format.md#1-群聊日报dataeditionsdatejson)） |
| 活跃榜 | `activity/snapshot.json`、`activity/avatars/`，以及 `pending` 已清空的 `activity/avatar-review.json` |
| 外部资讯 | 审好的稿件与 `selection.json`，见[外部资讯导入](external-news.md) |
| 周报 | 审好的周报目录：`reader.json` 与 `preview/avatars/` |
| 资料库、机会、黑话 | `scratch/library/`、`scratch/opportunities/`、`scratch/glossary/` 下的候选与审核结果 |

批次目录里的原始输入 `input.json` 和模型初稿 `draft.json` 只留本机对账，不进 `data/`。

## 1. 本地预览

入库前先跑 [`scripts/prepare-preview.mjs`](../scripts/prepare-preview.mjs) 生成与线上路径结构相同的静态预览站：

```sh
B=scratch/day-2026-10-25-run1
E=scratch/external-2026-10-25-run1

node scripts/prepare-preview.mjs --date 2026-10-25 --batch "$B" \
  --external-draft "$E/commented-reviewed.json" --external-selection "$E/selection.json"
```

脚本会用 `--draft`、`--draft-activity`、`--draft-external` 构建 `dist-preview/`，核对生成的页面数据与输入完全一致，再把静态文件拷进 `$B/preview/newspaper/`。接着以 `$B/preview` 为根目录起本地静态服务：

```sh
python3 -m http.server 8780 --bind 127.0.0.1 --directory "$B/preview"
# 浏览器打开 http://127.0.0.1:8780/newspaper/daily/2026-10-25/group-2/
```

预览时不要手改 `dist-preview/data.js`；发现问题回源头改完重新生成。在 320px、390px、768px 和 1440px 宽度下检查各版正文、重点下划线、AI 锐评、资料卡片、讨论弹窗和活跃榜，并跑一遍 `node test/daily-preview.mjs "$B/issues.json"` 确认没有漏进内部字段。

## 2. 写入 `data/`

### 日报与活跃榜

```sh
node scripts/publish-reviewed-batch.mjs "$B"
```

[`scripts/publish-reviewed-batch.mjs`](../scripts/publish-reviewed-batch.mjs) 落盘前会做一轮完整检查：

- `activity/avatar-review.json` 的 `pending` 数组已经清空；
- 周榜、月榜、总榜的截止日都对齐到本批最后一天，当天有版面的每个群都有日榜；
- `issues.json` 只含允许的读者字段，每条都有 AI 锐评、合法的重点下划线和无查询参数的 `https:` 资料链接，且不含证据 ID、微信号或群号。

全部通过后，脚本把刊期写进 `data/editions/<date>.json`，更新 `data/public-activity/`，并清理不再被引用的旧头像。

### 外部资讯与周报

```sh
# 外部资讯：
node scripts/import-external-report.mjs "$E/commented-reviewed.json" "$E/selection.json"

# 周报：
node scripts/import-reviewed-weekly.mjs <审好的周报 reader 目录>
```

### 资料库、机会与黑话（每周随周报更新）

周报必须核对三份数据各自的 `through`，从各自次日逐日补至该周日。缺输入先补采。记录核实范围、新增与合并数、没有新增的依据，不能只改日期。采集候选和私有审查记录只放在 `scratch/`。

1. 资料库：按[资料库审核规范](review/library.md)把审核结果写进 `scratch/library/curated/*.json`，跑 `node scripts/check-library-review.mjs` 确认无遗漏；跑 `node scripts/assemble-library.mjs`，逐张看完 `scratch/library/avatars-pending/` 里的新头像并填好 `avatar-review.json` 后，再跑一次 `assemble-library.mjs`。
2. 机会：按[机会审核规范](review/opportunities.md)写好 `scratch/opportunities/reviewed.json`，跑 `node scripts/assemble-opportunities.mjs`。
3. 黑话：按[黑话审核规范](review/glossary.md)合并新词条，写入 `data/glossary.json`。

## 3. 推送前的四步操作

1. 设置已有的 `FEEDBACK_API_URL`，在入库后运行 `npm run build -- --public`，确保使用本次内容生成的公开目录。
2. 用已配置的 `CLOUDFLARE_ACCOUNT_ID` 和认证执行 `node scripts/embed-catalog.mjs`。只有新条目和正文哈希变化的条目需要计算。随后再运行 `npm run build -- --public`，将本轮向量打包进 `dist/`。不要传入私有聊天数据。若额度不足，停止发布并报告缺口，不自动升级或付费。
3. 执行 `npm test`、`node scripts/check-release-coverage.mjs --dir dist` 和 `node test/build.mjs --public`。三项数据都要覆盖最新周报周日，向量须完整并与公开内容一致。失败时修复后重新构建检查。
4. 获准登记 D1 时，运行 `node scripts/feedback-catalog.mjs dist/data.js scratch/feedback-catalog.sql`。确认所有语句都是 `INSERT OR IGNORE` 后执行 `npx wrangler d1 execute agenthub-feedback --remote --config feedback/wrangler.jsonc --file scratch/feedback-catalog.sql`。

全部通过后，提交本期授权的 `data/` 改动并推送到 `main`。

### 用 `release.mjs` 一条命令跑完

[`scripts/release.mjs`](../scripts/release.mjs) 串联第 2 节的入库、构建、向量、覆盖检查、公开产物测试及可选的 D1 登记。提交前另跑 `npm test`。

```text
入库（日报+榜单 → 外部资讯 → 周报） → 公开构建 → 语义向量 → 再次公开构建
  → npm test → test/build.mjs --public → 生成 D1 SQL → 检查 SQL → 登记 D1
```

```sh
FEEDBACK_API_URL=<反馈 Worker 地址> CLOUDFLARE_ACCOUNT_ID=<账号 ID> WRANGLER_BIN=<wrangler 路径> \
node scripts/release.mjs --daily-batch "$B" \
  --external-draft "$E/commented-reviewed.json" --external-selection "$E/selection.json" \
  [--weekly-reader <审好的周报 reader 目录>] [--sql-out <SQL 路径>] [--skip-d1] [--dry-run]
```

- 三个入库参数都可省略，省略的栏目不入库。`--external-selection` 要与 `--external-draft` 一起给。
- `--sql-out` 默认写到 `<daily-batch>/feedback-catalog.sql`；没给日报批次时写到 `scratch/feedback-catalog.sql`。
- 完整构建需要 `FEEDBACK_API_URL`。只有提供 `CLOUDFLARE_ACCOUNT_ID` 且未指定 `--skip-embed` 时才调用向量服务，跳过计算仍会校验向量。
- `--skip-build` 仅用于多日暂存导入，跳过构建、补算、覆盖检查和 D1。暂存完成后必须用完整流程统一检查才能发布。
- 任何一步失败，脚本立即停止，并打印失败的步骤序号和名称。
- 登记 D1 前，脚本检查 SQL 文件每行都以 `INSERT OR IGNORE INTO` 开头，否则拒绝执行。
- 仅配置了 `WRANGLER_BIN` 且未传 `--skip-d1` 时才生成、核对并执行 D1 登记 SQL。
- `--dry-run` 只打印步骤列表，不执行任何命令。缺少账号或接近额度时可先预检，未通过覆盖检查不得发布。
- 跑完后，脚本按目录汇总 `git status --short` 的改动条数。脚本不提交也不推送；核对汇总里只有本期授权的 `data/` 目录后，再手动提交推送。

### 如果只改了脚本、测试或文档

只改代码或 Markdown 文档同样会触发线上部署，但按理不应改变构建出的网页。推送前可以在改动前后的 commit 上各跑一次 `FEEDBACK_API_URL=... npm run build -- --public`，用 `diff -qr` 确认两份 `dist/` 完全相同。

## 4. 自动部署与线上核对

推送到 `main`（或在 GitHub Actions 页面手动触发 `workflow_dispatch`）后，[`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) 会在 Node.js 22 环境下跑 `npm ci`、`npm test`、公开构建和 `node test/build.mjs --public`，然后把 `dist/` 部署到 GitHub Pages。

部署跑完后：

1. 比对线上首页与本地 `dist/index.html` 里的 `?v=` 资源哈希，或跑 `bot-workflow/skill/scripts/verify-publication.mjs` 逐字节核对 `data.js` 与当期 `issues/<date>.js`。
2. 在浏览器里点开新刊期深链（如 `/newspaper/daily/2026-10-25/group-2/`），看一眼正文、讨论弹窗和活跃榜。
3. 需要时可跑线上巡检脚本：`node test/resources-browser.mjs --production`、`AGENT_HUB_SITE_URL=... node test/ranking-page.mjs`。

## 5. 查看浏览与搜索统计

维护者在本机登录 Wrangler 后，可以拉取 Worker D1 里的统计报表（只写到本地忽略目录，不公开）：

- `node scripts/traffic-report.mjs [--from YYYY-MM-DD --to YYYY-MM-DD]`：每日浏览量、访客数、微信端占比与热门页面；
- `node scripts/search-stats.mjs`：站内搜索与 API 搜索的高频词、零结果词与点击情况；
- `node scripts/agent-read-stats.mjs --json --days 7`：`/read/` 接口的小时级读取统计。
