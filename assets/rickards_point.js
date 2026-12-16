// Page of one comparison of investigation (h): investigations/rickards/point.html?label=p.D.N-Dco.Dcy-q<q>[e]-J<par>[-b0]
// The observed matrix V = ord_P J (one tab per prime of H above q) next to ± Int^q under the best strong maps, the maps,
// the full Int^q matrix, the records, the in-page check, related comparisons and provenance.
import { copyText, esc, renderFooter, perfMark, getJSON, pairPath } from "./common.js";
import { initKnowls, kn, ki } from "./knowl-ui.js";
import { triplet, wireTabs } from "./inv_common.js";
import { getPair, getMeta, parseLabel, compLabel, pointLabel, verdictBadge, tierBadge, TIERS, algebraText, numOf, flatName,
  scName, jsCheck, gpIntSnippet, gpValuationSnippet, PAGES, ROOT } from "./rickards.js";

const T0 = performance.now();

const cellClass = (v, bad) => {
  const x = numOf(v);
  const cls = [x === null ? "na" : x > 0 ? "pos" : x < 0 ? "neg" : "", x !== null && Math.abs(x) > 1 ? "big" : "", bad ? "bad" : ""];
  return cls.filter(Boolean).join(" ");
};
const show = (v) => (v === null || v === undefined ? "·" : String(v).replace("-", "−"));

/** The two matrices of a comparison row: observed V and predicted sign · M[α(a)][β(b)], rows a, columns b. */
function matrices(pair, row, M, parity) {
  const as = pair.cocycle_embs, bs = pair.cycle_embs;
  const pred = (a, b) => (row.images1 ? row.sign * M[row.images1[a]][row.images2[b]] : null);
  const head = `<tr><th>a \\ b</th>${bs.map((b) => `<th title="${esc(scName(pair, "cycle", b) || "")}">${b}</th>`).join("")}</tr>`;
  const rowHead = (a) => `<th title="${esc(scName(pair, "cocycle", a) || "")}">${a}</th>`;
  const obs = as.map((a) => `<tr>${rowHead(a)}${bs.map((b) => {
    const v = row.V[`${a}.${b}`];
    const bad = v !== null && v !== undefined && row.images1 && v !== pred(a, b);
    return `<td class="${cellClass(v, bad)}" data-cell="${a}.${b}"><a href="${ROOT}point.html?label=${encodeURIComponent(pointLabel(pair, a, b, parity))}"
      title="J value ${esc(pointLabel(pair, a, b, parity))}">${show(v)}</a></td>`;
  }).join("")}</tr>`).join("");
  const prd = row.images1 ? as.map((a) => `<tr>${rowHead(a)}${bs.map((b) => {
    const v = row.V[`${a}.${b}`];
    const m = pred(a, b);
    return `<td class="${cellClass(m, v !== null && v !== undefined && v !== m)}" data-cell="${a}.${b}">${show(m)}</td>`;
  }).join("")}</tr>`).join("") : "";
  return `<div class="pairmats">
    <div><h4>observed: ord<sub>𝔓</sub> J${row.norm === "q" ? " / e" : ""} (J<sub>${parity}</sub>)</h4><table class="mtx">${head}${obs}</table></div>
    ${row.images1 ? `<div><h4>predicted: ${row.sign < 0 ? "−" : ""}Int<sup>q</sup>(α(a), β(b))</h4><table class="mtx">${head}${prd}</table></div>` :
      '<div class="small muted">No strong map pair exists between these tables.</div>'}
  </div>
  <p class="small muted">Rows: cocycle embeddings a of D<sub>co</sub> = ${pair.Dco}; columns: cycle embeddings b of D<sub>cy</sub> = ${pair.Dcy}
    (hover for their ${kn("sc_label", "(S, c) labels")}). Each observed entry opens the J value in the main database. Outlined: entries that differ.
    · = no valuation (the value is not recognized).</p>`;
}

