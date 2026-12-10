// Page of one Hecke-acted value: investigations/rising/point.html?label=5.6.1-Dco.D-i.j-Jp-T<l>[c]
import { getCatalog, copyText, esc, tex, padicTex, shortDigits, renderFooter, perfMark } from "./common.js";
import { initKnowls, kn, ki } from "./knowl-ui.js";
import { getPair, getMeta, parsePoint, constituents, sageSnippet, pythonSnippet, jsCheck, sagebrushLink, expTex,
  statusBadge, KIND, quatTex, RISING, ROOT } from "./rising.js";

const T0 = performance.now();
const CL = "#1f5fbf";
const C1 = "#b25e00";
const MAX_SHOWN = 4; // conductor-l factors written out in full; longer fibres show the first 2, ⋯, the last one
let IN_MAIN = false; // whether the main database has the pair (Dco, D) (conductor-1 values link there)

/** Sage's string of a unit of Q(sqrt d) in the generator a = sqrt(d) (d = D or D/4) -> TeX, e.g. "1/2*a - 9/2". */
function epsTex(s, D) {
  const d = D % 4 === 1 ? D : D / 4;
  return s.replace(/(\d+)\/(\d+)\*a/g, "\\tfrac{$1}{$2}\\sqrt{" + d + "}").replace(/(\d+)\*a/g, "$1\\sqrt{" + d + "}")
    .replace(/\ba\b/g, "\\sqrt{" + d + "}").replace(/(\d+)\/(\d+)/g, "\\tfrac{$1}{$2}");
}

const discTex = (D, l) => `${D}\\cdot ${l}^2`;
const zetaTex = (d) => (d === 1 ? "" : d === 2 ? "(-1)\\cdot" : d ? `\\zeta_{${d}}\\cdot` : "\\zeta\\cdot");

function lhsTex(pt, D) {
  return pt.side === "cycle" ? `J(\\varphi,\\; T_{${pt.l}}\\Delta_{${D},${pt.e}})` : `J(T_{${pt.l}}\\varphi,\\; \\Delta_{${D},${pt.e}})`;
}

function formulaTex(pair, pt, cs) {
  const D = pair.D;
  const rl = cs.filter((c) => c.role === "l");
  const r1 = cs.filter((c) => c.role === "1");
  const fac = (c) => `J(\\Delta_{${c.role === "l" ? discTex(D, pt.l) : D},${c.k}})${expTex(c.E)}`;
  const lpart = rl.length <= MAX_SHOWN ? rl.map(fac).join("\\,")
    : [...rl.slice(0, 2).map(fac), "\\cdots", fac(rl[rl.length - 1])].join("\\,");
  const lbrace = `\\textcolor{${CL}}{\\underbrace{${lpart}}_{\\text{fibre of }\\psi_{${pt.e}}:\\ ${pt.fibre}\\text{ class${pt.fibre > 1 ? "es" : ""}, conductor }${pt.l}}}`;
  const onebrace = r1.length ? `\\;\\cdot\\;\\textcolor{${C1}}{\\underbrace{${r1.map(fac).join("\\,")}}_{[\\mathfrak l]\\psi_{${pt.e}}${pt.kron === 1 ? `,\\ [\\bar{\\mathfrak l}]\\psi_{${pt.e}}` : ""}}}` : "";
  return `${lhsTex(pt, D)} \\;=\\; ${zetaTex(pt.zeta_order)}\\; ${lbrace}${onebrace}`;
}

function vecRow(c, emb) {
  return `<span data-tex="${esc(quatTex(emb))}"></span>`;
}

