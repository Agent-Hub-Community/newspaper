// Run from newspaper after editing siteSkill. The sibling public Skills checkout is optional.
import { readFile, writeFile } from 'node:fs/promises';
import { siteSkill } from '../lib/agent-docs.mjs';

const target = new URL('../../skills/skills/agenthub/SKILL.md', import.meta.url);
const skill = siteSkill({ publicBuild: true });
if (await readFile(target, 'utf8') !== skill) {
  if (process.argv[2] !== '--write') throw new Error('Reader Skill differs. Inspect local edits before running with --write.');
  await writeFile(target, skill);
}
