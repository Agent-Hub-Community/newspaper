// Validate the built files readers actually receive, including row identity and content hashes.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { packVectors } from '../lib/semantic.mjs';

export function checkCoverage({ catalog, reviews, stored, meta, bytes }) {
  const problems = [];
  const week = catalog.latest.weekly?.date;
  for (const [name, { source, published }] of Object.entries(reviews)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(source) || source !== published || (week && source < week)) {
      problems.push(`${name} reviewed through ${source}, built through ${published}, required through ${week || 'initial review'}`);
    }
  }
  const { meta: expected, bin } = packVectors(catalog.entries, stored);
  if (expected.missing) problems.push(`${expected.missing} missing or stale embeddings. Run node scripts/embed-catalog.mjs and rebuild.`);
  if (!catalog.entries.length || new Set(expected.ids).size !== expected.ids.length ||
      Object.entries(expected).some(([k,v]) => JSON.stringify(meta[k]) !== JSON.stringify(v)) ||
      !Buffer.from(bin).equals(bytes) || expected.scales.some((scale,i) => !(scale > 0 && Number.isFinite(scale)) ||
        !bin.subarray(i * expected.dimensions, (i + 1) * expected.dimensions).some(Boolean))) {
    problems.push('Invalid vector index or binary. Rebuild from current data.');
  }
  if (problems.length) throw new Error(problems.join('\n'));
  return { week, reviews, vectors: expected.ids.length };
}

export async function checkRelease(dir) {
  const json = async file => JSON.parse(await readFile(file, 'utf8'));
  const built = file => json(path.join(dir,file));
  const reviews = {};
  for (const [name,file] of Object.entries({library:'library/resources',opportunities:'library/opportunities',glossary:'glossary/glossary'})) {
    const doc = await built(file + '.json');
    reviews[name] = { source:(await json('data/' + name + '.json')).through, published:doc.coverage?.through ?? doc.through };
  }
  return checkCoverage({reviews, catalog:await built('search/catalog.json'), stored:await json('data/semantic-vectors.json'),
    meta:await built('search/vectors.json'), bytes:await readFile(path.join(dir,'search/vectors.bin'))});
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options:{dir:{type:'string',default:'dist'}} });
  console.log(await checkRelease(values.dir));
}