function constituentTables(pair, pt, cs) {
  const p = pair.padic_field.p;
  const disc = pair.D * pt.l * pt.l;
  const embL = pair.embeddings.rising[String(disc)] || [];
  const embB = pair.embeddings.base;
  const valLink = (v) => `<a class="mono small" href="${RISING}value.html?label=${encodeURIComponent(v.label)}">${esc(v.label)}</a>`;
  const rowsL = cs.filter((c) => c.role === "l").map((c) => `<tr data-k="l${c.k}">
      <td>${c.k}</td><td>${valLink(c.value)}</td><td class="num">${c.E}</td>
      ${pt.q === -1 ? `<td class="num">${c.member ?? "–"}</td>` : ""}
      <td>${vecRow(c, embL[c.k])}</td><td class="num">${c.value.J.v}</td><td class="num">${c.value.factor}</td>
      <td class="mono small">${esc(shortDigits(c.value.J.u[0], 10))}</td></tr>`).join("");
  const roles = pt.kron === 0 ? ["[𝔩]ψ"] : ["[𝔩]ψ", "[𝔩̄]ψ"];
  const rows1 = cs.filter((c) => c.role === "1").map((c) => `<tr data-k="b${c.k}">
      <td>${c.k}</td><td>${valLink(c.value)}${IN_MAIN ? ` <a class="small" href="${ROOT}point.html?label=${encodeURIComponent(c.value.label)}" title="the same value in the main database">main DB</a>` : ""}</td>
      <td class="num">${c.E}</td><td class="small">${c.E === 2 ? roles.join(", ") : roles[0]}${pt.kron === 1 && c.E === 1 ? " (one of the two)" : ""}</td>
      <td>${vecRow(c, embB[c.k])}</td><td class="num">${c.value.J.v}</td><td class="num">${c.value.factor}</td>
      <td class="mono small">${esc(shortDigits(c.value.J.u[0], 10))}</td></tr>`).join("");
  return `
  <h3 style="color:${CL}">Conductor-${pt.l} constituents: J(Δ<sub>φ</sub>) for φ of discriminant ${pair.D}·${pt.l}² = ${disc}${ki("rising_fibre")}</h3>
  <div class="scroll-x"><table class="tbl">
    <thead><tr><th>k</th><th>label</th><th>exponent</th>${pt.q === -1 ? `<th>${kn("rising_orientation", "fibre member")}</th>` : ""}
      <th>φ<sub>k</sub>(w), w = ${disc % 2 ? `(1 + √${disc})/2` : `√${disc}/2`}</th><th>v(J)</th><th>factor</th><th>u<sub>0</sub> (digits)</th></tr></thead>
    <tbody>${rowsL}</tbody></table></div>
  <p class="small muted">${pt.fibre} of the ${pt.n_rising} optimal embeddings of discriminant ${disc} (all cocycle-${pt.i} values of that
    discriminant are on the <a href="${RISING}value.html?label=${encodeURIComponent(cs.find((c) => c.role === "l")?.value.label || "")}">value pages</a>).</p>
  <h3 style="color:${C1}">Conductor-1 constituents: J(Δ<sub>ψ'</sub>) for ψ' of discriminant ${pair.D}${ki("rising_narrow")}</h3>
  ${rows1 ? `<div class="scroll-x"><table class="tbl">
    <thead><tr><th>e'</th><th>label</th><th>multiplicity</th><th>role</th><th>ψ'(w), w = ${pair.D % 2 ? `(1 + √${pair.D})/2` : `√${pair.D}/2`}</th><th>v(J)</th><th>factor</th><th>u<sub>0</sub> (digits)</th></tr></thead>
    <tbody>${rows1}</tbody></table></div>` : `<p class="small">None: ℓ = ${pt.l} is inert in ℚ(√${pair.D}), so no neighbour of ψ<sub>${pt.e}</sub> is optimal for 𝒪<sub>${pair.D}</sub>.</p>`}`;
}

