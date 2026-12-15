import { libraryUrl } from "./library.mjs";
import { agentStart } from './agent-start.mjs';
import { brandHome, brandWordmark, communityLink } from './brand.mjs';
// Writes the "给 Agent 用" page and every machine-readable copy of the site (see agent-docs.mjs).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import {
  AGENTS_PAGE, agentsUrl, dailyMarkdown, dailyMarkdownPath, indexMarkdown, llmsFullTxt, llmsTxt, readerDescription, siteSkill, skillUrl, weeklyMarkdown, weeklyMarkdownPath,
} from './agent-docs.mjs';
import { site } from './site.mjs';
import { esc, favicon, footer, sectionNav, mastheadSections } from './library-render.mjs';
import { headTags, sitemap } from './seo.mjs';
import { weeklyRoute } from './weekly-editions.mjs';
import { readingLinks, readingNotice, libraryQueryGuide } from './agent-reading.mjs';

const readable = page => [page.stories, page.trends, page.papers].some(items => items?.some(entry => typeof entry.text === 'string' && entry.text.trim()));

export function renderAgentsPage({ latest, newsShell, newsBase = '/', prefix = '../', assets = {}, publicBuild = false, feedbackEndpoint = '', dailyHref, weeklyHref }) {
  const asset = file => `${prefix}${file}${assets[file] ? `?v=${assets[file]}` : ''}`;
  const scripts = ["'self'", ...(publicBuild ? ['https://static.cloudflareinsights.com/beacon.min.js'] : [])];
  const connections = [...(publicBuild ? ['https://cloudflareinsights.com'] : []), ...(publicBuild && feedbackEndpoint ? [new URL(feedbackEndpoint).origin] : [])];
  const prompt = `请读取 ${skillUrl} 并检查内容。支持 Skill 时安装为 agenthub，保留已有的本地修改。否则在本次会话按指南使用。请查最新一期 AgentHub 日报，用一条带原文链接的发现验证接入。`;
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">` +
    `<meta name="referrer" content="same-origin"><meta name="agenthub-root" content="${esc(prefix)}">` +
    headTags({ section: 'agents', title: '给 Agent 用 · Agent Hub', url: agentsUrl, llms: `${prefix}llms.txt`,
      description: '让 agent 读 Agent Hub 的日报、周报和资料库，也可以装成 Claude Code 或 Codex 的 skill。' }) +
    `<meta http-equiv="Content-Security-Policy" content="default-src 'self' data:; script-src ${scripts.join(' ')}; style-src 'self'; img-src 'self' data:; connect-src ${connections.join(' ') || "'none'"}; object-src 'none'; base-uri 'none'">` +
    `<link rel="canonical" href="${esc(agentsUrl)}"><link rel="alternate" type="application/json" href="start.json"><title>给 Agent 用 · Agent Hub</title><link rel="icon" href="${favicon}"><script src="${esc(asset('appearance.js'))}"></script>` +
    `<link rel="stylesheet" href="${esc(asset('agents.css'))}">` +
    (newsShell ? `<link rel="stylesheet" href="${esc(asset('news.css'))}">` : assets['library.bundle.css']
      ? `<link rel="stylesheet" href="${esc(asset('library.bundle.css'))}">`
      : `<link rel="stylesheet" href="${esc(asset('weekly.css'))}"><link rel="stylesheet" href="${esc(asset('library.css'))}"><link rel="stylesheet" href="${esc(asset('color-scheme.css'))}"><link rel="stylesheet" href="${esc(asset('community.css'))}"><link rel="stylesheet" href="${esc(asset('skins.css'))}">`) + `</head>` +
    `<body data-page="agents"><a class="skip" href="#content">跳至正文</a><div class="shell">` +
    (newsShell ? `<header class="news-header">${newsShell.newsBar("agents", false, newsBase)}</header>` : `<header class="masthead"><div class="masthead-brand"><div class="masthead-top"><span></span></div><div class="masthead-main">${brandHome}<a class="wordmark" href="${esc(prefix)}" translate="no">${brandWordmark}<span>给 Agent 用</span></a><p class="issue-date"><span class="period">${esc(latest.replaceAll('-', '.'))}</span><small>最新一期日报</small></p>${mastheadSections(prefix, 'agents', { dailyHref, weeklyHref })}${communityLink}</div><img class="skin-art" alt="" hidden><img class="skin-flora" alt="" hidden><div class="skin-note" hidden><span class="skin-label"></span><span class="skin-message"></span></div></div></header>` +
    sectionNav(prefix, 'agents', { dailyHref, weeklyHref })) +
    `<main id="content" class="agent-setup">
      <h1>让你的 Agent 读 AgentHub</h1>
      <p>把这段话发给你的 Agent。安装后，直接问它社区最近在讨论什么。</p>
      <div class="setup-box">
        <p id="install-skill">${esc(prompt)}</p>
        <button type="button" class="copy" data-copy="install-skill" aria-label="复制接入提示词">复制</button>
      </div>
    </main>` +
    (newsShell ? newsShell.newsFooter('content', newsBase) : footer('给 Agent 用', '机器可读的 Markdown 与 JSON 导出。')) +
    `</div><script defer src="${esc(asset('agents.js'))}"></script>` +
    (newsShell ? '' : assets['skins.bundle.js']
      ? `<script defer src="${esc(asset('skins.bundle.js'))}"></script>`
      : `<script defer src="${esc(asset('themes.js'))}"></script><script defer src="${esc(asset('skins.js'))}"></script>`) +
    `<script defer src="${esc(asset('copy.js'))}"></script>` +
    (publicBuild && feedbackEndpoint ? `<script defer src="${esc(asset('views.js'))}" data-endpoint="${esc(feedbackEndpoint)}"></script>` : '') +
    `${publicBuild ? `<script defer src="${esc(asset('analytics.js'))}"></script>` : ''}</body></html>`;
}

