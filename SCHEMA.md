# Export format of the public database (schema version 4)

This document describes the JSON files that `exporter/` writes from the datasets (`gmx-points-dataset`) and that
the static site reads. The files depend neither on Sage nor on the library: every number is stored exactly, and the
Sage snippets rebuild the values in a fresh Sage session. Versions 2 to 4 cover the **single J values (PS = 1)** of every
triplet $p.D.N$, with their recognitions, and the precomputed data (quaternion algebras, orders, candidates, embeddings) with the
stored arithmetic groups.

**Changes from version 3** (branch `schema-4`, 2026-12-15; not released yet):
- points of the parities `Jn` and `Jq` (labels `…-Jn`, `…-Jq`), with in-field, support lindep and derived
  certificates (`Jq`: derived only); see "Parities";
- each entry of `identifiers` has `Jn`; `lift_free_parities` is `["Jp", "Jq", "Jn"]`;
- certificates can have the method `derived` (`route`, `power`, `match_digits`, `files`).

**Changes from version 2** (branch `lift-free-export`, 2026-12-12; released as preview-4):
- each entry of `identifiers` has `Jq` = Jeven · Jodd^(−p), the second lift-free value (see "Parities");
- pair files carry `field_convention` (`record`: field polynomial, convention, sign of √D relative to B1 for Dco and
  Dcy; `relation_to_B1`: `same` | `iso` | `conj`) and `lift_free_parities` (`["Jp", "Jq"]`).

**Changes from version 1** (2026-11-25):
- all triplets, each at the precision pinned in `exporter/levels.json`;
- the p-adic field is recorded per pair (`padic_field`); the triplet entry has `padic_fields`;
- pair files carry `run` (killer, manifest), and points carry `lindep_support`; the Sage line can define `f_support`;
- two new index columns, `support` and `field_src`; the `primes` and `field` columns fall back to the support lindep;
- `precomputed/tree.json` and `arith_groups/` are new.

## Layout

```
data/
  catalog.json                              data kinds, triplets and the provenance of their latest export
  jvalues/<p_D_N>/index.json                one row of short fields per point (used for filtering)
  jvalues/<p_D_N>/pairs/<Dco>_<Dcy>.json    the full records of one (Dco, Dcy) pair
  manifests/export_<p_D_N>_<stamp>.json     provenance, sha256 of every input file, counts and timings of a run
  precomputed/tree.json                     algebras -> orders -> (Fuchsian group, candidates, embeddings)
  arith_groups/<fuchsian|sarith>/<id>/<grouptype>.json.gz   the stored groups, unchanged (darmonpoints arithgroup_io)
  investigations/catalog.json               the investigations (see "Investigations" below)
  investigations/z_rising/...               Hecke operators as discriminant rising
```

The pinned precision of each triplet is in `exporter/levels.json` (under git), with the reason for the choice.

The site loads `catalog.json`, then the index of the triplets selected.

The triplet $p.D.N$ is called a *triplet* rather than a level, to avoid confusion with the level $N$ of the
Eichler order. The JSON keys keep the historical name `level` (value `p_D_N`); the site's URL parameter is `triplet`
(`jvalues.html?triplet=5_6_1,7_6_5`). It loads a pair file only to show a point.

## Points and labels

A **point** is one J value: a cocycle of discriminant `Dco` (stored embedding `i`) evaluated at a cycle of
discriminant `Dcy` (stored embedding `j`), in one of six parities (four before version 4). Its label is

```
p.D.N-Dco.Dcy-i.j-parity        e.g. 5.6.1-8.53-0.3-Je
```

- `p`: the prime;
- `D`, `N`: the discriminant of the quaternion algebra B and the level of the Eichler order;
- `i`, `j`: 0-based positions in the stored embedding lists `EMB_<D>_<N>_<disc>` of `Precomputed_data/embeddings.json`.
  These are the indices of the datasets, and they carry no structure;
- `parity`: one of `Jp`, `Jm`, `Je`, `Jo`, and from version 4 `Jn`, `Jq`.