function sectionChecks(pair, pt, cs) {
  const nl = cs.filter((c) => c.role === "l").length;
  const m1 = cs.filter((c) => c.role === "1").reduce((s, c) => s + Math.abs(c.E), 0);
  const kr = { 1: "+1", "-1": "−1", 0: "0" }[pt.kron];
  return `
  <h2>Checks${ki("rising_check")}</h2>
  <div class="kv">
    <div>decomposition</div><div>${statusBadge(pt.status)} J(T)/∏ is ${pt.zeta_order ? `a root of unity of order ${pt.zeta_order}` : "<b>not</b> a root of unity"},
      to the full precision (5<sup>${pt.J.prec}</sup>)</div>
    <div>${kn("rising_check", "control")}</div><div>${pt.control_vacuous ? "vacuous: the product with the conductor-ℓ exponents reversed is a root of unity too" :
      "the product with the conductor-ℓ exponents reversed is not a root of unity"}</div>
    <div>fibre size</div><div>(ℓ − (D/ℓ)) / u<sub>ℓ</sub> = (${pt.l} − (${kr})) / ${pt.u_l} = ${pt.fibre}; classes in the product: ${nl} ${nl === pt.fibre ? "✓" : "✗"}</div>
    <div>conductor-1 part</div><div>1 + (D/ℓ) = ${1 + pt.kron} neighbour${1 + pt.kron === 1 ? "" : "s"}; in the product: ${m1} ${m1 === 1 + pt.kron ? "✓" : "✗"}</div>
    ${pt.side === "cocycle" ? `<div>${kn("rising_side", "equivariance")}</div><div>J(T<sub>ℓ</sub>φ, Δ) / J(φ, T<sub>ℓ</sub>Δ) (factor-normalized) ${
      pt.equivariance_zeta_order ? `is a root of unity of order ${pt.equivariance_zeta_order}` : "is not a root of unity"}</div>` : ""}
    <div>${kn("rising_orientation", "conventions")}</div><div>u = ${pt.u}, q = ${pt.q}${pt.q === -1 ? ": each fibre member φ enters as J(Δ<sub>φ̄</sub>)<sup>−u</sup>, written on the stored class of φ̄" : ""}</div>
  </div>`;
}

function sectionValue(pair, pt) {
  const f = pair.padic_field;
  return `
  <h2>Value${ki("padic_field")}</h2>
  <p>K = ℚ<sub>${f.p}</sub>(g), <code>Qp(${f.p}, ${f.cap}).extension(${esc(f.modulus)})</code>. Stored: u = J<sup>factor</sup> with factor ${pt.factor}.</p>
  <div class="formula" data-tex-display="${esc(`u = ${padicTex(pt.J, f.p, 6)}`)}"></div>
  <details><summary>All digits</summary>${pt.J.u.map((x, k) => `<p class="small muted">u<sub>${k}</sub></p><div class="bigval">${esc(x)}</div>`).join("")}</details>`;
}

function sectionCheck() {
  return `
  <h2 id="check">Check it yourself!${ki("rising_selfcheck")}</h2>
  <div class="tabs" role="tablist">
    <button class="tab active" data-tab="sage">SageMath</button>
    <button class="tab" data-tab="run">Run here</button>
    <button class="tab" data-tab="python">Python / Sagebrush</button>
  </div>
  <div class="tabpane" data-pane="sage">
    <p class="small">Paste into SageMath. It rebuilds every value exactly and divides.</p>
    <button class="btn" id="copy-sage2">Copy</button>
    <pre class="bigval" id="sage-code"></pre></div>
  <div class="tabpane" data-pane="run" hidden>
    <p class="small">The same check in this page, with integers modulo 5<sup>N</sup> (no p-adic library): multiplication in
      ℤ/5<sup>N</sup>[g], the valuation, and the order of the quotient as a root of unity.</p>
    <button class="btn primary" id="run-check">Run the check</button>
    <div class="kv" id="run-out"></div></div>
  <div class="tabpane" data-pane="python" hidden>
    <p class="small">Plain Python (no Sage needed), the same integer-only check. <a id="sagebrush" target="_blank" rel="noopener">Open in Sagebrush ↗</a>
      (a notebook in your browser; nothing runs until you press Run, and nothing is uploaded).</p>
    <button class="btn" id="copy-py">Copy</button>
    <pre class="bigval" id="py-code"></pre></div>`;
}

