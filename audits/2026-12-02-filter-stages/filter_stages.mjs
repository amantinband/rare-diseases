// Candidate counts and agreement with a publication-count order, at each eligibility stage that the public edges file alone
// can compute. Counts and statistics only: no drug or disease is printed.
// Usage: node filter_stages.mjs edges.json   (edges.json as served at https://data.pequalnp.com/data/desk/raredx/edges.json)
//
// A chain: a drug-target edge (subject CHEMBL or UNII, object UNIPROT) and a target-disease edge (subject UNIPROT, object
// MONDO or ORPHA) on the same target. A pair (drug, disease) is scored by its best chain.
// Chain score (the draft two-step rule with every study weight 0.2, since the public file carries no study type): each
// step's strength is 1 - 0.8^n for its n distinct papers (at most 8), and the chain score is the product of the two.
// Two publication-count orders, most first: (chain_papers) the distinct papers across all of the pair's chains, which the chain
// score itself grows with, so agreement with it is partly built in; (direct_papers) the distinct papers of any edge in the file
// that joins the drug and the disease directly (drug-disease edges), 0 for most pairs.
// Both orders break ties by the pair's sha256, so the result does not depend on file order.
// Stages:
//   all                every pair with a chain
//   causal_only        the target-disease step is a 'causes' edge (not 'associated_with')
//   signed_coherent    causal, and the drug's direction on the target times the gene's loss or gain agrees with the disease
//   not_already_studied  signed_coherent, minus pairs the same file already joins with a drug-disease 'treats' edge
// Stages that need tables the public file does not carry (approval, rarity, ChEMBL and label known use, mechanism holds)
// are listed as not computable here.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const bytes = readFileSync(process.argv[2]); const doc = JSON.parse(bytes.toString('utf8')); const E = doc.edges;
const pre = (x) => String(x).split(':')[0]; const h = (s) => createHash('sha256').update(s).digest('hex');
const drugTarget = E.filter((e) => ['CHEMBL', 'UNII'].includes(pre(e.subject)) && pre(e.object) === 'UNIPROT');
const targetDisease = E.filter((e) => pre(e.subject) === 'UNIPROT' && ['MONDO', 'ORPHA'].includes(pre(e.object)));
const treats = new Set(E.filter((e) => e.predicate === 'biolink:treats_or_applied_or_studied_to_treat').map((e) => `${e.subject}|${e.object}`));
const direct = new Map(); for (const e of E) if (['CHEMBL', 'UNII'].includes(pre(e.subject)) && ['MONDO', 'ORPHA'].includes(pre(e.object))) { const k = `${e.subject}|${e.object}`; const s = direct.get(k) ?? new Set(); for (const p of e.publications ?? []) s.add(p); direct.set(k, s); }
const group = (es, key) => { const m = new Map(); for (const e of es) { const k = key(e); const g = m.get(k) ?? { papers: new Set(), edges: [] }; for (const p of e.publications ?? []) g.papers.add(p); g.edges.push(e); m.set(k, g); } return m; };
const dtSteps = group(drugTarget, (e) => `${e.subject}|${e.object}`);
const tdSteps = group(targetDisease, (e) => `${e.subject}|${e.object}`);
const byTarget = new Map(); for (const [k, g] of tdSteps) { const [t, x] = k.split('|'); (byTarget.get(t) ?? byTarget.set(t, []).get(t)).push({ x, g }); }
const strength = (n) => 1 - 0.8 ** Math.min(8, n);
const dirOf = (g) => { const v = new Set(g.edges.map((e) => e.qualifiers?.object_direction_qualifier).filter(Boolean)); return v.size === 1 ? (v.has('increased') ? 1 : -1) : 0; };
const signOf = (g) => { const v = new Set(g.edges.map((e) => e.qualifiers?.subject_form_or_variant_qualifier).filter(Boolean)); return v.size === 1 ? (v.has('loss_of_function_variant_form') ? 1 : -1) : 0; };
const pairs = new Map();
for (const [k, a] of dtSteps) { const [d, t] = k.split('|');
  for (const { x, g } of byTarget.get(t) ?? []) {
    const causal = g.edges.some((e) => e.predicate === 'biolink:causes'); const coh = dirOf(a) * signOf(g);
    const chain = { score: strength(a.papers.size) * strength(g.papers.size), causal, coherent: causal && coh === 1, papers: new Set([...a.papers, ...g.papers]) };
    const pk = `${d}|${x}`; const p = pairs.get(pk) ?? { chains: [], studied: treats.has(pk) }; p.chains.push(chain); pairs.set(pk, p);
  } }
const stage = (keep) => { const out = []; for (const [pk, p] of pairs) { const cs = p.chains.filter((c) => keep(c, p)); if (!cs.length) continue;
  out.push({ id: h(pk), score: Math.max(...cs.map((c) => c.score)), pubs: new Set(cs.flatMap((c) => [...c.papers])).size, dpubs: direct.get(pk)?.size ?? 0 }); } return out; };
const ranks = (xs, f) => { const s = [...xs].sort((a, b) => f(b) - f(a) || (a.id < b.id ? -1 : 1)); const r = new Map(); let i = 0;
  while (i < s.length) { let j = i; while (j + 1 < s.length && f(s[j + 1]) === f(s[i])) j += 1; for (let q = i; q <= j; q += 1) r.set(s[q].id, (i + j) / 2 + 1); i = j + 1; } return { order: s, r }; };
const spearman = (xs, f) => { if (xs.length < 3) return null; const a = ranks(xs, (x) => x.score).r; const b = ranks(xs, f).r; const n = xs.length;
  const ma = (n + 1) / 2; let sab = 0, saa = 0, sbb = 0; for (const x of xs) { const u = a.get(x.id) - ma; const v = b.get(x.id) - ma; sab += u * v; saa += u * u; sbb += v * v; } return Math.round((sab / Math.sqrt(saa * sbb)) * 1000) / 1000; };
const report = (name, xs) => { const A = ranks(xs, (x) => x.score).order.slice(0, 20).map((x) => x.id);
  const ov = (f) => { const B = new Set(ranks(xs, f).order.slice(0, 20).map((x) => x.id)); return A.filter((x) => B.has(x)).length; };
  const tiedAt20 = xs.length > 20 ? xs.filter((x) => x.score === ranks(xs, (y) => y.score).order[19].score).length : 0;
  return { stage: name, pairs: xs.length, top20_is_whole_stage: xs.length <= 20, pairs_tied_with_the_20th_by_score: tiedAt20,
    chain_papers: { top20_overlap: ov((x) => x.pubs), spearman: spearman(xs, (x) => x.pubs) },
    direct_papers: { top20_overlap: ov((x) => x.dpubs), spearman: spearman(xs, (x) => x.dpubs), pairs_with_any: xs.filter((x) => x.dpubs > 0).length } }; };
const stages = [report('all', stage(() => true)), report('causal_only', stage((c) => c.causal)), report('signed_coherent', stage((c) => c.coherent)), report('not_already_studied', stage((c, p) => c.coherent && !p.studied))];
console.log(JSON.stringify({ input_sha256: createHash('sha256').update(bytes).digest('hex'), as_of: doc.as_of, edges: E.length, stages,
  not_computable_from_this_file: ['approved drug', 'rare disease', 'known use (ChEMBL phase 3 or a label)', 'incompatible mechanism (ChEMBL action types)', 'a listed use on the same mechanism'] }, null, 1));