The point page shows the structured labels `(S, c)` of the two embeddings, from investigation (j):
- `S`: the primes of disc(B)·N at which the orientation of the embedding differs from embedding 0;
- `c`: the position, in `bqf_ncgp_lexic(disc)`, of the narrow class taking `w_S · emb_0` to the embedding (Rickards,
  Thm 4.5.4; `level_computations/embedding_labels.py`).

These are written `(∅, 0)` and `({2,3}, 1)`. The exporter checks that the stored embeddings these labels were
computed from are the current ones.

### Parities

The datasets store, for each pair of embeddings, the multiplicative evaluations `Jeven`, `Jodd` and `J0` (the
evaluation of φ0 at θ0) and the cycle factor. The four parities are (`dvk_wrappers.dvk_J_values_mult`, scaling 1):

| parity | value |
|---|---|
| `Jp` (J+) | Jeven · J0 / Jodd |
| `Jm` (J−) | Jeven · Jodd · J0 |
| `Je` | Jeven · J0 |
| `Jo` | Jodd |

When the stored scaling `s` differs from 1, each value is replaced by an `s`-th root (`our_nroot`). In version 1 every
exported value has `s = 1`, and `tests/check_export.py` checks the formulas on the exported raw values.

**Lift dependence** (version 3). The cycle is a degree-zero lift, unique only up to n times the image of the
fundamental class of the group; another lift multiplies (Jeven, Jodd, J0) by (C^(pn), C^n, C^((1−p)n)) for one
constant C (investigations/k_j0_role/lift_ambiguity). So `Jp` and `Jq` = Jeven · Jodd^(−p) do not depend on the lift
(`lift_free_parities`), while `Jm`, `Je`, `Jo` are defined up to a power of C. Values of a pair computed with another
group presentation, p-adic field or backend are compared through `Jp` and `Jq` (level-computations
`level_computations/lift_free.py`), after converting the field: `relation_to_B1` = `same` or `iso` means the numbers
are those of the B1 field (`iso`: through the field isomorphism fixing √Dco); `conj` means the lift-free value at cycle
embedding j is the inverse of the B1 value at the conjugate embedding (`embedding_labels` bar permutation).
`tests/check_export.py` checks `Jq` against the stored values and the formula.

**Jn and Jq points** (version 4). Two lift-free parities have points of their own:

| parity | value | certificates |
|---|---|---|
| `Jn` | (Jeven · Jodd)^((p−1)/2) · J0^((p+1)/2) = Jm^((p−1)/2) · J0 = Jp^((p+1)/2) / Jq | in-field, support lindep, derived |
| `Jq` | Jeven · Jodd^(−p) | derived only |

- No lindep or algdep is run on them: `lindep` and `algdep` are `null`, and `in_field` is `null` for `Jq`.
- `Jn` is the lift-free generator recognized directly (lowest height at level 1); `Jq` is certified from `Jp` and
  `Jn`.
- Identifiers carry `Jn` next to `Jq`, and `lift_free_parities` is `["Jp", "Jq", "Jn"]`.
- Their certificate records may contain a certificate with `method` = `"derived"` (letter D in the reports). Its
  `route` is `{source: exponent}`, over the parities and `"J0"` (in-field certificates of J0 in
  T = Q(√Dco, √Dcy), datasets folder `in_field_T/`). It also carries `power` E (ι(y) = (J ζ)^E), `match_digits`
  (agreement of the p-adic embeddings of the subfields) and `files` (the in-field files used). It counts only when
  its canonical polynomial cancels more than half of the digits of J̃ (level-computations
  `level_computations/recognition/derived.py`).
- `tests/check_export.py` checks the exported `Jn` against the stored value and both formulas.
- Source: investigations/recognition_performance/jq_lift_free (REPORT.md §§6–8).

## Encodings