async function sectionRelated(pair, pt, catalog) {
  const L = (side, i, e, l) => `5.6.1-${pair.Dco}.${pair.D}-${i}.${e}-Jp-T${l}${side === "cocycle" ? "c" : ""}`;
  const has = (side, i, e, l) => pair.points.some((x) => x.side === side && x.i === i && x.e === e && x.l === l);
  const link = (lab, text) => `<a href="${RISING}point.html?label=${encodeURIComponent(lab)}">${text}</a>`;
  const ells = [...new Set(pair.points.filter((x) => x.side === pt.side && x.i === pt.i && x.e === pt.e).map((x) => x.l))].sort((a, b) => a - b);
  const embs = [...new Set(pair.points.filter((x) => x.side === pt.side && x.i === pt.i && x.l === pt.l).map((x) => x.e))].sort((a, b) => a - b);
  const other = pt.side === "cycle" ? "cocycle" : "cycle";
  const mainPairs = catalog.kinds.jvalues.levels["5_6_1"].pairs;
  const swapped = mainPairs.some((x) => x.Dco === pair.D && x.Dcy === pair.Dco);
  return `
  <h2>Related</h2>
  <div class="kv">
    <div>other primes</div><div>${ells.map((l) => (l === pt.l ? `<b>T<sub>${l}</sub></b>` : link(L(pt.side, pt.i, pt.e, l), `T<sub>${l}</sub>`))).join(" · ")}</div>
    <div>other cycle embeddings</div><div>${embs.map((e) => (e === pt.e ? `<b>${e}</b>` : link(L(pt.side, pt.i, e, pt.l), e))).join(" · ")}</div>
    <div>Hecke operator on the ${other}</div><div>${has(other, pt.i, pt.e, pt.l) ? link(L(other, pt.i, pt.e, pt.l), L(other, pt.i, pt.e, pt.l)) : '<span class="muted">not computed</span>'}</div>
    <div>this pair</div><div><a href="${RISING}browse.html?pair=${pair.Dco}_${pair.D}">all ${pair.points.length} values of (${pair.Dco}, ${pair.D})</a></div>
    <div>main database</div><div><a href="${ROOT}jvalues.html?triplet=5_6_1&Dco=${pair.Dco}&Dcy=${pair.D}">J values of (${pair.Dco}, ${pair.D})</a>${
      swapped ? ` · <a href="${ROOT}jvalues.html?triplet=5_6_1&Dco=${pair.D}&Dcy=${pair.Dco}">swapped pair</a>` : ""}</div>
  </div>`;
}

function sectionProvenance(pair, pt, meta) {
  const run = pair.runs[pt.run];
  return `
  <h2>Provenance${ki("provenance")}</h2>
  <div class="kv">
    <div>source</div><div>${esc(pt.source)} (precision ${pair.precision})</div>
    <div>Hecke file</div><div class="mono small">${esc(pt.hecke_file)} · session ${esc(pt.hecke_session || "?")}</div>
    <div>conductor-ℓ values</div><div class="mono small">${esc(run.rising_files[String(pt.l)] || "")} · session ${esc(run.rising_session)}</div>
    <div>export</div><div class="small">${esc(meta.provenance.exported)} · dvk-database ${esc((meta.provenance.code["dvk-database"].commit || "").slice(0, 8))} ·
      investigations ${esc((meta.provenance.code.investigations.commit || "").slice(0, 8))}</div>
  </div>
  <details><summary>The JSON record of this value</summary><div class="bigval" id="json"></div></details>`;
}