function mapsTable(pair, comp, row) {
  if (!row.images1) return "";
  const t1 = comp.tables.Dco, t2 = comp.tables.Dcy;
  const side = (name, embs, imgs, t, params) => `<div><h4>${name}: shift s = {${params.shift.join(", ")}}, fixed c = {${params.fixed.join(", ")}},
      translation t = ${params.translation}</h4><table class="tbl small"><thead><tr><th>ours</th><th>(S, c)</th><th>image (row {orientation}·position)</th><th>flat index</th></tr></thead>
      <tbody>${embs.map((k) => `<tr><td>${k}</td><td>${esc(scName(pair, name === "α" ? "cocycle" : "cycle", k) || "")}</td>
      <td class="mono">${esc(flatName(t, imgs[k]))}</td><td class="num">${imgs[k]}</td></tr>`).join("")}</tbody></table></div>`;
  return `<div class="pairmats">${side("α", pair.cocycle_embs, row.images1, t1, row.params1)}${side("β", pair.cycle_embs, row.images2, t2, row.params2)}</div>
    <p class="small">Global sign ${row.sign > 0 ? "+1" : "−1"}; ${row.n_exact} of the ${row.n_maps} (map pair, sign) combinations are exact${
      row.null_rate !== null ? `; ${kn("rickards_nullrate", "null rate")} ${row.null_rate}` : ""}.</p>`;
}

function fullMatrix(comp, b) {
  const M = comp.M[b];
  const t1 = comp.tables.Dco, t2 = comp.tables.Dcy;
  const head = `<tr><th></th>${M[0].map((_, j) => `<th class="mono">${esc(flatName(t2, j))}</th>`).join("")}</tr>`;
  const body = M.map((r, i) => `<tr><th class="mono">${esc(flatName(t1, i))}</th>${r.map((x) => `<td class="${cellClass(x, false)}">${show(x)}</td>`).join("")}</tr>`).join("");
  return `<details><summary>The full Int<sup>q</sup> matrix (${M.length} × ${M[0].length}) and the comparison embeddings</summary>
    <div class="scroll-x"><table class="mtx small">${head}${body}</table></div>
    <p class="small muted">Rows: the optimal embeddings of D<sub>co</sub> = ${comp.Dco} into the comparison order, columns: those of D<sub>cy</sub> = ${comp.Dcy},
      labelled {primes where the orientation differs from the first row}·class position (Q-Quadratic's sorted tables).</p>
    ${["Dco", "Dcy"].map((n) => `<details><summary>Embeddings of ${n === "Dco" ? comp.Dco : comp.Dcy}</summary><div class="bigval">${
      comp.tables[n].rows.map((row, r) => row.map((e, i) => `{${comp.tables[n].labels[r].join(",")}}·${i}: ${e}`).join("\n")).join("\n")}</div></details>`).join("")}
  </details>`;
}

function recordsTable(pair, parity, q) {
  const recs = pair.records.filter((r) => r.parity === parity);
  const rows = recs.map((r) => `<tr data-cell="${r.emb}.${r.cyc}"><td><a class="mono small" href="${ROOT}point.html?label=${encodeURIComponent(r.label)}">${esc(r.label)}</a></td>
    <td>${esc(r.source || "–")}</td><td class="small">${esc(r.lindep?.root || r.lindep?.status || "")}</td><td class="small">${esc(r.in_field?.status || "")}</td>
    <td class="small">${esc(r.certificate ? `${r.certificate.status} (${r.certificate.methods || "–"})` : "–")}</td>
    <td class="small">${r.location ? `k = ${r.location.k}, ζ<sub>${r.location.zeta_order}</sub>` : "–"}</td>
    <td class="mono small">${r.V[String(q)] ? esc(r.V[String(q)].map(show).join(" ")) : "–"}</td>
    <td>${r.both_sources ? (r.agree ? "✓" : "✗") : '<span class="muted">–</span>'}</td></tr>`).join("");
  return `<details><summary>${recs.length} records (J values of this parity)</summary><div class="scroll-x"><table class="tbl">
    <thead><tr><th>J value</th><th>${kn("rickards_levelB", "source")}</th><th>lindep</th><th>in-field</th><th>${kn("certificates", "certificate")}</th>
    <th>located</th><th>ord<sub>𝔓</sub> J at the primes above ${q}</th><th>sources agree</th></tr></thead><tbody>${rows}</tbody></table></div></details>`;
}