- **p-adic numbers.** The values lie in K = Q_p(g) = `Qp(p, cap).extension(f)`, an unramified quadratic extension.
  The `padic_field` entry gives `p`, `cap` and `modulus = f` (exact, in `x`). Here `f` is the minimal polynomial of a
  generator of the maximal order of Q(√Dco₀), where Dco₀ is the first cocycle discriminant of the computation chain
  (`dvk_computation.JComputation._init_padic_field`). For 5_6_1, `f = x^2 - 2`. It is not Sage's default modulus for
  `Qq(25)`.

  A value is stored as

  ```json
  {"v": v, "prec": N, "u": ["u_0", "u_1"]}
  ```

  This means J = p^v (u_0 + u_1 g) + O(p^N). The u_i are integers in [0, p^(N−v)), written in decimal, and
  u_0 + u_1 g is a unit. Zero is `{"zero": true, "prec": N}`.
- **Polynomials** over Q are strings in `x`, in Sage syntax.
- **Rationals and integers** are JSON integers when |n| < 2^53, and strings (`"a/b"`) otherwise.

## `index.json`

```json
{"schema_version": 1, "level": "5_6_1", "precision": 700, "columns": [...], "rows": [[...], ...]}
```

| column | meaning |
|---|---|
| `label` | the point label |
| `Dco`, `Dcy`, `i`, `j`, `parity` | as above |
| `v`, `prec` | p-adic valuation and absolute precision of J |
| `label_co`, `label_cy` | `(S, c)` labels of the cocycle and cycle embeddings |
| `cert` | status of the certificate comparison: `agree` (all counted methods give the same canonical polynomial), `conflict`, …; `null` if there is no certificate file |
| `cert_degree` | degree of the canonical polynomial when the counted certificates share one degree |
| `lindep` | `ok`: a relation was found and `ff` vanishes at J/p^v(J) or at J (root certified by the certificate comparison); `unverified`: a relation was found but `ff` vanishes at no candidate root; `none`: no relation; `null`: no lindep file |
| `field_src` | which relation `primes` and `field` come from: `lindep` (the staged lindep), `support` (the support lindep, used when there is no staged lindep relation, as at 7.6.5), `null` |
| `support` | support lindep state, as `lindep` (only 7.6.5 has support lindeps) |
| `primes` | the primes ℓ in the lindep relation, comma-separated. An empty string means J is a unit up to p and roots of unity |
| `field` | field generated by the root of the lindep `ff` (J or J′, **not** J^r), from the db_handlers field checks of `ffsmall`: `trivial`, `generating` (generates H), `in_H` (non-trivial, in H, not generating), `outside_H` (not in H), `undecided` (a check timed out) |
| `algdep_match` | whether the lindep field is isomorphic to the field of the smallest-degree successful algdep (`"absent"`: no successful algdep) |
| `in_field`, `in_field_power` | in-field recognition accepted (held-out check) and the power e with iota(x) = (J ζ)^e |
| `algdep`, `algdep_degree` | algdep point status (`none`, `returned`, `success`) and the smallest degree with a result |

## Pair files

```json
{
  "schema_version": 1, "level": "5_6_1", "p": 5, "D": 6, "N": 1, "Dco": 8, "Dcy": 53,
  "precision": 700, "session": "121126_205448",
  "run": {"manifest": "manifests/level_5_6_1_700_121126_205448.manifest.json", "killer": null,
          "magma_version": "2 27 7", "start": "...", "code": {...}},
  "padic_field": {"p": 5, "cap": 700, "modulus": "x^2 - 2", "gen": "g"},
  "H": "x^4 - 122*x^2 + 2025",
  "H_computed": "...", "H_agrees": true,
  "labels": {"cocycle": {"0": [[], 0], ...}, "cycle": {...}},
  "identifiers": {"<i>.<j>": {...}},
  "recognition_files": {"<i>.<parity>": {...}},
  "points": [...]
}
```

- `H` is the conjectural field recorded by the recognitions: the compositum of the narrow (ring) class fields of
  Dco and Dcy. `H_computed` is the same field recomputed by `dvk_wrappers.conjectural_field_poly` at export time.
- `identifiers` holds the stored raw data of each pair of embeddings:
  - `Jeven`, `Jodd`, `J0` (p-adic), and the lift-free `Jq` (version 3) and `Jn` (version 4) (p-adic);
  - `factor` (the stored values are those of factor × the cycle) and `cycle_scaling`;
  - `stored_scaling`, `hecke_operator`;
  - the source `file`.
