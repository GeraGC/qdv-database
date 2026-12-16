// Front page of the investigation "q-adic valuations and Rickards' intersection numbers": the conjecture, the results
// at a glance, the calibration (Step 0), toy examples, what is not covered, how it was computed.
import { esc, tex, renderFooter } from "./common.js";
import { initKnowls, kn, ki } from "./knowl-ui.js";
import { frontMatter, rowsOf, wireFrontMatter } from "./inv_common.js";
import { getMeta, getIndex, verdictBadge, tierBadge, TIERS, PAGES, ROOT, BASE } from "./rickards.js";

const TITLE = "q-adic valuations and Rickards' intersection numbers";

const CONJ = String.raw`\mathrm{ord}_{\mathfrak P}\, J_p(\tau_1, \tau_2) \;=\; \pm\,\mathrm{Int}^q\big(\alpha(\varphi_1),\, \beta(\varphi_2)\big),
  \qquad \mathrm{Int}^q(\varphi_1, \varphi_2) = \sum_{x\text{-linked}} \operatorname{sign}(\ell)\,\big(1 + v_q(\ell)\big)`;

const VERDICTS = ["exact", "mismatch", "zero=zero", "no embeddings"];

function casesTable(rows) {
  const count = (t, v) => rows.filter((r) => r.tier === t && r.verdict === v).length;
  const link = (t, v, n) => (n ? `<a href="${PAGES}browse.html?tier=${encodeURIComponent(t)}&verdict=${encodeURIComponent(v)}">${n}</a>` : '<span class="muted">0</span>');
  return `<div class="scroll-x"><table class="tbl cases">
    <thead><tr><th>${kn("rickards_tier", "tier")}</th>${VERDICTS.map((v) => `<th>${verdictBadge(v)}</th>`).join("")}<th>total</th></tr></thead>
    <tbody>${Object.entries(TIERS).map(([t, x]) => `<tr><td>${tierBadge(t)} ${esc(x.name)}</td>${
      VERDICTS.map((v) => `<td class="num">${link(t, v, count(t, v))}</td>`).join("")}<td class="num"><a href="${PAGES}browse.html?tier=${t}">${
      rows.filter((r) => r.tier === t).length}</a></td></tr>`).join("")}</tbody></table></div>`;
}

