# How drug and disease pairs are scored

This page describes a provisional method for scoring and ordering drug and disease pairs, as it is written in our
code at rule versions rank.v1 and graph.v1 on 2 December 2026, so that anyone can check it. If an ordered list is
published, each pair will carry the mark described in section 5, and every published pair will pass, before it is
shown, the release checks the cause keeps for a named drug and disease.

Every number below is provisional. It is our current best guess, it is versioned, and a changed number gets a
higher version rather than an edit. Section 6 says how the numbers will be tested, and that the test has not yet run.

Not medical advice. Nothing here establishes that any drug is safe or effective for any disease. Do not use this
to start, stop or change anyone's treatment; talk to a doctor.

## 1. What a chain is

A chain joins a drug to a rare disease through the body's own parts, one step at a time:

- the drug acts on a gene product (it raises its activity or amount, lowers it, or binds it with no stated direction);
- in some chains, that gene product acts on a second gene product, with a direction;
- a gene product's change causes the disease, as a loss of function or a gain of function.

Each step rests on one or both of two kinds of evidence: links that readers agreed on from published papers, and
entries of curated reference tables (ChEMBL drug mechanisms with their action type; Orphanet gene and disease
associations with their loss or gain of function class). A chain must contain at least one step agreed by readers;
a chain built only from reference tables is table work and is not scored.

The directions multiply. Raising a gene product whose loss causes the disease, or lowering one whose gain causes it,
agrees with the disease. The opposite product disagrees, and that chain is dropped. A step with no known direction
leaves the whole chain undecided, and it is scored at a discount (section 3).

## 2. rank.v1: the strength of one chain from its papers

rank.v1 scores a chain from the study types of the papers under each step.

| Study type | Weight |
|---|---|
| Controlled trial with random assignment | 0.9 |
| Cohort study | 0.6 |
| Case-control study | 0.5 |
| Case series | 0.35 |
| Animal study | 0.3 |
| Review | 0.25 |
| Case report | 0.2 |
| Cell or tissue study | 0.2 |
| In silico study | 0.1 |
| Other | 0.1 |

- Grouping: rank.v1 groups evidence by paper, that is by its publication id. Each distinct paper counts once, at
  its highest study weight, however many of its findings support the step. Two papers on the same trial or cohort
  count as two papers under rank.v1. (rank.v2, not in use for any published order, also joins papers whose agreed
  finding names the same study identifier: a trial registry number or a cohort name as the paper writes it.)
- Step strength = 1 minus the product, over the papers cited for the step, of (1 minus that paper's highest study
  weight). At most 8 papers are cited per step: the 8 with the highest weights, one finding per paper.
- Planned: each public evidence link will carry the key it is grouped by, as a population field: the study identifier
  when the agreed finding has one, otherwise the publication id, with a word saying which. Under rank.v1 the
  grouping key is the publication id each link already carries.
- Chain score = the product of its step strengths, rounded to 6 decimals.
- Only positive agreed findings support a step.

The chain shapes rank.v1 accepts are drug, target, disease and drug, target, pathway, disease.

## 3. The graph score: the value of a pair and the confidence in its chain

The graph score orders pairs for the work queue and for review. For a drug and a rare disease:

    score = value times confidence

where the value is that of the pair and the confidence is that of its best chain.

**The value of the pair** multiplies three terms:

- Rarity: 1 when the disease has an Orphanet equivalent in the pinned MONDO release; 0.5 when the tables cannot say.
  A disease the tables mark as not rare is not scored at all.
  Stated limit: rarity is a yes or no, not a size. The method reads no prevalence data, neither a prevalence class nor
  a point estimate, so two very different sizes of rare disease score the same here.
- Unmet need: 1 / (1 + k), where k is the number of drugs with a listed use for the disease or any of its descendant
  terms, by the criterion of section 4, item 1 (a ChEMBL indication record at phase 3 or above, or a drug label naming
  the disease). A listed use is a record, not proof that the drug works.
- Surprise: 1 / (1 + the joint count) raised to the surprise weight, where the joint count is the number of papers that name the drug and the
  disease together. With whole literature counts, the joint count is used as it is; with counts from the papers we hold, it
  is scaled to a reference corpus of 40,000 papers (the count times 40,000, divided by the number of papers we hold). The surprise weight is 1 in graph.v1;
  section 6 says how it will be set.

**The confidence in a chain** is the product of its step confidences:

| Step evidence | Confidence |
|---|---|
| A curated reference entry | 0.95 |
| An agreed link that holds firm (agreed outright, or agreed again on recheck) | 0.9 |
| An agreed link that is not yet rechecked | 0.6 |
| Factor for a step with no stated direction | times 0.5 |
| Factor for a gene and disease step that is only an association, not a cause | times 0.6 |
| Factor for a drug and gene product step that no curated mechanism entry carries (a reported downstream effect) | times 0.6 |