export async function writeAgentFiles(out, { data, library, glossary, newsShell, newsBase, publicBuild = false, feedbackEndpoint = '' }) {
  const publish = text => publicBuild ? readingLinks(text) + readingNotice : text;
  const issues = data.digests.filter(issue => issue.pages.some(readable));
  for (const issue of issues) {
    await mkdir(path.join(out, 'daily', issue.date), { recursive: true });
    await writeFile(path.join(out, dailyMarkdownPath(issue.date)), publish(dailyMarkdown(issue)));
    for (const page of issue.pages.filter(readable)) {
      await mkdir(path.join(out, 'daily', issue.date, page.id), { recursive: true });
      await writeFile(path.join(out, dailyMarkdownPath(issue.date, page.id)), publish(dailyMarkdown(issue, page.id)));
    }
  }
  for (const issue of data.weeklies) {
    await mkdir(path.dirname(path.join(out, weeklyMarkdownPath(issue))), { recursive: true });
    await writeFile(path.join(out, weeklyMarkdownPath(issue)), publish(weeklyMarkdown(issue)));
  }
  // The query guide appears once per file: llms.txt places it before the file list, the index after it.
  await writeFile(path.join(out, 'index.md'), publish(indexMarkdown(data, library, glossary) + (publicBuild ? libraryQueryGuide : '')));
  await writeFile(path.join(out, 'llms.txt'), publish(llmsTxt(data, library, glossary, { publicBuild })));
  await writeFile(path.join(out, 'llms-full.txt'), publish(llmsFullTxt(data, library, glossary, 7, { publicBuild })));
  await mkdir(path.join(out, 'agents'), { recursive: true });
  await writeFile(path.join(out, 'agents/start.json'), JSON.stringify(agentStart()) + '\n');
  const skill = siteSkill({ publicBuild });
  const discovery = path.join(out, '.well-known/skills');
  await mkdir(path.join(discovery, 'agenthub'), { recursive: true });
  for (const file of ['skill.md', 'agents/SKILL.md', '.well-known/skills/agenthub/SKILL.md']) {
    await writeFile(path.join(out, file), skill);
  }
  await writeFile(path.join(discovery, 'index.json'), JSON.stringify({
    skills: [{name:'agenthub', description:readerDescription, files:['SKILL.md']}]
  }) + '\n');
  if (AGENTS_PAGE) await writeAgentsPage(out, { data, library, issues, publicBuild, feedbackEndpoint, newsShell, newsBase });
  const map = sitemap([
    { section: 'home', url: site, lastmod: issues.at(-1).date },
    ...issues.flatMap(issue => issue.pages.filter(readable).map(page => ({ section: 'daily', url: `${site}daily/${issue.date}/${page.id}/`, lastmod: issue.date }))),
    ...data.weeklies.flatMap(issue => issue.pages.map(page => ({ section: 'weekly', url: `${site}${weeklyRoute(issue, page.id)}`, lastmod: issue.end }))),
    { section: 'library', url: libraryUrl, lastmod: library.through },
    { section: 'glossary', url: `${site}glossary/`, lastmod: glossary.through },
    ...(AGENTS_PAGE ? [{ section: 'agents', url: agentsUrl }] : []),
  ]);
  if (map) await writeFile(path.join(out, 'sitemap.xml'), map);
}

async function writeAgentsPage(out, { data, library, issues, publicBuild, feedbackEndpoint = '', newsShell, newsBase }) {
  const assets = {};
  for (const file of ['agents.css', 'agents.js']) {
    const bytes = await readFile(new URL('../site/' + file, import.meta.url));
    await writeFile(path.join(out, file), bytes);
    assets[file] = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  }
  for (const file of ['weekly.css', 'library.css', 'copy.js', 'appearance.js', 'color-scheme.css', 'community.css', ...(publicBuild ? ['analytics.js'] : []), ...(publicBuild && feedbackEndpoint ? ['views.js'] : [])]) {
    assets[file] = createHash('sha256').update(await readFile(path.join(out, file))).digest('hex').slice(0, 16);
  }
  for (const file of ['news.css', 'library.bundle.css', 'skins.bundle.js', 'skins.css', 'themes.js', 'skins.js']) {
    const bytes = await readFile(path.join(out, file)).catch(error => error.code === 'ENOENT' ? null : Promise.reject(error));
    if (bytes) assets[file] = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  }
  const latestWeekly = data.weeklies.at(-1);
  const weeklyPage = 'overview';
  await writeFile(path.join(out, 'agents/index.html'), renderAgentsPage({
    latest: issues.at(-1).date, newsShell, newsBase, assets, publicBuild, feedbackEndpoint,
    dailyHref: '../', weeklyHref: latestWeekly ? `../${weeklyRoute(latestWeekly, weeklyPage)}` : '../',
  }));
}
