import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { normalizeWeeklyIssue } from './weekly-editions.mjs';

export async function readWeeklyDraft(directory) {
  const reader = JSON.parse(await readFile(path.join(directory, 'reader.json'), 'utf8'));
  if (!/^\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}$/.test(reader.id)) throw new Error('Invalid weekly ID');
  const avatars = new Map();
  for (const group of reader.rank?.groups || []) for (const leader of group.leaders) {
    if (!leader.avatar) continue;
    if (!/^avatars\/[a-zA-Z0-9-]+\.(jpg|png)$/.test(leader.avatar)) throw new Error('Invalid reviewed avatar');
    const original = leader.avatar;
    leader.avatar = `weekly-assets/${reader.id}/${original}`;
    avatars.set(original, leader.avatar);
  }
  const issue = normalizeWeeklyIssue(reader);
  return { issue, avatars };
}