- `run` is read from the manifest of the J values session (the public build drops host names and makes paths
  relative, `scripts/build_site.py`). `killer` is the Hecke operator applied to the cycle and
  the cocycle (`null` when N = 1; otherwise `{type, name, terms, eisenstein, height, source}`, see
  `level_computations/hecke_killers.py`).
- `recognition_files` gives, per cocycle embedding and parity, the source file and its generic data, for
  `lindeps`, `algdeps`, `in_field`, `certificates` and `lindeps_support`. The generic data include the method, the code commit, the
  timings and the field used.

### A point

| field | content |
|---|---|
| `label`, `Dco`, `Dcy`, `i`, `j`, `parity` | identification |
| `J` | the p-adic value |
| `lindep` | `null`, or the stored tuple `(ff, remainder, d, relation, ffsmall)`; see below |
| `algdep` | `{"status", "degrees": {"<d>": null \| {...}}}`; see below |
| `in_field` | the stored in-field certificate; see below |
| `certificate` | the comparison of the certificates; see below |
| `sage` | a one-line Sage snippet; see below |

- **`lindep`**: `null`, or the stored tuple `(ff, remainder, d, relation, ffsmall)`:
  - `ff`: irreducible. It vanishes at the root recorded in `root`:
    - `"J'"` = J / p^v(J), always the case when v(J) = 0;
    - `"J"`, the value itself;
    - `"p^(v/r) J'"`, which only occurs in files written before d81fc5c.

    The root is read from the certificate comparison (`certificates.from_lindep`). `root = null` together with
    `error` means that `ff` vanishes at none of them; the comparison does not count such a lindep. At 5_6_1, P700,
    944 points have `J'`, 492 have `J` (exactly those with v ≠ 0) and 4 have neither.
  - `relation`: the lindep relation as `[["J", r], [ℓ, c], …]`, in the stored order. That is,
    r log J + Σ c log g + (units) = 0 in H, with one generator g per **prime ideal** above ℓ. Repeated ℓ are
    different ideals; the order is that of the library, so do not sort the list.
  - `primes`: the primes ℓ with c ≠ 0.
  - `remainder`, `d`: the remainder and the order of the root of unity adjusting J^r (`d = 0` when none was found).
  - `ffsmall`: the `polredbest` polynomial of the same field. It defines the field but does not vanish at J.
  - `field`: the field checks `{trivial, in_H, generating}` of `ffsmall`. `null` marks a check that timed out.
  - `algdep_match`: as in the index.
- **`algdep`**: `{"status", "degrees": {"<d>": null | {...}}}`, one entry per degree tried. A result holds:
  - `z`, with ff(z) = 0 and z^pw = J · ζ. It is written `"J"` when z = J.
  - `ff` and `ffsmall`;
  - `i` and `n`: the index i of ζ in `our_nroot(1, n, return_all=True)`. This list is not ordered by powers.
  - `tolerance`;
  - `twist`: the actual root power `pw`, the order of ζ, and the de-rooted polynomials (`algdep_db.twist_data`).
- **`in_field`**: the stored in-field certificate (`level_computations/recognition/in_field.py`):
  - x = beta / gamma in L = NumberField(H). The coordinates of x, beta and gamma are in the **power basis** of the
    generator: `L(list(x))` (`in_field.certificate_element`);
  - iota(x) = (J · ζ_i)^e, with `power` e, `zeta_index` i, and `embedding_index` the root of the defining polynomial
    of L in K;
  - `form`: `quotient`, or `involution` (norm-one values, beta / s(beta));
  - `N` and `held`: the digits used and held out; `confirmed`: the held-out check.
- **`certificate`**: the comparison of the certificates (`recognition/certificates.py`). Every method is reduced to
  the minimal polynomial of the canonical value T = (J / p^v(J))^M, with M = lcm(12, p² − 1).
  - `groups`: the methods, grouped by the fingerprint of that polynomial;
  - `status`: `agree` when all the certificates that count fall in one group;
  - `certificates[k]`: per method, the degree, the digits cancelled at T, and whether it is confirmed and counted.