function setting(pair, comp, L) {
  const hyp = comp.tier === "core-hyp";
  const reasons = [];
  if (comp.case === "core" && !hyp) {
    if (comp.divides_discs) reasons.push(`q = ${comp.q} divides D<sub>co</sub>·D<sub>cy</sub> = ${pair.Dco}·${pair.Dcy}`);
    reasons.push(...(gcd(pair.Dco, pair.Dcy) > 1 ? [`D<sub>co</sub> and D<sub>cy</sub> are not coprime`] : []));
  }
  const text = {
    "core-hyp": `q = ${comp.q} is coprime to D·p·D<sub>co</sub>·D<sub>cy</sub> and the discriminants are coprime: the hypotheses of the conjecture hold.`,
    "core-outside": `The core algebra, but outside the hypotheses: ${reasons.join("; ")}.`,
    exploratory: `q = ${comp.q} divides D = ${pair.D}: the conjecture does not cover this case; it is compared with ${esc(algebraText(pair, comp))} as an exploration.`,
    diagnostics: `q = p: the analogue of Darmon–Vonk Thm. 3.26, with our own embeddings and weight b = ${L.b} (${kn("rickards_qp", "the case q = p")}).`,
  }[comp.tier];
  return `<p>${tierBadge(comp.tier)} ${text} q is ${esc(comp.split)}.</p>`;
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

function properties(pair, comp, res, L) {
  const ideals = pair.prime_ideals[String(comp.q)] || [];
  const ef = {};
  for (const x of ideals) ef[`(${x.e},${x.f})`] = (ef[`(${x.e},${x.f})`] || 0) + 1;
  const T = triplet(pair.triplet);
  return `<aside class="props"><h2>Properties</h2><dl>
    <dt>${kn("triplet", "triplet")}</dt><dd>${T.dot}</dd>
    <dt>${kn("discriminants", "D<sub>co</sub>, D<sub>cy</sub>")}</dt><dd>${pair.Dco}, ${pair.Dcy}</dd>
    <dt>q</dt><dd>${comp.q}</dd>
    <dt>${kn("rickards_tier", "tier")}</dt><dd>${tierBadge(comp.tier)} ${esc(TIERS[comp.tier].name)}</dd>
    <dt>${kn("rickards_int", "order")}</dt><dd class="small">${esc(algebraText(pair, comp))}</dd>
    ${res ? `<dt>${kn("rickards_parity", "parity")}</dt><dd>J<sub>${L.parity}</sub>${comp.case === "q=p" ? `, b = ${L.b}` : ""}</dd>
    <dt>${kn("rickards_verdict", "verdict")}</dt><dd>${verdictBadge(res.verdict)}</dd>` : ""}
    <dt>${kn("certificates", "H")}</dt><dd>degree ${pair.H_degree}</dd>
    <dt>primes of H above q</dt><dd>${ideals.length}: ${Object.entries(ef).map(([k, n]) => `${n}×${k}`).join(" ")} (e, f)</dd>
    <dt>${kn("padic_field", "precision")}</dt><dd>O(${pair.p}<sup>${pair.precision}</sup>)</dd>
  </dl></aside>`;
}

function related(pair, comp, L, meta) {
  const link = (lab, text) => `<a href="${PAGES}point.html?label=${encodeURIComponent(lab)}">${text}</a>`;
  const pars = ["p", "m", "e", "o"].filter((x) => comp.results?.[x]?.[L.b]);
  const otherQ = Object.entries(pair.comparisons).filter(([, c]) => c.results?.[L.parity]?.["1"] && c.tier === comp.tier)
    .map(([k, c]) => (k === L.key ? `<b>${esc(k.replace(":eichler", "e"))}</b>` : link(compLabel(pair, k, L.parity, "1"), esc(k.replace(":eichler", "e")))));
  const has = (lev, a, b) => meta.pairs.some((x) => x.triplet === lev && x.Dco === a && x.Dcy === b);
  const swapped = has(pair.triplet, pair.Dcy, pair.Dco) ? link(compLabel({ ...pair, Dco: pair.Dcy, Dcy: pair.Dco }, L.key, L.parity, L.b), "swapped pair") : null;
  const others = meta.triplets.filter((t) => t !== pair.triplet && has(t, pair.Dco, pair.Dcy))
    .map((t) => link(compLabel({ ...pair, triplet: t }, L.key, L.parity, L.b), `triplet ${triplet(t).dot}`));
  return `<h2>Related</h2><div class="kv">
    ${pars.length ? `<div>other parities</div><div>${pars.map((x) => (x === L.parity ? `<b>J<sub>${x}</sub></b>` : link(compLabel(pair, L.key, x, L.b), `J<sub>${x}</sub>`))).join(" · ")}</div>` : ""}
    ${comp.case === "q=p" && L.parity ? `<div>other weight</div><div>${link(compLabel(pair, L.key, L.parity, L.b === "0" ? "1" : "0"), `b = ${L.b === "0" ? 1 : 0}`)}</div>` : ""}
    ${L.parity && otherQ.length ? `<div>other q (same tier)</div><div>${otherQ.join(" · ")}</div>` : ""}
    <div>same comparison</div><div>${[swapped, ...others].filter(Boolean).join(" · ") || '<span class="muted">no swapped pair or other triplet</span>'}</div>
    <div>this pair</div><div><a href="${PAGES}browse.html?triplet=${pair.triplet}&pair=${pair.Dco}_${pair.Dcy}">all comparisons of (${pair.Dco}, ${pair.Dcy})</a> ·
      <a href="${ROOT}jvalues.html?triplet=${pair.triplet}&Dco=${pair.Dco}&Dcy=${pair.Dcy}">J values in the main database</a></div>
  </div>`;
}

function provenance(meta, res) {
  const r = meta.provenance.run || {};
  return `<h2>Provenance${ki("provenance")}</h2><div class="kv">
    <div>run</div><div class="small">${esc(r.timestamp || "")} · level-computations ${esc((r.level_computations_commit || "").slice(0, 8))} ·
      Q-Quadratic ${esc((r.qquadratic_commit || "").slice(0, 8))} · gp ${esc(r.gp_version || "")}, seed ${esc(r.gp_seed ?? "")}</div>
    <div>results file</div><div class="small mono">${esc(meta.provenance.results)} · sha256 ${esc(meta.provenance.results_sha256.slice(0, 16))}…</div>
    <div>export</div><div class="small">${esc(meta.provenance.exported)} · dvk-database ${esc((meta.provenance.code["dvk-database"].commit || "").slice(0, 8))}</div>
  </div>${res ? `<details><summary>The JSON record of this comparison</summary><div class="bigval" id="json"></div></details>` : ""}`;
}

function sectionCheck() {
  return `<h2 id="check">Check it yourself!${ki("rickards_selfcheck")}</h2>
  <div class="tabs" role="tablist" id="check-tabs">
    <button class="tab active" data-tab="run">Run here</button>
    <button class="tab" data-tab="val">PARI/GP: the valuations</button>
    <button class="tab" data-tab="int">gp + Q-Quadratic: Int<sup>q</sup></button>
  </div>
  <div class="tabpane" data-pane="run">
    <p class="small">Recompute ± M[α(a)][β(b)] in this page from the stored Int<sup>q</sup> matrix and the images of the maps, and compare it
      with every observed entry, at every prime of H above q.</p>
    <button class="btn primary" id="run-check">Run the check</button>
    <div class="kv" id="run-out"></div></div>
  <div class="tabpane" data-pane="val" hidden>
    <p class="small">Plain PARI/GP (in Sage: save it and run <code>gp.read("check.gp")</code>). It rebuilds each prime 𝔓 = (q, α) of H, takes the
      in-field element x of every J value from the main database, and compares ord<sub>𝔓</sub>(x) / (power · f) with the observed values
      of this page. J values that rest on the lindep alone are listed, not checked.</p>
    <button class="btn" id="copy-val">Copy</button>
    <pre class="bigval" id="val-code">Loading the in-field elements of the main database…</pre></div>
  <div class="tabpane" data-pane="int" hidden>
    <p class="small">Needs Rickards' <a href="https://github.com/JamesRickards-Canada/Q-Quadratic">Q-Quadratic</a> (PARI/GP 2.17). It rebuilds the
      comparison order from the algebra (a, b) and the basis of the order, recomputes Int<sup>q</sup> between the stored optimal embeddings,
      and compares it with the stored matrix and, prime by prime, with the observed valuations under the strong maps of this page.</p>
    <button class="btn" id="copy-int">Copy</button>
    <pre class="bigval" id="int-code"></pre></div>`;
}

async function main() {
  initKnowls();
  renderFooter();
  const label = new URLSearchParams(location.search).get("label");
  const mainEl = document.getElementById("main");
  const L = parseLabel(label);
  if (!L) {
    mainEl.innerHTML = `<p class="error">Malformed or missing label. Labels look like <code>5.6.1-77.92-q47-Jp</code>
      (<code>-q3e</code> for the Eichler order, <code>-b0</code> for the weight b = 0 at q = p).</p>`;
    return;
  }
  const [pair, meta] = await Promise.all([getPair(L.triplet, L.Dco, L.Dcy), getMeta()]);
  const comp = pair.comparisons[L.key];
  if (!comp) throw new Error(`no comparison ${label}`);
  const res = L.parity ? comp.results?.[L.parity]?.[L.b] : null;
  if (L.parity && !res) throw new Error(`no comparison ${label}`);
  document.title = `Comparison ${label}`;
  const T = triplet(pair.triplet);
  const M = comp.M?.[L.b];
  const rows = res ? res.rows : [];
  const tabs = rows.map((r, n) => `<button class="tab${n === 0 ? " active" : ""}" data-tab="r${n}">𝔓<sub>${r.prime}</sub>${r.e > 1 ? ` (${r.norm})` : ""}
    ${r.verdict === "exact" ? "✓" : r.verdict === "zero" ? "0" : "✗"}</button>`).join("");
  const panes = rows.map((r, n) => {
    const ideal = pair.prime_ideals[String(comp.q)][r.prime];
    return `<div class="tabpane" data-pane="r${n}"${n ? " hidden" : ""}>
      <p class="small">𝔓<sub>${r.prime}</sub> = (${comp.q}, α) with e = ${ideal.e}, f = ${ideal.f}${r.e > 1 ? `; ${kn("rickards_norm", r.norm === "q" ? "ord<sub>q</sub> = ord<sub>𝔓</sub>/e" : "ord<sub>𝔓</sub>")}` : ""}.
        Verdict at this prime: ${verdictBadge(r.verdict === "zero" ? "zero=zero" : r.verdict)}${r.mismatches !== null ? ` · ${r.mismatches} of ${r.entries} entries differ` : ""}${
        r.nonzero ? "" : " · the observed matrix is 0 here"}.</p>
      ${matrices(pair, r, M, L.parity)}
      ${mapsTable(pair, comp, r)}
    </div>`;
  }).join("");
  mainEl.innerHTML = `
    <p class="crumbs"><a href="${ROOT}investigations.html">Investigations</a> › <a href="${PAGES}">q-adic valuations and Rickards' intersection numbers</a> ›
      <a href="${PAGES}browse.html?triplet=${pair.triplet}&pair=${pair.Dco}_${pair.Dcy}">${T.dot} ${pair.Dco}_${pair.Dcy}</a> › ${esc(label)}</p>
    <div class="point-head"><h1>${esc(label)}</h1>${res ? verdictBadge(res.verdict) : ""}
      <button class="btn" id="copy-label">Copy label</button></div>
    <p class="muted">${L.parity ? `ord<sub>𝔓</sub> J<sub>${L.parity}</sub>` : "The valuations"} of the J values of the pair (${pair.Dco}, ${pair.Dcy}), triplet ${T.dot},
      at the primes 𝔓 of H above q = ${comp.q}, against Int<sup>q</sup> in ${esc(algebraText(pair, comp))}.</p>
    <div class="layout"><div>
      <h2>Setting${ki("rickards_tier")}</h2>
      ${setting(pair, comp, L)}
      ${comp.no_embeddings ? `<p>The comparison order has no optimal embedding of discriminant ${pair.Dco} or ${pair.Dcy}: there is nothing to compare.</p>` : `
      <h2>The comparison${ki("rickards_maps")}</h2>
      ${rows.length ? `<div class="tabs" role="tablist">${tabs}</div>${panes}` : ""}
      ${fullMatrix(comp, L.b)}
      <h2>Records${ki("rickards_levelB")}</h2>
      ${recordsTable(pair, L.parity, comp.q)}
      ${sectionCheck()}`}
      ${related(pair, comp, L, meta)}
      ${provenance(meta, res)}
    </div>${properties(pair, comp, res, L)}</div>`;
  if (res) document.getElementById("json").textContent = JSON.stringify(res, null, 1);
  document.getElementById("copy-label").addEventListener("click", () => copyText(() => label, "label"));
  document.getElementById("run-check")?.addEventListener("click", () => {
    const t = performance.now();
    const out = rows.map((r) => ({ r, c: jsCheck(M, r) }));
    const ms = performance.now() - t;
    document.getElementById("run-out").innerHTML = out.map(({ r, c }) => `<div>𝔓<sub>${r.prime}</sub>${r.e > 1 ? ` (${r.norm})` : ""}</div><div>${
      !c ? "no strong map pair" : c.mismatches.length === 0 ? `${c.equal}/${c.n} entries equal ✓` :
        `${c.equal}/${c.n} equal; differ at ${c.mismatches.slice(0, 6).map((x) => `(${x.a}, ${x.b}): ${show(x.v)} vs ${show(x.m)}`).join(", ")}${c.mismatches.length > 6 ? ", …" : ""}`}${
      c && !c.consistent ? ' <span class="badge bad">differs from the stored verdict</span>' : ""}</div>`).join("") +
      `<div>time</div><div>${ms.toFixed(1)} ms</div>`;
  });
  if (res) {
    const intCode = gpIntSnippet(pair, comp, res, L.b, label);
    document.getElementById("int-code").textContent = intCode;
    document.getElementById("copy-int").addEventListener("click", () => copyText(() => intCode, "gp + Q-Quadratic check"));
    let valCode = null;
    const loadVal = async () => {
      if (valCode === null) valCode = gpValuationSnippet(pair, await getJSON(pairPath(pair.triplet, pair.Dco, pair.Dcy)), comp, res, label);
      return valCode;
    };
    document.querySelector('#check-tabs [data-tab="val"]').addEventListener("click", () => loadVal()
      .then((c) => { document.getElementById("val-code").textContent = c; })
      .catch((e) => { document.getElementById("val-code").textContent = `Could not load the main database: ${e.message}`; }));
    document.getElementById("copy-val").addEventListener("click", () => copyText(loadVal, "PARI/GP check"));
  }
  wireTabs(mainEl);
  mainEl.querySelectorAll("table.mtx td[data-cell]").forEach((td) => {
    const twins = () => mainEl.querySelectorAll(`.tabpane:not([hidden]) td[data-cell="${td.dataset.cell}"], tr[data-cell="${td.dataset.cell}"] td`);
    td.addEventListener("mouseenter", () => twins().forEach((x) => x.classList.add("hl")));
    td.addEventListener("mouseleave", () => twins().forEach((x) => x.classList.remove("hl")));
  });
  perfMark("ready_ms", T0);
}

main().catch((e) => {
  document.getElementById("main").innerHTML = `<p class="error">Could not load this comparison: ${esc(e.message)}</p>`;
  console.error(e);
});