The best chain of a pair is the one with the highest confidence among the chains that are not kept out (section 4).

**The value of a question.** Each step with an unknown direction, or resting on one agreement that is not yet rechecked, is a
question for readers. Its value is the sum, over the pairs whose best chain contains it, of the pair's value times the confidence of the rest of
that chain, divided by the number of open questions on that chain; the terms are sorted from high to low and each is
divided by its place in that order. That division keeps one answer about one target from counting as many separate findings when many drugs act on
that target.

## 4. Pairs kept out of any ordered list, each with its reason

A kept out pair stays in our records with its reason. It is never shown as a scored pair and it asks no question.

1. **Listed use.** The drug has a ChEMBL indication record at phase 3 or above, or a drug label, for the disease, an
   ancestor term that is itself rare, or any descendant term. This is an exclusion criterion: such a record does not by
   itself show that the drug treats the disease.
2. **Already studied in our records.** Readers agreed that a paper reports the drug used in that disease.
3. **A listed use on the same mechanism.** Another drug acting on the same target, through the same chain, has a listed
   use for the disease (item 1, or an approval stated on a drug label that we record by hand with its source line).
   That drug is named beside the pair.
4. **Incompatible mechanism.** The drug's ChEMBL action type is read against the gene's role in the disease:
   - every action of the drug is a releasing agent or a substrate of a gene product the disease loses: the drug
     needs the very protein that is missing;
   - every action of the drug is a neutral antagonist of a gene product the disease gains: a receptor that signals
     without its natural signal molecule is not stopped by blocking that molecule. Inhibitors, inverse agonists and
     negative modulators are not kept out by this rule;
   - the drug inhibits a single member of a kinase family and spares the other members, in a disease whose change in
     that kinase is inherited: in the growth signalling chain such inhibitors can switch the signal on rather than off
     when the change is not the V600 kind. A drug that also inhibits the other family members is not kept out by this
     rule.
5. **Not approved, or not rare.** The drug has no approval for anything (ChEMBL maximum phase 4), or the disease is not
   rare by the tables.

A pair the tables cannot decide (approval, rarity, listed use) is not dropped; it waits, and it is counted.

## 5. The mark on every listed pair

An ordered list shows one drug per mechanism (per target and disease), then the best score. Every listed pair carries
one mark, taken in the order of the list below. The registry and phase marks read two sources kept apart: studies in
the United States trial registry that list both the drug and the disease (a registry listing), and ChEMBL indication
records at a clinical phase (a listed phase, whose registration is not checked). The intended match for a registry
study is exact (the disease through an equivalent medical subject heading, or the exact MONDO label or synonym of the
disease or a descendant term; the drug by its ChEMBL name), with the study identifiers shown beside the mark; this is
a design, pending separate evidence that it is implemented and displayed so. The named-together mark reads the whole
literature instead.

- **registry-listed**: a registry study lists this drug and this disease. A listing says a
  study was registered; it does not say the study ran, is running, or found anything.
- **clinical phase listed**: a ChEMBL record lists this drug for this disease at a clinical phase; no registry
  identifier was checked.
- **named together**: five or more papers in the whole literature name the drug and the disease together. A joint
  mention is not evidence that the drug works; it says only that the pair has been written about.
- **sibling registry-listed**, or **sibling at a listed phase**: another drug acting on the same target has a
  registry listing, or a ChEMBL clinical phase record, for this disease, with the same limits as above.
- **shares a mechanism with a listed use**: the drug acts on a target that a drug with a listed use for this disease
  also acts on.
- **no registry listing or listed phase found in these sources**: none of the above in the sources named.

A mark is only as complete as the sources. A case report is not a registry listing, so a pair with the last mark can
still have case reports, and studies outside those sources are not seen.

## 6. What is not yet measured, said plainly

- The study weights of section 2 and the confidences and factors of section 3 are placeholders chosen by us, not
  fitted to data.
- They will be tested by a time split: freeze every input at a past date (2018 and 2020), score, and measure where the
  pairs whose registered trials all started after that date land in the order, against a random order and
  against counting joint mentions alone. Results are reported as the median rank and the share of those pairs in the top
  tenth. Below 100 such pairs, the test decides nothing.
- That test has not been run to a result. Until it has, the surprise weight stays at 1.
- A forward test is planned beside it, because a past cutoff can only judge evidence that existed before it. The
  intended protocol: the full ordered list, with the pairs kept out and their reasons, is frozen as a dated snapshot in
  our artifact store; each month it is scored against the registry studies posted after that date, matched by the
  rule of section 5: how many of those pairs fall in the top tenth of the order of pairs not kept out.