- **`lindep_support`**: as `lindep`, for the support lindep (the lindep on the support of the in-field element,
  `JValuesCore.save_cycle_support_lindeps`); its root is read from the certificate of method `lindep_support`, and
  `algdep_match` is `null`. Only 7.6.5 has support lindeps.
- **`sage`**: one line that defines `x`, `K`, `g` and `J`, then `H` (`h` its generator), then `f` = the lindep `ff`
  when there is one, and `f_support` = the support lindep `ff` when there is one. A comment ends the line with the label and the root at which `f` vanishes. `tests/check_export.py` runs every line and checks that
  the result equals the stored value exactly.

## `catalog.json`

```
{"schema_version", "updated",
 "kinds": {"jvalues": {"title", "levels": {"<p_D_N>": {
   p, D, N, precision, precision_reason, padic_field (null if it varies), padic_fields,
   sessions: {Dco: session}, sessions_pinned, sessions_ignored: {Dco: [session]},
   runs: {Dco: run}, killers: [JSON strings], discs, n_points,
   pairs: [{Dco, Dcy, n_points, H, H_agrees, file, bytes}],
   index, index_bytes,
   labels: {available, check, convention},
   provenance}}}}}
```

`sessions` are the J-value sessions read, one per cocycle discriminant. Since 2026-12-09 they are pinned in
`exporter/levels.json` (`sessions_pinned: true`); other sessions at the same precision, such as the rising and Hecke
runs of the investigations, which also store values of fundamental cycle discriminants, are not read and are listed in
`sessions_ignored`.

`provenance` holds:
- the export time and host, and the arguments;
- the datasets commit and whether the tree was dirty, and `VERSIONS.txt`;
- the commits of level-computations-dev, darmonpoints-dev and dvk-database.

The manifest of each run adds the sha256 of every input file.

## `precomputed/tree.json`

```
{"schema_version": 1, "exported", "datasets": {commit, dirty}, "dvk_database", "sources_sha256", "conventions",
 "algebras": [{id: "QA_6", disc, abtuple: [a, b], primes, maxord,
   orders: [{id: "EO_6_1", level, basis,
     fuchsian: [group summary],
     candidates: [{id: "C_5_6_1", level, p, bound, admissible_disc, hecke_data, sarith: [group summary], jvalues_exported}],
     embeddings: [{id: "EMB_6_1_8", disc, num_emb, embeddings: [quaternion strings], labels: [[S, c], ...] | null}]}]}]}
```

- Quaternions and bases are as stored in `Precomputed_data`: coordinates in 1, i, j, k, with i² = a, j² = b.
- A group summary holds `file` (the copy under `arith_groups/`), `kind`, `grouptype`, `created`,
  `darmonpoints_commit`, `magma_version`, `sha256` and `bytes_gz`. A Fuchsian group adds `n_generators`,
  `relation_words`, `abelian_invariants`, `relation_matrix` and `fundamental_domain_vertices`. An S-arithmetic group
  adds `p`, `Gn_file`, `Gpn_file` and `wp`.
- `labels` are the (S, c) labels of investigation (j). They exist only for the discriminants of 5.6.1 and 3.10.1.

## What versions 2 to 4 leave out

- products of several values (PS > 1);
- values at other precisions;
- the rising cycle discriminants at P100 (investigation (z), superseded by the P700 values of "Investigations");
- the Hecke-translated values outside the investigation "Hecke operators as discriminant rising";
- the (S, c) labels for N > 1 (investigation (j) has them only on an unmerged branch).

## Investigations

Each investigation has its own schema version (`schema_version`, independent of the J values) and its own folder.

`investigations/catalog.json`: `{schema_version, updated, investigations: [{id, title, status ("available" |
"in preparation"), page, summary, stats, stats_text, triplet}]}`, written by `exporter/inv_catalog.py`: every
investigation exporter merges its own entry (by id) and keeps the others; the investigations without an export are
placeholders with only `{id, title, status: "in preparation"}`. `stats_text` is the one-line summary shown on
`investigations.html`.

### Hecke operators as discriminant rising (`investigations/z_rising/`, written by `exporter/export_rising.py`)