function properties(pair, pt) {
  const n = pair.narrow;
  return `
  <aside class="props">
    <h2>Properties</h2>
    <dl>
      <dt>${kn("triplet", "triplet")}</dt><dd>5.6.1</dd>
      <dt>${kn("discriminants", "D<sub>co</sub>")}</dt><dd>${pair.Dco} (embedding ${pt.i})</dd>
      <dt>${kn("discriminants", "D<sub>cy</sub>")}</dt><dd>${pair.D} (embedding ${pt.e})</dd>
      <dt>${kn("rising_side", "acting on")}</dt><dd>the ${pt.side}</dd>
      <dt>${kn("rising_model", "ℓ")}</dt><dd>${pt.l}, ${KIND[pt.kron]} in ℚ(√${pair.D})</dd>
      <dt>${kn("rising_fibre", "u<sub>ℓ</sub>")}</dt><dd>${pt.u_l}</dd>
      <dt>${kn("rising_fibre", "fibre")}</dt><dd>${pt.fibre} of ${pt.n_rising}</dd>
      <dt>${kn("rising_narrow", "h, h<sup>+</sup>")}</dt><dd>${n.h}, ${n.hplus}${n.Clplus.length ? ` (${n.Clplus.map((c) => "C" + c).join("×")})` : ""}</dd>
      <dt>ε</dt><dd class="small"><span data-tex="${esc(epsTex(n.eps, pair.D))}"></span> (norm ${n.eps_norm > 0 ? "+1" : "−1"})</dd>
      <dt>${kn("rising_orientation", "u, q")}</dt><dd>${pt.u}, ${pt.q}</dd>
      <dt>${kn("rising_check", "ζ")}</dt><dd>${pt.zeta_order ? `order ${pt.zeta_order}` : "–"}</dd>
      <dt>${kn("rising_check", "check")}</dt><dd>${statusBadge(pt.status)}</dd>
      <dt>${kn("padic_field", "precision")}</dt><dd>O(5<sup>${pt.J.prec}</sup>)</dd>
    </dl>
  </aside>`;
}

function wireTabs(root) {
  root.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
    root.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === b));
    root.querySelectorAll(".tabpane").forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
  }));
}

function wireHighlight(root) {
  // hovering a constituent row highlights it (and vice versa from the formula is not possible with KaTeX output)
  root.querySelectorAll("tr[data-k]").forEach((tr) => {
    tr.addEventListener("mouseenter", () => tr.classList.add("hl"));
    tr.addEventListener("mouseleave", () => tr.classList.remove("hl"));
  });
}

