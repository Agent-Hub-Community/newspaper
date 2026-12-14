import { mkdir, copyFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readWeeklyDraft } from '../lib/reviewed-weekly.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2];
if (!source) throw new Error('Usage: node scripts/import-reviewed-weekly.mjs <reviewed reader directory>');
const directory = path.resolve(source);
const { issue, avatars } = await readWeeklyDraft(directory);
await mkdir(path.join(root, 'data/weekly-editions'), { recursive: true });
for (const [original, file] of avatars) {
  await mkdir(path.dirname(path.join(root, 'data', file)), { recursive: true });
  await copyFile(path.join(directory, 'preview', original), path.join(root, 'data', file));
}
await writeFile(path.join(root, 'data/weekly-editions', `${issue.id}.json`), JSON.stringify(issue, null, 2) + '\n');
console.log(JSON.stringify({ id: issue.id, pages: issue.pages.length, avatars: avatars.size }));