The values are J^+ of 5.6.1 at precision 700. The inputs are the per-point verification files of the investigation
(`rising_dataset/scripts/verify_points.py`), which carry the exact prediction and the checks, and the stored values
they point to. Nothing is recomputed by the exporter.

**Labels.** A Hecke-acted value: `5.6.1-<Dco>.<D>-<i>.<j>-Jp-T<l>` (T_l on the cycle) or `...-T<l>c` (on the
cocycle), with i the cocycle embedding and j the cycle embedding. A constituent: `5.6.1-<Dco>.<disc>-<i>.<k>-Jp`, with
disc = D (conductor 1; the same label as in the J values when the pair is there) or D l^2 (conductor l), and k the
optimal embedding of that discriminant (the order of `Precomputed_data/embeddings.json`).

**`meta.json`**: `{schema_version, id, title, triplet, precision, stats: {points, pairs, primes, verified, vacuous, fails,
constituents}, examples: [{title, label, note}], pairs: [{Dco, D, n_points, file, bytes}], provenance: {exported, host,
sources, inputs_sha256, code}}`.

**`index.json`**: column-wise, one row per Hecke-acted value. Columns: `label, source, side ("cycle" | "cocycle"), Dco,
Dcy, i, j, ell, ell_in_K ("split" | "inert" | "ramified"), u_ell, fibre, n_rising (#emb of D l^2), hplus, clplus,
q, cond_l, cond_1 (the exponents as text, e.g. "[0]·[2]⁻¹"), zeta (order), status ("verified" | "vacuous" | "fails"),
equiv (cocycle side: order of the ratio to the cycle side)`.

**`pairs/<Dco>_<D>.json`**:
One file per (Dco, D), whatever the sources: e.g. 53_77 holds the Tier A points (l <= 23, all cocycle embeddings) and
the production points (cocycle embedding 0, l = 19 and l >= 29).
- `padic_field` (as in the J values), `precision`, `sources` (list), `narrow: {h, hplus, Clplus, eps, eps_norm, forms}`;
- `embeddings: {base: [vector], rising: {disc: [vector]}}`: the image of w = (disc mod 2 + sqrt disc)/2 in the basis
  1, i, j, k of B = (6, 5 | Q);
- `runs: [{source, i, rising_session, hecke_sessions: {j: {l: session}}, hecke_sessions_cocycle, hecke_dirs: [path],
  rising_files: {l: path}}]`: `hecke_dirs` in merge order, a later directory wins prime by prime (production stored
  only its new primes for 53_77 and 93_8; l = 0 and l <= 23 come from the datasets copy);
- `values: {base: {i: {e: {label, J, factor}}}, rising: {i: {l: {k: {label, J, factor}}}}}`: the stored value is
  u = J^factor;
- `points: [{label, source, run, side, i, e, l, kron, u_l, fibre, n_rising, u, q, neighbours, classes, pred, zeta_order,
  control_vacuous, equivariance_zeta_order, status, hecke_file, hecke_session, J, factor}]`:
  - `run`: the index in `runs`; `hecke_file`, `hecke_session`: the file and session the acted value was read from;
  - `neighbours: {rising: {k: n}, base: {e: n}}`: the T_l-neighbours of psi_e among the stored embeddings (exact);
  - `classes: [[k0, k]]`: the fibre member k0 and the stored class k it is written on (k = k0 when q = 1, the class of
    the conjugate embedding when q = -1);
  - `pred: {rising: {k: E}, base: {e: M}}`: the exponents of the decomposition J(T_l Delta) = zeta prod J^E prod J^M;
  - `zeta_order`: the order of the quotient as a root of unity (null if it is not one); `control_vacuous`: whether the
    product with the conductor-l exponents negated is a root of unity too.

The point pages build the three checks (Sage script, integer-only Python, in-page check) from these records with
`site/assets/rising.js`; `tests/check_rising_snippets.py` runs all three for every point.


### q-adic valuations and Rickards' intersection numbers (`investigations/h_rickards/`, written by `exporter/export_rickards.py`)

