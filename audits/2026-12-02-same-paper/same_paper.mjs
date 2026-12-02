// Counts drug-target-disease paths in the public edges file whose two steps cite a common publication.
// Usage: node same_paper.mjs edges.json   (edges.json as served at https://data.pequalnp.com/data/desk/raredx/edges.json)
// A path is a (drug, target, disease) triple joined by a drug-target edge (subject CHEMBL or UNII, object UNIPROT) and a
// target-disease edge (subject UNIPROT, object MONDO or ORPHA); a step's publications are the union over its edges.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const bytes = readFileSync(process.argv[2]); const doc = JSON.parse(bytes.toString('utf8')); const E = doc.edges;
const pre = (x) => String(x).split(':')[0];
const drugTarget = E.filter((e) => ['CHEMBL', 'UNII'].includes(pre(e.subject)) && pre(e.object) === 'UNIPROT');
const targetDisease = E.filter((e) => pre(e.subject) === 'UNIPROT' && ['MONDO', 'ORPHA'].includes(pre(e.object)));
const byTarget = new Map(); for (const e of targetDisease) (byTarget.get(e.subject) ?? byTarget.set(e.subject, []).get(e.subject)).push(e);
const paths = new Map();
for (const a of drugTarget) for (const b of byTarget.get(a.object) ?? []) {
  const k = `${a.subject}|${a.object}|${b.object}`; const p = paths.get(k) ?? { s1: new Set(), s2: new Set() };
  for (const x of a.publications ?? []) p.s1.add(x); for (const x of b.publications ?? []) p.s2.add(x); paths.set(k, p);
}
const shared = [...paths.values()].filter((p) => [...p.s1].some((x) => p.s2.has(x)));
const whollyShared = shared.filter((p) => [...p.s1].every((x) => p.s2.has(x)) || [...p.s2].every((x) => p.s1.has(x)));
console.log(JSON.stringify({ input_sha256: createHash('sha256').update(bytes).digest('hex'), as_of: doc.as_of, edges: E.length, paths: paths.size,
  paths_sharing_a_publication: shared.length, share_percent: Math.round((1000 * shared.length) / paths.size) / 10, paths_with_one_step_resting_only_on_shared_publications: whollyShared.length }, null, 1));
