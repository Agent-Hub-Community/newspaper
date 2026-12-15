import { agentStart } from '../lib/agent-start.mjs';
// Serve a local static build and the same search handlers used by the Worker, without external fetches.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, realpath, stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { contentBase, contentAPIBase } from '../lib/agent-reading.mjs';
import { createContentAPI } from '../feedback/content-api.mjs';
import { createLibrarySearch } from '../feedback/library-search.mjs';

const types = {
  html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json',
  txt: 'text/plain', md: 'text/markdown', svg: 'image/svg+xml', xml: 'application/xml', ico: 'image/x-icon',
  webp: 'image/webp', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', avif: 'image/avif',
  woff2: 'font/woff2', woff: 'font/woff', mp4: 'video/mp4', mp3: 'audio/mpeg', pdf: 'application/pdf',
};
const host = '127.0.0.1';

export async function previewAgents(directory, port) {
  const root = await realpath(directory);
  const localFile = async name => {
    const file = await realpath(path.join(root, name));
    if (!file.startsWith(root + path.sep)) throw new Error('Outside build');
    return file;
  };
  const sources = new Map();
  for (const file of ['search/catalog.json', 'library/resources.json']) {
    const verified = await localFile(file);
    if (!(await stat(verified)).isFile()) throw new Error('Expected a site build directory');
    sources.set(contentBase + file, file);
  }
  const fetchLocal = async url => {
    const name = sources.get(url);
    if (!name) throw new Error('Unexpected catalog request');
    return new Response(await readFile(await localFile(name)));
  };
  const content = createContentAPI(fetchLocal), library = createLibrarySearch(fetchLocal);
  const server = createServer(async (req, res) => {
    const fail = code => { res.writeHead(code); res.end(); };
    const authority = host + ':' + server.address().port;
    if (req.headers.host !== authority) return fail(403);
    if (!['GET', 'HEAD'].includes(req.method)) return fail(405);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      if (!req.url.startsWith('/') || req.url.startsWith('//')) return fail(400);
      const url = new URL('http://' + authority + req.url);
      const route = decodeURIComponent(url.pathname);
      if (route.includes('\\') || route.includes('\0') || (route.split('/').some(s => s.startsWith('.')) &&
          !['/.well-known/skills/index.json', '/.well-known/skills/agenthub/SKILL.md'].includes(route))) return fail(404);
      if (route === '/agents/start.json' || route === '/read/agents/start.json') {
        res.writeHead(200, { 'Content-Type':'application/json' });
        return res.end(req.method === 'HEAD' ? undefined : JSON.stringify(agentStart({site:url.origin+'/', api:url.origin})));
      }
      const api = route === '/library/search' ? library : route.startsWith('/content/') ? content : null;
      if (api) {
        const reply = await api(new Request(url, { method: req.method }), { READER_PREVIEW: true });
        // Keep the local catalog same-origin even though the public Worker supports CORS.
        for (const key of ['content-type', 'retry-after']) {
          if (reply.headers.has(key)) res.setHeader(key, reply.headers.get(key));
        }
        res.writeHead(reply.status);
        if (req.method === 'HEAD') return res.end();
        // A local result must lead to the same snapshot, including the revision-pinned detail request.
        const worker = new URL(contentAPIBase).origin + '/';
        const body = await reply.text();
        if (!reply.headers.get('content-type')?.includes('application/json')) return res.end(body);
        return res.end(JSON.stringify(JSON.parse(body), (key, value) =>
          typeof value === 'string' && key.endsWith('_url') && value.startsWith(worker)
            ? url.origin + '/' + value.slice(worker.length) : value));
      }
      const name = route.replace(/^\/read\//, '/');
      const file = await localFile(name.endsWith('/') ? name + 'index.html' : name);
      if (['/skill.md', '/agents/SKILL.md', '/.well-known/skills/agenthub/SKILL.md'].includes(name)) {
        const skill = (await readFile(file, 'utf8')).replaceAll(contentBase, url.origin + '/')
          .replaceAll(new URL(contentAPIBase).origin, url.origin);
        res.writeHead(200, { 'Content-Type':'text/markdown; charset=utf-8' });
        return res.end(req.method === 'HEAD' ? undefined : skill);
      }
      const info = await stat(file);
      if (info.isDirectory()) {
        url.pathname += '/';
        res.writeHead(308, { Location: url.href });
        return res.end();
      }
      if (!info.isFile()) return fail(404);
      const type = types[path.extname(file).slice(1).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Length': info.size,
        'Content-Type': type.startsWith('text/') ? type + '; charset=utf-8' : type });
      if (req.method === 'HEAD') return res.end();
      await pipeline(createReadStream(file), res);
    } catch (error) {
      if (res.headersSent) res.destroy();
      else fail(error instanceof URIError ? 400 : 404);
    }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , directory, rawPort] = process.argv;
  if (!directory || !/^\d{1,5}$/.test(rawPort) || +rawPort > 65535) {
    throw new Error('Usage: node scripts/preview-agents.mjs <build-output> <port>');
  }
  const server = await previewAgents(directory, Number(rawPort));
  console.log(`http://${host}:${server.address().port}/`);
}