The P700 run of investigation (h) (`rickards_intersections_P700.sobj`, pinned by sha256 in `exporter/rickards.json`),
triplets 5.6.1 and 3.10.1. The exporter recomputes the predicted side in gp (seed 0, the calls of the run), the primes
of H and the in-field valuations, and fails unless they equal the stored results and the headline numbers of the
investigation REPORT.

**Labels.** A comparison: `<p.D.N>-<Dco>.<Dcy>-q<q>[e]-J<parity>[-b0]`: `e` for the Eichler order of level q in the
swap algebra (q | D), `-b0` for the weight b = 0 at q = p (b = 1 has no suffix). A comparison algebra without optimal
embeddings of Dco or Dcy has no parity part (`5.6.1-8.77-q3e`). A record is the main-database point
`<p.D.N>-<Dco>.<Dcy>-<a>.<b>-J<parity>`.

**Tiers.** `core-hyp`: q coprime to D p Dco Dcy and gcd(Dco, Dcy) = 1 (the hypotheses of Conj. 3.27); `core-outside`:
the algebra of discriminant D p q otherwise; `exploratory`: q | D (swap algebra D p / q, and its Eichler order);
`diagnostics`: q = p.

**Verdict of a comparison** (recomputed per prime; the summary of the run keeps the best prime): per prime of H above
q the better normalisation (ord_P or ord_q = ord_P / e); `zero=zero` if observed and Int^q are identically 0 at every
prime, else the verdict (`exact` / `weak` / `mismatch`) at the primes where the observed matrix is not 0, `mixed` if
they differ.

**`meta.json`**: `{schema_version, id, title, precision, triplets, stats (headline numbers, by_tier), examples: [{title,
label, note}], step0 (validate_dv.json summary: the rows of Darmon-Vonk Tables 3.30, 3.32, 3.34), pairs: [{triplet,
Dco, Dcy, file, bytes, comparisons}], provenance: {exported, host, results, results_sha256, run (metadata of the run:
commits, Q-Quadratic, gp version and seed, hashes), validate_dv_sha256, gp_recomputed, code}, problems}`.

**`index.json`**: column-wise, one row per comparison: `label, triplet, Dco, Dcy, q, variant ("main" | "eichler"),
case ("core" | "q|D" | "q|D-eichler" | "q=p"), tier, parity, b, verdict, norm, n_primes, ef ("n×(e,f)" per kind of
prime of H above q), primes_nonzero, primes_exact, entries, mismatches, n_exact, n_maps, null_rate, obs_values,
pred_values, shape ("exact" | "zero=zero" | "obs ⊂ pred" | "pred ⊂ obs" | "observed 0" | "predicted 0" | "neither"),
split, split_clause, coverage (records with valuations / records of the parity), level_b (sources of the valuations)`.

**`pairs/<level>_<Dco>_<Dcy>.json`**: `{triplet, p, D, N, Dco, Dcy, precision, session, H, H_degree, primes,
cocycle_embs, cycle_embs, factors {"a.b": f}, sc_labels (as in the J values), our_tables {Dco|Dcy: {labels, h,
positions}}, prime_ideals {q: [{e, f, alpha}]} (P = (q, alpha), alpha in the power basis of H, in the order of the run),
split_clause, comparisons {label ("q" | "q:eichler"): {q, variant, case, tier, split, ramified, oriented,
divides_discs, tables {Dco|Dcy: {labels, h, rows (Q-Quadratic embeddings), forms, mult, flat}}, M {b: Int^q},
results {parity: {b: {label, verdict, rows: [{prime, e, norm, verdict, nonzero, V {"a.b": ord}, exact, mismatches,
entries, sign, params1, params2, images1, images2, n_exact, n_maps, on_V, on_M, null_rate, weak}]}}}}, records: [{label,
emb, cyc, parity, f, v_J, source, lindep, in_field, certificate, location, both_sources, agree, V {q: [ord_P / f per
prime]}}]}`. `images1[a]` and `images2[b]` are flat indices of M (`flat` gives their (row, position)), so that
V[a.b] = sign · M[images1[a]][images2[b]] on an exact row.