function step0Table(s0) {
  const rows = Object.entries(s0.rows).map(([k, r]) => `<tr><td class="small">${esc(k)}</td>
    <td class="mono small">${esc(r.expected_Jplus.join(" "))}</td><td class="mono small">${esc(r.expected_Jminus.join(" "))}</td>
    <td class="small">${esc(r.newton_normalisation)}</td><td class="small">${esc(r.convention)}</td>
    <td class="num">${Object.values(r.found).reduce((a, b) => a + b, 0)}</td></tr>`).join("");
  return `<details><summary>The ${Object.keys(s0.rows).length} rows</summary><div class="scroll-x"><table class="tbl">
    <thead><tr><th>table, row, q</th><th>ord J<sup>+</sup> (printed)</th><th>ord J<sup>−</sup> (printed)</th><th>Newton normalisation</th>
    <th>convention</th><th>orientation pairs found</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
}

async function main() {
  initKnowls();
  renderFooter();
  const [meta, idx] = await Promise.all([getMeta(), getIndex()]);
  const rows = rowsOf(idx);
  const byLabel = new Map(rows.map((r) => [r.label, r]));
  const s = meta.stats;
  const examples = meta.examples.map((x) => {
    const r = byLabel.get(x.label);
    const desc = r ? `${esc(r.triplet.replaceAll("_", "."))}, D<sub>co</sub> = ${r.Dco}, D<sub>cy</sub> = ${r.Dcy}, q = ${r.q}, J<sub>${r.parity}</sub>
      ${tierBadge(r.tier)} ${verdictBadge(r.verdict)}` : "";
    return `<a class="card example" href="${PAGES}point.html?label=${encodeURIComponent(x.label)}">
      <h3>${esc(x.title)}</h3><p class="small">${desc}</p>${x.note ? `<p class="small">${esc(x.note)}</p>` : ""}
      <p class="mono small">${esc(x.label)}</p></a>`;
  }).join("");
  const s0 = meta.step0;
  document.getElementById("main").innerHTML = `
  <p class="crumbs"><a href="${ROOT}investigations.html">Investigations</a> › ${esc(TITLE)}</p>
  <div class="point-head"><h1>${esc(TITLE)}</h1>
    <a class="btn primary" href="${PAGES}browse.html">Browse the comparisons</a></div>
  <p class="lead">A ${kn("jvalue", "J value")} is conjecturally an algebraic number of a field H: at which primes is it not a unit?
    Darmon–Vonk and Rickards conjecture that its valuation at a prime q is an intersection number of optimal embeddings
    in a quaternion algebra ramified at q. This investigation compares, prime by prime of H, the exact valuations of
    our J values with these numbers.</p>

  <h2>The conjecture${ki("rickards_conjecture")}</h2>
  <p>If q splits in K<sub>1</sub> or K<sub>2</sub>, then ord<sub>q</sub> J = 0. Otherwise, for the primes 𝔓 of H above q,</p>
  <div class="formula big" id="formula"></div>
  <p class="small">The ${kn("rickards_int", "intersection number")} is computed in a maximal order of the algebra of discriminant
    D·p·q (our J values come from the algebra B of discriminant D, split at p), and the bijections α, β between our embeddings
    and those of that order are ${kn("rickards_maps", "strong maps")}, compatible with orientations and class groups. The parity
    ${kn("rickards_parity", "J<sub>p</sub>")} plays the role of J<sub>p</sub>(τ<sub>1</sub>, τ<sub>2</sub>); the other parities, q | D and q = p are
    explored as well (${kn("rickards_tier", "tiers")}). Status: <span class="badge info">${kn("evidence", "numerical evidence")}</span>.</p>

  <h2>Results at a glance</h2>
  <div class="tiles">
    <div><b>${s.core_hyp_nonzero_cases}</b><span>non-zero cases (level, pair, q) under the hypotheses: all exact</span></div>
    <div><b>${s.core_hyp_nonzero_rows}</b><span>rows (with parities), null rate ${s.core_hyp_nonzero_null_rate_max}</span></div>
    <div><b>${s.core_hyp_nonzero_primes.join(", ")}</b><span>the primes q of these cases</span></div>
    <div><b>${s.core_hyp_nonzero_unordered_pairs}</b><span>discriminant pairs {D<sub>co</sub>, D<sub>cy</sub>}</span></div>
    <div><b>${s.core_hyp_zero_cases}</b><span>cases with both sides 0 (${s.core_hyp_zero_primes} primes q)</span></div>
    <div><b>${s.core_hyp_one_sided_cases}</b><span>cases with only one side 0</span></div>
    <div><b>${s.doubly_certified.toLocaleString("en")}</b><span>valuations from two ${kn("rickards_levelB", "independent sources")}, all agreeing</span></div>
  </div>
  ${casesTable(rows)}
  <p class="small">Each cell opens the browse page with those comparisons. A ${kn("rickards_verdict", "verdict")} is decided prime by prime
    of H; the exploratory and diagnostic tiers are outside the conjecture.</p>

  <h2>Step 0: calibration${ki("rickards_step0")}</h2>
  <p>The comparison code first reproduces the examples of Darmon–Vonk, Tables 3.30, 3.32 and 3.34, for SL<sub>2</sub>(ℤ[1/p]):
    ${s0.all_reproduced ? "all" : "<b>not all</b>"} ${Object.keys(s0.rows).length} rows. Sign convention: ${
    Object.entries(s0.conventions).map(([k, v]) => `${esc(k)} ${v}`).join(", ")}; Newton normalisation: ${
    Object.entries(s0.newton_normalisations).map(([k, v]) => `${esc(k)} ${v}`).join(", ")}.</p>
  ${step0Table(s0)}

  <h2>Toy examples</h2>
  <div class="cards examples">${examples}</div>

  <h2>What is not covered</h2>
  <ul>
    <li>Pairs without recognized J values: 5.6.1 53_77, 77_53, 77_93, 93_77 (parities p, e, o) and 3.10.1 53_77, 77_53 (m, e, o);
      their records have no valuation.</li>
    <li>Levels N > 1: the conjecture is stated for level 1, and only the level-1 triplets are compared.</li>
    <li>The earlier run at precision 200 is superseded and not shown.</li>
  </ul>

  <h2>How it was computed</h2>
  <ul>
    <li>J values at precision ${meta.precision} of the triplets ${meta.triplets.map((t) => esc(t.replaceAll("_", "."))).join(" and ")}, located in
      their field H; ord<sub>𝔓</sub> J for every prime 𝔓 of H above every prime q in the support of the recognitions,
      the Gross–Zagier candidates and p (${kn("rickards_levelB", "two sources")}).</li>
    <li>Int<sup>q</sup> with Rickards' Q-Quadratic (gp 2.17.2, seed 0) between all optimal embeddings of D<sub>co</sub> and D<sub>cy</sub>
      into the comparison order; the export recomputes every table and matrix and finds the stored ones.</li>
    <li>The search over strong maps, with a ${kn("rickards_nullrate", "null rate")} for each exact match.</li>
  </ul>
  ${await frontMatter(meta, BASE, TITLE)}`;
  tex(document.getElementById("formula"), CONJ, true);
  wireFrontMatter(idx, "rickards_comparisons.csv");
}

main().catch((e) => {
  document.getElementById("main").innerHTML = `<p class="error">Could not load the investigation: ${esc(e.message)}</p>`;
  console.error(e);
});
