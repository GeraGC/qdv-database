// Shared code of the investigation "q-adic valuations and Rickards' intersection numbers" (investigations/rickards/*.html):
// labels, data, verdict badges, the matrices of a comparison and the in-page check V = sign · M[α(a)][β(b)].
// Data files: data/investigations/h_rickards/{index,meta}.json and pairs/<level>_<Dco>_<Dcy>.json (SCHEMA.md, "Investigations").
import { getJSON, ROOT } from "./common.js";
import { badgeFor, triplet } from "./inv_common.js";

/** The folder of the pages of this investigation (index, browse, point). */
export const PAGES = ROOT + "investigations/rickards/";
export { ROOT };

export const BASE = "investigations/h_rickards/";
export const getMeta = () => getJSON(BASE + "meta.json");
export const getIndex = () => getJSON(BASE + "index.json");
export const getPair = (level, Dco, Dcy) => getJSON(`${BASE}pairs/${level}_${Dco}_${Dcy}.json`);

const LABEL_RE = /^(\d+)\.(\d+)\.(\d+)-(\d+)\.(\d+)-q(\d+)(e?)(?:-J([pmeo])(-b0)?)?$/;

/** "5.6.1-77.92-q47-Jp" -> {triplet, Dco, Dcy, q, eichler, key ("47" | "3:eichler"), parity (null without), b ("0" | "1")}. */
export function parseLabel(label) {
  const m = LABEL_RE.exec(label || "");
  if (!m) return null;
  return { triplet: `${m[1]}_${m[2]}_${m[3]}`, Dco: +m[4], Dcy: +m[5], q: +m[6], eichler: !!m[7],
    key: m[7] ? `${m[6]}:eichler` : m[6], parity: m[8] || null, b: m[9] ? "0" : "1" };
}

/** The label of a comparison of a pair file: key "q" or "q:eichler", parity, b. */
export function compLabel(pair, key, parity, b) {
  const [q, variant] = key.split(":");
  const base = `${triplet(pair.triplet).dot}-${pair.Dco}.${pair.Dcy}-q${q}${variant === "eichler" ? "e" : ""}`;
  return parity ? `${base}-J${parity}${String(b) === "0" ? "-b0" : ""}` : base;
}

/** The main-database label of the J value (a, b) of a parity. */
export const pointLabel = (pair, a, b, parity) => `${triplet(pair.triplet).dot}-${pair.Dco}.${pair.Dcy}-${a}.${b}-J${parity}`;

export const verdictBadge = badgeFor({ exact: "ok", "zero=zero": "info", mismatch: "bad", mixed: "warn", weak: "warn",
  "no embeddings": "muted", "gp timeout": "muted" });

export const TIERS = {
  "core-hyp": { name: "core, under the hypotheses", short: "core", cls: "ok" },
  "core-outside": { name: "core, outside the hypotheses", short: "core (outside)", cls: "warn" },
  exploratory: { name: "exploratory (q | D)", short: "exploratory", cls: "muted" },
  diagnostics: { name: "diagnostics (q = p)", short: "diagnostics", cls: "muted" },
};
export const tierBadge = (t) => `<span class="badge ${TIERS[t]?.cls || ""}">${TIERS[t]?.short || t}</span>`;

/** The comparison algebra or order of a comparison entry of a pair file, as text. */
export function algebraText(pair, comp) {
  const disc = comp.ramified.reduce((a, b) => a * b, 1);
  if (comp.case === "q=p") return `the stored order EO_${pair.D}_${pair.N} of B = B_${pair.D} (our own embeddings)`;
  const alg = `the quaternion algebra of discriminant ${disc} (ramified at ${comp.ramified.join(", ")})`;
  return comp.variant === "eichler" ? `an Eichler order of level ${comp.q} in a maximal order of ${alg}` : `a maximal order of ${alg}`;
}

/** A stored observed value (int, "a/b" or null) -> number or null (for colouring). */
export const numOf = (v) => (v === null || v === undefined ? null : typeof v === "number" ? v : (([a, b]) => a / b)(String(v).split("/").map(Number)));

/** Row labels of a flattened table: "{2,47}·1" (orientation primes, class position from 0). */
export function flatName(table, n) {
  const [r, i] = table.flat[n];
  return `{${table.labels[r].join(",")}}·${i}`;
}

