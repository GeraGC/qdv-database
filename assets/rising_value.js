// Page of one constituent value: investigations/rising/value.html?label=p.D.N-Dco.disc-i.k-Jp, for disc = D (conductor 1) or D l^2.
import { getCatalog, copyText, esc, tex, padicTex, renderFooter } from "./common.js";
import { initKnowls, kn, ki } from "./knowl-ui.js";
import { triplet } from "./inv_common.js";
import { getPair, getMeta, parseValue, pointLabel, quatTex, RISING, ROOT } from "./rising.js";

function sageValue(v, f) {
  const terms = v.J.u.map((c, n) => (c === "0" ? null : n === 0 ? c : n === 1 ? `${c}*g` : `${c}*g^${n}`)).filter(Boolean);
  const unit = terms.join(" + ") || "0";
  const rel = v.J.prec - v.J.v;
  const val = v.J.v ? `${f.p}^(${v.J.v})*K(${unit}).add_bigoh(${rel})` : `K(${unit}).add_bigoh(${rel})`;
  return `R.<x> = QQ[]; K.<g> = Qp(${f.p}, ${f.cap}).extension(${f.modulus}); u = ${val}  # ${v.label}, u = J^${v.factor}`;
}

async function main() {
  initKnowls();
  renderFooter();
  const label = new URLSearchParams(location.search).get("label");
  const mainEl = document.getElementById("main");
  const V = parseValue(label);
  if (!V) { mainEl.innerHTML = `<p class="error">Malformed or missing label (e.g. <code>5.6.1-53.3773-0.5-Jp</code>).</p>`; return; }
  const [meta, catalog] = await Promise.all([getMeta(), getCatalog()]);
  // the pair (Dco, D) holding this discriminant: D itself, or D l^2 with l among the primes of the pair
  let pair = null;
  let l = null;
  for (const ps of meta.pairs.filter((x) => x.Dco === V.Dco)) {
    const r = V.disc / ps.D;
    const s = Math.round(Math.sqrt(r));
    if (Number.isInteger(r) && s * s === r) {
      pair = await getPair(ps.Dco, ps.D);
      l = s === 1 ? 0 : s;
      if (l === 0 || pair.values.rising[V.i]?.[l]) break;
      pair = null;
    }
  }
  if (!pair) throw new Error(`no stored value ${label}`);
  const v = l === 0 ? pair.values.base[V.i]?.[V.k] : pair.values.rising[V.i][l][V.k];
  if (!v) throw new Error(`no stored value ${label}`);
  const f = pair.padic_field;
  const emb = l === 0 ? pair.embeddings.base[V.k] : pair.embeddings.rising[String(V.disc)][V.k];
  // the Hecke-acted values this value enters
  const uses = pair.points.filter((pt) => pt.i === V.i && (l === 0 ? String(V.k) in pt.pred.base : pt.l === l && String(V.k) in pt.pred.rising))
    .map((pt) => {
      const lab = pointLabel(pair, pt.side, pt.i, pt.e, pt.l);
      const E = l === 0 ? pt.pred.base[V.k] : pt.pred.rising[V.k];
      const member = l ? (pt.classes || []).find(([, k]) => k === V.k) : null;
      return `<tr><td><a class="mono small" href="${RISING}point.html?label=${encodeURIComponent(lab)}">${esc(lab)}</a></td><td class="num">${E}</td>
        <td>${pt.side}</td><td>${member && member[0] !== member[1] ? `conjugate of fibre member ${member[0]}` : ""}</td></tr>`;
    });
  const inMain = l === 0 && (catalog.kinds.jvalues.levels[pair.triplet]?.pairs || []).some((x) => x.Dco === pair.Dco && x.Dcy === pair.D);
  document.title = `Value ${label}`;
  mainEl.innerHTML = `
    <p class="crumbs"><a href="${ROOT}investigations.html">Investigations</a> › <a href="${RISING}">Hecke operators as discriminant rising</a> › ${esc(label)}</p>
    <div class="point-head"><h1>${esc(label)}</h1><button class="btn primary" id="copy-sage">Copy Sage line</button></div>
    <p class="muted">J<sup>+</sup> of the cocycle of discriminant ${pair.Dco} (embedding ${V.i}) at the cycle of the optimal embedding ${V.k} of the order of
      discriminant ${V.disc}${l ? ` = ${pair.D}·${l}², conductor ${l} in ℚ(√${pair.D})` : ` (conductor 1)`}.${inMain ? ` The same value in the main database:
      <a href="${ROOT}point.html?label=${encodeURIComponent(label)}">${esc(label)}</a>.` : ""}</p>
    <h2>Embedding${ki("embeddings")}</h2>
    <p>φ(w) = <span data-tex="${esc(quatTex(emb))}"></span> in the basis 1, i, j, k of B = ${triplet(pair.triplet).algebra}, w = ${V.disc % 2 ? `(1 + √${V.disc})/2` : `√${V.disc}/2`}.</p>
    <h2>Value${ki("padic_field")}</h2>
    <p>Stored u = J<sup>${v.factor}</sup>, v(u) = ${v.J.v}.</p>
    <div class="formula" data-tex-display="${esc(`u = ${padicTex(v.J, f.p, 6)}`)}"></div>
    <details><summary>All digits</summary>${v.J.u.map((x, k) => `<p class="small muted">u<sub>${k}</sub></p><div class="bigval">${esc(x)}</div>`).join("")}</details>
    <h2>Enters ${uses.length} Hecke-acted value${uses.length === 1 ? "" : "s"}${ki("rising_fibre")}</h2>
    <div class="scroll-x"><table class="tbl"><thead><tr><th>value</th><th>exponent</th><th>acting on</th><th></th></tr></thead><tbody>${uses.join("")}</tbody></table></div>
    <h2>Sage${ki("sage")}</h2><div class="bigval" id="sage"></div>`;
  mainEl.querySelectorAll("[data-tex]").forEach((el) => tex(el, el.dataset.tex));
  mainEl.querySelectorAll("[data-tex-display]").forEach((el) => tex(el, el.dataset.texDisplay, true));
  const line = sageValue(v, f);
  document.getElementById("sage").textContent = line;
  document.getElementById("copy-sage").addEventListener("click", () => copyText(() => line + "\n", "Sage line"));
}

main().catch((e) => {
  document.getElementById("main").innerHTML = `<p class="error">Could not load this value: ${esc(e.message)}</p>`;
  console.error(e);
});
