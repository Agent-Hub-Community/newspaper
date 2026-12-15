import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEMANTIC_DIMENSIONS, SEMANTIC_MODEL, packVectors, quantize, embeddingText, textHash } from '../lib/semantic.mjs';
import { checkCoverage } from '../scripts/check-release-coverage.mjs';

function fixture(){
  const entry = { id:'item', title:'Hello' };
  const stored = { model:SEMANTIC_MODEL, dimensions:SEMANTIC_DIMENSIONS,
    vectors:{ item:{hash:textHash(embeddingText(entry)), ...quantize(Array(SEMANTIC_DIMENSIONS).fill(1))} } };
  const week = '2026-12-13';
  const catalog = { entries:[entry], latest:{weekly:{date:week}} };
  const {meta,bin} = packVectors(catalog.entries,stored);
  const reviews = Object.fromEntries(['library','opportunities','glossary'].map(name=>[name,{source:week,published:week}]));
  return {catalog,stored,reviews,meta,bytes:Buffer.from(bin)};
}
test('requires all weekly reviews on disk and in published files',()=>{
  assert.equal(checkCoverage(fixture()).vectors,1);
  for (const name of ['library','opportunities','glossary']) {
    const f=fixture();
    f.reviews[name].published='2026-11-15';
    assert.throws(()=>checkCoverage(f),new RegExp(name));
    f.reviews[name].source='2026-11-15';
    assert.throws(()=>checkCoverage(f),new RegExp(name));
  }
});
test('rejects stale, missing, corrupt and empty vector builds',()=>{
  for (const change of [f=>f.catalog.entries[0].title='Edited', f=>delete f.stored.vectors.item,
    f=>f.bytes[0]^=1, f=>f.meta.ids[0]='wrong', f=>f.catalog.entries=[]]) {
    const f=fixture();change(f);
    assert.throws(()=>checkCoverage(f), /embeddings|vector index/);
  }
});