/** The (S, c) label of our embedding (sc_labels of the main database), e.g. "({2,3}, 1)"; null if unknown. */
export function scName(pair, side, k) {
  const x = pair.sc_labels?.[side]?.[String(k)];
  return x ? `({${x[0].join(",")}}, ${x[1]})` : null;
}

/** The in-page check of one comparison row (a prime of H above q and a normalisation): every observed entry against
 *  sign · M[images1[a]][images2[b]]. {n, equal, mismatches: [{a, b, v, m}], consistent (with the stored count)}. */
export function jsCheck(M, row) {
  if (!row.images1 || !row.images2) return null;
  let n = 0, equal = 0;
  const mismatches = [];
  for (const [key, v] of Object.entries(row.V)) {
    if (v === null) continue;
    const [a, b] = key.split(".").map(Number);
    const m = row.sign * M[row.images1[a]][row.images2[b]];
    n += 1;
    if (v === m) equal += 1;
    else mismatches.push({ a, b, v, m });
  }
  return { n, equal, mismatches, consistent: mismatches.length === row.mismatches && (mismatches.length === 0) === row.exact };
}

// ---------------------------------------------------------------- "Check it yourself!" scripts (PARI/GP)

const G = "\\\\"; // a gp comment marker
const gpMat = (M) => `[${M.map((r) => r.join(", ")).join("; ")}]`;
const flatEmb = (t) => t.flat.map(([r, i]) => t.rows[r][i]);
const polyY = (coeffs) => {
  const terms = coeffs.map((c, k) => (String(c) === "0" ? null : k === 0 ? `${c}` : k === 1 ? `(${c})*y` : `(${c})*y^${k}`)).filter(Boolean);
  return terms.length ? terms.join(" + ") : "0";
};

/** gp + Q-Quadratic: Int^q recomputed from the comparison order (a, b and the basis of the order) and the stored
 *  embeddings, compared with the stored matrix and, at every prime of H above q, with the observed valuations under
 *  the strong maps of the page. Run by tests/check_rickards_snippets.py for every comparison matrix. */
export function gpIntSnippet(pair, comp, res, b, label) {
  const [a1, b1] = comp.algebra_ab;
  const E1 = flatEmb(comp.tables.Dco), E2 = flatEmb(comp.tables.Dcy);
  const lines = [
    `${G} Check of ${label}: Int^q recomputed with Rickards' Q-Quadratic (PARI/GP 2.17), then compared with the stored`,
    `${G} matrix and with the observed valuations ord_P J under the strong maps of the page.`,
    `\\r qquadratic.gp   ${G} Q-Quadratic, read from its folder (see its README for building the library)`,
    `Q = qa_init_ab(${a1}, ${b1});   ${G} the quaternion algebra (${a1}, ${b1} | Q), ramified at ${comp.ramified.join(", ")}`,
    `Ord = qa_ord_init(Q, ${comp.order.basis});   ${G} ${comp.case === "q=p" ? "the stored order of B" : comp.variant === "eichler" ? `an Eichler order of level ${comp.q}` : "a maximal order"}`,
    `${G} optimal embeddings (images of (D%2 + sqrt(D))/2 in the basis 1, i, j, k), in the order of the rows of Int^q`,
    `E1 = [${E1.join(", ")}];   ${G} discriminant ${pair.Dco}`,
    `E2 = [${E2.join(", ")}];   ${G} discriminant ${pair.Dcy}`,
    `${G} Int^q(e1, e2) = sum over the x-linked pairs [l, x] of sign(l) (b + v_q(l)), b = ${b}`,
    `w(dat, q, b) = my(s = 0); for (k = 1, #dat, my(l = dat[k][1]); s += sign(l) * (b + valuation(l, q))); s;`,
    `M = matrix(#E1, #E2, i, j, w(qa_inum_x(Q, Ord, E1[i], E2[j], 1)[2], ${comp.q}, ${b}));`,
    `Mstored = ${gpMat(comp.M[b])};`,
    `print("Int^q matrix ", #E1, " x ", #E2, ": ", if (M == Mstored, "equal to the stored one", "DIFFERENT from the stored one"));`,
  ];
  for (const r of (res ? res.rows : [])) {
    if (!r.images1) continue;
    const V = Object.entries(r.V).filter(([, v]) => v !== null).map(([k, v]) => `[${k.replace(".", ", ")}, ${v}]`);
    lines.push(
      `${G} prime P_${r.prime} (${r.norm === "q" ? "ord_q = ord_P / e" : "ord_P"}): observed [a, b, ord], images of a and b (1-based rows/columns of M), sign`,
      `V = [${V.join(", ")}]; A = [${r.images1.map((x) => x + 1).join(", ")}]; B = [${r.images2.map((x) => x + 1).join(", ")}]; s = ${r.sign};`,
      `print("P_${r.prime}${r.e > 1 ? ` (${r.norm})` : ""}: ", sum(k = 1, #V, V[k][3] == s * M[A[V[k][1] + 1], B[V[k][2] + 1]]), " of ", #V, " observed entries equal to sign * Int^q(alpha(a), beta(b))   [stored: ${r.entries - (r.mismatches ?? 0)} of ${r.entries}]");`);
  }
  return lines.join("\n") + "\n";
}