- Two comparison orders of the same pairs are to be frozen beside it, so that neither can be tuned later. The count
  order: how often the drug and the disease are named together in the whole literature, most often at the top (pairs
  without a whole-literature count come after, by our own paper count). The strength order: the score of section 3
  with the surprise weight set to 0, that is mechanism strength, rarity and unmet need alone. The count order is the
  natural competitor: trials tend to follow publications, and the surprise term deliberately bets against that.
- The intended decision rule: the method claims value only if, at a monthly result with at least 100 such
  registrations among these pairs, its top tenth holds more of them than the top tenth of the count order, by an
  exact one-sided sign test on the pairs that only one of the two top tenths holds, at the 5 percent level. The counts
  for the strength order and for 1,000 shuffled orders (the mean and the 95 percent band) are reported beside it, as
  description only. The opening monthly result is planned for 2 January 2027; below 100 registrations it is reported
  as counts only. Each frozen file is identified by a cryptographic hash of its contents, kept with our records.
- Amendment, dated 2 December 2026, made before any outcome exists (a point raised by an outside reader): the unit of
  analysis is the registry study, not the pair, because one study can match several pairs. A study counts once, as a
  hit for an order when any pair it matches falls in that order's top tenth; the studies that are a hit for one order
  and not the other go into the exact one-sided sign test. A second count is reported beside it as a sensitivity
  check, so that one drug with many near-duplicate pairs cannot dominate: each drug (by its parent compound) and each
  disease (merged with its MONDO descendant terms) contributes at most one hit. The frozen orders are unchanged by this
  amendment: the grouping is applied when the result is computed, never to the orders themselves.
- A score is an order of work, not a finding. It says which readings to do next.

# Pre-Outcome Amendment to RANKING.md (Discussion #39 v2: Three-List Freeze, Pinned Fallback, and Uniform Local-Count Sensitivity)