async function main() {
  initKnowls();
  renderFooter();
  const label = new URLSearchParams(location.search).get("label");
  const mainEl = document.getElementById("main");
  const L = parsePoint(label);
  if (!L) {
    mainEl.innerHTML = `<p class="error">Malformed or missing label. Labels look like <code>5.6.1-53.77-0.0-Jp-T7</code> (append <code>c</code> for the Hecke operator on the cocycle).</p>`;
    return;
  }
  const [pair, meta, catalog] = await Promise.all([getPair(L.Dco, L.D), getMeta(), getCatalog()]);
  const pt = pair.points.find((x) => x.side === L.side && x.i === L.i && x.e === L.e && x.l === L.l);
  if (!pt) throw new Error(`no value ${label}`);
  document.title = `Hecke-acted value ${label}`;
  const cs = constituents(pair, pt);
  IN_MAIN = catalog.kinds.jvalues.levels["5_6_1"].pairs.some((x) => x.Dco === pair.Dco && x.Dcy === pair.D);
  mainEl.innerHTML = `
    <p class="crumbs"><a href="${ROOT}investigations.html">Investigations</a> › <a href="${RISING}">Hecke operators as discriminant rising</a> ›
      <a href="${RISING}browse.html?pair=${pair.Dco}_${pair.D}">${pair.Dco}_${pair.D}</a> › ${esc(label)}</p>
    <div class="point-head">
      <h1>${esc(label)}</h1>
      <button class="btn primary" id="copy-sage">Copy Sage check</button>
      <button class="btn" id="copy-label">Copy label</button>
    </div>
    <p class="muted">The value of the cocycle of discriminant ${pair.Dco} (embedding ${pt.i}) at the cycle of discriminant ${pair.D}
      (embedding ψ<sub>${pt.e}</sub>), with the Hecke operator T<sub>${pt.l}</sub> acting on the ${pt.side}; triplet 5.6.1, parity J<sup>+</sup>.</p>
    <div class="layout">
      <div>
        <h2>Decomposition${ki("rising_model")}</h2>
        <div class="formula big" id="formula"></div>
        <p class="small">ψ<sub>${pt.e}</sub>(w) = <span data-tex="${esc(quatTex(pair.embeddings.base[pt.e]))}"></span>
          with w = ${pair.D % 2 ? `(1 + √${pair.D})/2` : `√${pair.D}/2`}. ${pt.kron === 0 ? `ℓ = ${pt.l} is ramified in ℚ(√${pair.D}): one conductor-1 neighbour.` :
          pt.kron === 1 ? `ℓ = ${pt.l} splits in ℚ(√${pair.D}): two conductor-1 neighbours [𝔩]ψ, [𝔩̄]ψ.` : `ℓ = ${pt.l} is inert in ℚ(√${pair.D}).`}
          ${pt.q === -1 ? `Here q = −1: the fibre members are written on the stored classes of their conjugates (column “fibre member”).` : ""}</p>
        ${constituentTables(pair, pt, cs)}
        ${sectionChecks(pair, pt, cs)}
        ${sectionValue(pair, pt)}
        ${sectionCheck()}
        ${await sectionRelated(pair, pt, catalog)}
        ${sectionProvenance(pair, pt, meta)}
      </div>
      ${properties(pair, pt)}
    </div>`;
  tex(document.getElementById("formula"), formulaTex(pair, pt, cs), true);
  mainEl.querySelectorAll("[data-tex]").forEach((el) => tex(el, el.dataset.tex));
  mainEl.querySelectorAll("[data-tex-display]").forEach((el) => tex(el, el.dataset.texDisplay, true));
  const sage = sageSnippet(pair, pt, label);
  const py = pythonSnippet(pair, pt, label);
  document.getElementById("sage-code").textContent = sage;
  document.getElementById("py-code").textContent = py;
  document.getElementById("json").textContent = JSON.stringify(pt, null, 1);
  document.getElementById("copy-sage").addEventListener("click", () => copyText(() => sage, "Sage check"));
  document.getElementById("copy-sage2").addEventListener("click", () => copyText(() => sage, "Sage check"));
  document.getElementById("copy-py").addEventListener("click", () => copyText(() => py, "Python check"));
  document.getElementById("copy-label").addEventListener("click", () => copyText(() => label, "label"));
  document.getElementById("run-check").addEventListener("click", () => {
    const t = performance.now();
    const r = jsCheck(pair, pt);
    const ms = performance.now() - t;
    document.getElementById("run-out").innerHTML = `
      <div>valuation</div><div>${r.valuation} ${r.valuation === 0 ? "✓" : "✗"}</div>
      <div>root of unity</div><div>${r.order ? `yes, of order ${r.order} ✓` : "no ✗"} (stored: ${pt.zeta_order ?? "none"})</div>
      <div>digits</div><div>modulo 5<sup>${r.digits}</sup> · ${ms.toFixed(0)} ms</div>`;
  });
  sagebrushLink(py).then((u) => { document.getElementById("sagebrush").href = u; })
    .catch(() => { document.getElementById("sagebrush").replaceWith("(this browser cannot build the Sagebrush link)"); });
  wireTabs(mainEl);
  wireHighlight(mainEl);
  perfMark("ready_ms", T0);
}

main().catch((e) => {
  document.getElementById("main").innerHTML = `<p class="error">Could not load this value: ${esc(e.message)}</p>`;
  console.error(e);
});