/** PARI/GP: ord_P of the J values at the primes P of H above q, recomputed from the in-field elements x of the main
 *  database (mainPair: its pair file) and the stored primes (q, alpha), compared with the observed values of the page.
 *  The J values without an in-field element (lindep source only) are listed, not checked. */
export function gpValuationSnippet(pair, mainPair, comp, res, label) {
  const q = comp.q;
  const ideals = pair.prime_ideals[String(q)];
  const points = new Map(mainPair.points.map((p) => [p.label, p]));
  const X = [], missing = [];
  for (const k of Object.keys(res.rows[0]?.V || {})) {
    const [a, b] = k.split(".").map(Number);
    const pt = points.get(pointLabel(pair, a, b, res.label.match(/-J([pmeo])/)[1]));
    const x = pt?.in_field?.x;
    if (x) X.push({ a, b, x, power: pt.in_field.power, f: pair.factors[k] });
    else missing.push(k);
  }
  const lines = [
    `${G} Check of ${label}: ord_P J at the primes P of H above q = ${q}, from the in-field elements x of the main database`,
    `${G} (x in H with x = (J zeta)^power, f the cycle factor): ord_P J = ord_P(x) / (power f). Plain PARI/GP (in Sage: gp.read("this file")).`,
    `default(parisizemax, 2*10^9);`,
    `H = ${pair.H.replace(/x/g, "y")};`,
    `q = ${q};`,
    `nf = nfinit([H, [q]]);   ${G} maximal at q only, so the discriminant of H is not factored`,
    `${G} the primes P_i = (q, alpha_i) of the page; each is found among idealprimedec(nf, q) by its HNF`,
    `Al = [${ideals.map((x) => polyY(x.alpha)).join(", ")}];`,
    `P = vector(#Al, i, my(h = idealhnf(nf, q, Mod(Al[i], H))); select(pr -> idealhnf(nf, pr) == h, idealprimedec(nf, q))[1]);`,
    `EF = vector(#P, i, [P[i].e, P[i].f]); print("e, f of the primes above q: ", EF, if (EF == [${ideals.map((x) => `[${x.e}, ${x.f}]`).join(", ")}], " (as on the page)", " (DIFFERENT from the page)"));`,
    `${G} [a, b, x, power, f] for the J values (a, b) with an in-field element`,
    `{X = [\n  ${X.map((r) => `[${r.a}, ${r.b}, ${polyY(r.x)}, ${r.power}, ${r.f}]`).join(",\n  ")}];}`,
    `ordJ(r, i) = nfeltval(nf, Mod(X[r][3], H), P[i]) / (X[r][4] * X[r][5]);`,
  ];
  for (const r of res.rows) {
    const stored = X.map((x) => r.V[`${x.a}.${x.b}`] ?? "\"none\"");
    const e = r.norm === "q" ? r.e : 1;
    lines.push(`S = [${stored.join(", ")}];   ${G} stored ord at P_${r.prime}${e > 1 ? " (divided by e)" : ""}`,
      `print("P_${r.prime}${r.e > 1 ? ` (${r.norm})` : ""}: ", sum(r = 1, #X, ordJ(r, ${r.prime + 1}) / ${e} == S[r]), " of ", #X, " recomputed valuations equal to the stored ones");`);
  }
  if (missing.length) lines.push(`print("not checked (no in-field element; lindep source only or not recognized): ${missing.join(" ")}");`);
  return lines.join("\n") + "\n";
}