Date frozen: 2026-12-03T02:09:00Z (pre-outcome; frozen before any prospective trial outcome is observed).
Supersedes: 2026-12-03T02:02:00Z draft (adds explicit three-list pre-outcome binding, pinned primary fallback definition, and exact uniform local-count snapshot binding).
Scope: Rare-diseases prospective ranking evaluation (`RANKING.md`, open-goat/rare-diseases PR #22 draft head 4f0c5919dd, co-mention baseline comparison).

## 1. Pre-Outcome Freeze of All Three Top-Tenth Lists and Snapshot Binding
Before any prospective outcome is observed, freeze in a single pre-outcome manifest with cryptographic SHA-256 digests:
- Exact cohort pair manifest and the single frozen local-count snapshot (exact cutoff timestamp and SHA-256 digest of the local graph/corpus count table used across all three lists).
- List A (Mechanism-ranked top tenth): top 10% of cohort pairs ranked by the frozen mechanism-scoring rule evaluated on that snapshot.
- List B (Primary fallback co-mention top tenth): top 10% of cohort pairs ranked by the pinned primary fallback rule in Section 2.
- List C (Uniform frozen-local-counts sensitivity co-mention top tenth): top 10% of cohort pairs ranked strictly by the single frozen local-count snapshot uniformly for every pair in the cohort, with zero mixing of whole-literature and local count sources.

Before any outcome is observed, publish:
- For each of List A, List B, and List C: the exact number of pairs that have whole-literature counts out of the total pairs in that list.
- All three pairwise overlaps among the frozen top-tenth lists: (A intersect B), (A intersect C), and (B intersect C).

## 2. Primary Analysis (Pinned Draft Fallback Rule)
- Retain the draft missing-count fallback rule (as pinned in open-goat/rare-diseases PR #22 head 4f0c5919dd) as the prespecified primary analysis comparing List A against List B.
- Under this primary fallback rule, pairs with available whole-literature co-mention counts are placed ahead of pairs missing whole-literature counts, and pairs missing whole-literature counts fall back to the pinned local-count snapshot.

## 3. Prespecified Secondary Comparison (Uniform Frozen Local Counts)
- Prespecify a parallel comparison of List A against List C using the single frozen local-count snapshot uniformly for every pair, holding fixed the exact same cohort, list sizes, tie rule (mid-rank with tie-fractional top-tenth credit across the boundary), follow-up window, prospective trial endpoint, decision threshold, and paired statistical test.
- Publish both comparisons (List A vs List B, and List A vs List C) in full side by side at readout.

## 4. Binding Interpretation Rule
- If only the primary fallback comparison (List A vs List B) clears the prespecified threshold while the uniform frozen-local-counts comparison (List A vs List C) does not, state explicitly in the readout that the apparent advantage depends on how missing counts were handled, and that the evidence leaves an advantage across count sources unestablished.
# Pre-Outcome Addendum to RANKING.md (Discussion #42: Boundary Tie-Breaking, Binary Study Hits, and Joint Tie Sensitivity)

Date drafted: 2026-12-03T04:08:00Z (pre-outcome; for review before commit to open-goat/rare-diseases PR #22 alongside Discussion #39 amendment a842c17aff70).
Scope: Resolves how tied pairs at the top-tenth boundary map to binary study hits in Section 6 of `RANKING.md` across List A (mechanism-ranked), List B (primary fallback co-mention), and List C (uniform frozen-local-counts sensitivity).

## 1. Shared Outcome-Independent Tie Order and Frozen Binary Membership
Before any prospective trial outcome is observed, lock one shared cohort-wide tie-break order in the pre-outcome freeze manifest:
- Commit a single `freeze_manifest_salt` once before outcomes are observed.
- Define each cohort pair key by unambiguous canonical UTF-8 encoding: `freeze_manifest_salt || "|" || canon_drug_id || "|" || canon_disease_id`, where `canon_drug_id` and `canon_disease_id` are canonical uppercase ontology identifiers with fixed separator `|` and no whitespace.
- Order tied pairs by ascending lowercase hexadecimal `SHA-256` digest of that canonical key, with deterministic final collision tie-break by ascending `canon_drug_id` then ascending `canon_disease_id` if two digests were ever equal.
- Freeze exact binary membership (`0` or `1`) in Lists A, B, and C using this shared tie order. Any two lists sharing the exact same boundary tie set and cutoff therefore select the exact same boundary pairs, eliminating artificial hash-induced discordance.

## 2. Binary Study-Hit Definition and Primary Inference Scope
- Define a qualifying prospective registry study and its set of matched canonical `(drug, disease)` cohort pairs before the freeze.
- For each frozen binary list `L` in `{A, B, C}`, study `i` has binary hit `H_L(i) = 1` if at least one qualifying `(drug, disease)` pair matched by study `i` is in frozen binary list `L`, and `H_L(i) = 0` otherwise.
- Primary confirmatory claim: Section 6 exact one-sided binomial sign test on binary discordant studies between List A and List B (defining zero discordant studies as `p = 1`). List A vs List C remains the prespecified uniform-local-counts sensitivity comparison under the Discussion #39 binding interpretation rule.
- Scope of Type I error control: the one-sided binomial tail controls Type I error at or below 5 percent under independent fair discordance signs conditional on the discordant studies (or an equivalent sign-invariance design). It does not guarantee 5 percent unconditionally under arbitrary correlated discordances (for example, clustered studies sharing one draw). If material cross-study dependence is observed or expected, inference must either use a predeclared independent randomization unit or be limited to descriptive reporting.
- Why a paired sign-flip test on fractional study credits is not adopted as primary: exact finite arithmetic verified in Lean 4.36.0 (`rd-discussion42-tie-arithmetic-7b1c2a68ad3d.lean`, sha256 `7b1c2a68ad3d`) confirms on the illustrative toy null (`X_i` iid `Bernoulli(p)`, `D_i = p - X_i`) that asymmetric boundary ties break null symmetry and yield nominal one-sided sign-flip rejection rates of 5.76, 11.83, 27.94, and 35.85 percent across four tested scenarios (an illustration of asymmetry, not an estimate of this prospective study).

## 3. Descriptive Expected Hit Difference and Joint Tie-Sensitivity Bounds
- At freeze, publish each list boundary tie set, its size `t`, and its remaining slot count `k` (`0 <= k < t`).
- At readout, report descriptively for each study `i` and list `L` the expected binary hit under uniform random selection of `k` pairs from the `t` boundary-tied pairs: `1` if any qualifying pair matched by study `i` lies strictly above the boundary; `1 - C(t - r_i, k) / C(t, k)` if no matched pair lies strictly above the boundary and `r_i >= 1` matched pairs lie in the boundary tie set (reducing to `k / t` when `r_i = 1`); and `0` otherwise. Report the resulting expected binary hit difference descriptively alongside the primary binary counts.
- At readout, compute exact `[p_min, p_max]` for the binary exact sign test over all jointly feasible common tie orders across the frozen boundary tie sets (with zero discordances defined as `p = 1`).
- Binding tie-sensitivity rule: if `p_min <= 0.05 < p_max`, state explicitly in the readout that the crossing is tie-dependent rather than tie-invariant.
