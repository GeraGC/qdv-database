// Shared code of the investigation "Hecke operators as discriminant rising" (investigations/rising/*.html): labels, data, the Sage
// snippet of a point, the integer-only check (Python, also run by Sagebrush) and the same check in the page (BigInt).
// Data files: data/investigations/z_rising/{index,meta}.json and pairs/<Dco>_<D>.json (SCHEMA.md, "Investigations").
import { getJSON, esc, ROOT } from "./common.js";

/** The folder of the pages of this investigation (index, browse, point, value). */
export const RISING = ROOT + "investigations/rising/";
export { ROOT };

export const BASE = "investigations/z_rising/";
export const getMeta = () => getJSON(BASE + "meta.json");
export const getIndex = () => getJSON(BASE + "index.json");
export const getPair = (Dco, D) => getJSON(`${BASE}pairs/${Dco}_${D}.json`);

const POINT_RE = /^(\d+)\.(\d+)\.(\d+)-(\d+)\.(\d+)-(\d+)\.(\d+)-Jp-T(\d+)(c?)$/;
const VALUE_RE = /^(\d+)\.(\d+)\.(\d+)-(\d+)\.(\d+)-(\d+)\.(\d+)-Jp$/;

/** "5.6.1-53.77-0.3-Jp-T7c" -> {Dco, D, i, e, l, side}; null if malformed. */
export function parsePoint(label) {
  const m = POINT_RE.exec(label || "");
  if (!m) return null;
  return { Dco: +m[4], D: +m[5], i: +m[6], e: +m[7], l: +m[8], side: m[9] ? "cocycle" : "cycle" };
}

/** "5.6.1-53.3773-0.5-Jp" -> {Dco, disc, i, k}. */
export function parseValue(label) {
  const m = VALUE_RE.exec(label || "");
  return m ? { Dco: +m[4], disc: +m[5], i: +m[6], k: +m[7] } : null;
}

export const KIND = { 1: "split", "-1": "inert", 0: "ramified" };

/** The constituents of a point: [{role, k, E, value: {label, J, factor}, member}] (member: the fibre member k0 whose
 *  conjugate class is shown when q = -1). */
export function constituents(pair, pt) {
  const rising = pair.values.rising[pt.i][pt.l];
  const base = pair.values.base[pt.i];
  const member = Object.fromEntries((pt.classes || []).map(([k0, k]) => [k, k0]));
  const out = [];
  for (const [k, E] of Object.entries(pt.pred.rising)) out.push({ role: "l", k: +k, E, value: rising[k], member: member[k] });
  for (const [e, M] of Object.entries(pt.pred.base)) out.push({ role: "1", k: +e, E: M, value: base[e] });
  return out;
}

// ---------------------------------------------------------------- Sage snippet

function sageValue(v, p) {
  const J = v.J;
  const terms = J.u.map((c, n) => (c === "0" ? null : n === 0 ? c : n === 1 ? `${c}*g` : `${c}*g^${n}`)).filter(Boolean);
  const unit = terms.length ? terms.join(" + ") : "0";
  const rel = J.prec - J.v;
  return J.v ? `${p}^(${J.v})*K(${unit}).add_bigoh(${rel})` : `K(${unit}).add_bigoh(${rel})`;
}

/** A self-contained Sage script checking J(T_l Delta) = zeta * prod (constituents)^E. Run for every point by
 *  tests/check_rising_snippets.py. */
export function sageSnippet(pair, pt, label) {
  const f = pair.padic_field;
  const cs = constituents(pair, pt);
  const lines = [
    `# Check of ${label}: Hecke operator T_${pt.l} on the ${pt.side}, Quaternionic Darmon-Vonk data (rising discriminants)`,
    `# Stored values are u = J^factor; the check compares the factor-normalized values.`,
    `R.<x> = QQ[]; K.<g> = Qp(${f.p}, ${f.cap}).extension(${f.modulus})`,
    `JT = (${sageValue(pt, f.p)}, ${pt.factor})   # J(T_${pt.l} Delta), factor`,
    `# (value, factor, exponent): conductor-${pt.l} classes (discriminant ${pair.D}*${pt.l}^2), then conductor-1 classes`,
    "C = [",
    ...cs.map((c) => `  (${sageValue(c.value, f.p)}, ${c.value.factor}, ${c.E}),   # ${c.value.label}`),
    "]",
    "F = lcm([JT[1]] + [c[1] for c in C])",
    "r = JT[0]^(F // JT[1])",
    "for u, fac, E in C:",
    "    r = r / u^(E * (F // fac))",
    `print("valuation", r.valuation(), "| r^24 == 1:", r^24 == 1)`,
    `print("zeta of order", min(d for d in divisors(24) if r^d == 1))   # stored: ${pt.zeta_order}`,
  ];
  return lines.join("\n") + "\n";
}

// ---------------------------------------------------------------- integer-only check (Python and JS)

/** Field data of the integer check: g^2 = t g - n for the modulus x^2 + a1 x + a0 (t = -a1, n = a0). */
function quadModulus(modulus) {
  // modulus strings as written by encode.padic_field: "x^2 - x - 13", "x^2 - 2", "x^2 + 4*x + 2", ...
  const s = modulus.replace(/\s+/g, "");
  const m = /^x\^2(?:([+-]\d*)\*?x)?([+-]\d+)?$/.exec(s);
  if (!m) throw new Error(`unsupported modulus ${modulus}`);
  const a1 = m[1] === undefined ? 0n : BigInt(m[1] === "+" ? 1 : m[1] === "-" ? -1 : Number(m[1]));
  const a0 = m[2] === undefined ? 0n : BigInt(m[2]);
  return { t: -a1, n: a0 };
}

function factors(pair, pt) {
  return [{ v: pt, E: -1, label: "J(T)" }, ...constituents(pair, pt).map((c) => ({ v: c.value, E: c.E, label: c.value.label }))];
}

/** Plain Python (no Sage needed): the same check with integers modulo p^N. Runs in CPython and in Sagebrush. */
export function pythonSnippet(pair, pt, label) {
  const f = pair.padic_field;
  const { t, n } = quadModulus(f.modulus);
  const fs = factors(pair, pt);
  const N = Math.min(...fs.map((x) => x.v.J.prec - x.v.J.v)) - 1;
  const val = (x) => `(${x.v.J.v}, ${x.v.J.u[0]}, ${x.v.J.u[1] ?? 0}, ${x.v.factor}, ${-x.E})`;
  return [
    `# Check of ${label} with integers only (no p-adic library): J(T) / prod(c^E) must be a root of unity.`,
    `# Q_${f.p}(g) with g^2 = ${t}*g - (${n}); a value is (v, u0, u1, factor, exponent) for p^v (u0 + u1 g), known modulo p^N.`,
    `p, N, t, n = ${f.p}, ${N}, ${t}, ${n}`,
    "M = p**N",
    "def mul(x, y):",
    "    a, b = x; c, d = y",
    "    return ((a*c - b*d*n) % M, (a*d + b*c + b*d*t) % M)",
    "def inv(x):",
    "    a, b = x",
    "    nrm = (a*a + t*a*b + n*b*b) % M",
    "    k = pow(nrm, -1, M)",
    "    return ((a + t*b) * k % M, (-b) * k % M)",
    "def power(x, e):",
    "    if e < 0: x, e = inv(x), -e",
    "    r = (1, 0)",
    "    while e:",
    "        if e & 1: r = mul(r, x)",
    "        x = mul(x, x); e >>= 1",
    "    return r",
    "vals = [",
    ...fs.map((x) => `  ${val(x)},   # ${x.label}`),
    "]",
    "from math import lcm",
    "F = 1",
    "for v in vals: F = lcm(F, v[3])",
    "r, val = (1, 0), 0",
    "for v, u0, u1, fac, E in vals:",
    "    r = mul(r, power((u0 % M, u1 % M), E * (F // fac)))",
    "    val += v * E * (F // fac)",
    "orders = [d for d in (1, 2, 3, 4, 6, 8, 12, 24) if power(r, d) == (1, 0)]",
    `print("valuation", val, "| root of unity:", bool(orders), "| order", orders[0] if orders else None, "| stored: ${pt.zeta_order}")`,
  ].join("\n") + "\n";
}

/** The same check in the page: {valuation, order, digits}. */
export function jsCheck(pair, pt) {
  const { t, n } = quadModulus(pair.padic_field.modulus);
  const fs = factors(pair, pt);
  const N = Math.min(...fs.map((x) => x.v.J.prec - x.v.J.v)) - 1;
  const p = BigInt(pair.padic_field.p);
  const M = p ** BigInt(N);
  const mod = (a) => ((a % M) + M) % M;
  const mul = ([a, b], [c, d]) => [mod(a * c - b * d * n), mod(a * d + b * c + b * d * t)];
  const powmod = (b, e) => { let r = 1n; b = mod(b); while (e > 0n) { if (e & 1n) r = r * b % M; b = b * b % M; e >>= 1n; } return r; };
  const phi = M / p * (p - 1n);
  const inv = ([a, b]) => { const k = powmod(a * a + t * a * b + n * b * b, phi - 1n); return [mod((a + t * b) * k), mod(-b * k)]; };
  const power = (x, e) => { if (e < 0n) { x = inv(x); e = -e; } let r = [1n, 0n]; while (e) { if (e & 1n) r = mul(r, x); x = mul(x, x); e >>= 1n; } return r; };
  const lcm = (a, b) => { const g = (x, y) => (y ? g(y, x % y) : x); return a / g(a, b) * b; };
  let F = 1n;
  for (const x of fs) F = lcm(F, BigInt(x.v.factor));
  let r = [1n, 0n];
  let val = 0n;
  for (const x of fs) {
    const e = BigInt(-x.E) * (F / BigInt(x.v.factor));
    r = mul(r, power([mod(BigInt(x.v.J.u[0])), mod(BigInt(x.v.J.u[1] ?? 0))], e));
    val += BigInt(x.v.J.v) * e;
  }
  const order = [1, 2, 3, 4, 6, 8, 12, 24].find((d) => { const y = power(r, BigInt(d)); return y[0] === 1n && y[1] === 0n; });
  return { valuation: Number(val), order: order ?? null, digits: N };
}

/** "Open in Sagebrush": the Python check as a one-cell notebook link (raw deflate + base64url; nothing runs on open). */
export async function sagebrushLink(code) {
  const data = new TextEncoder().encode(JSON.stringify([code]));
  const cs = new CompressionStream("deflate-raw");
  const buf = await new Response(new Blob([data]).stream().pipeThrough(cs)).arrayBuffer();
  let bin = "";
  new Uint8Array(buf).forEach((b) => { bin += String.fromCharCode(b); });
  const z = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `https://sagebrush.space/#z=${z}`;
}

/** "[0, -3/2, 12/5, 1/10]" (coordinates in 1, i, j, k) -> TeX. */
export function quatTex(vec) {
  const c = vec.replace(/[[\]\s]/g, "").split(",");
  const names = ["", "i", "j", "k"];
  const terms = [];
  c.forEach((x, n) => {
    if (x === "0") return;
    const sign = x.startsWith("-") ? "-" : "+";
    let a = x.replace(/^-/, "");
    if (a.includes("/")) { const [p, q] = a.split("/"); a = `\\tfrac{${p}}{${q}}`; }
    if (a === "1" && names[n]) a = "";
    terms.push(`${sign} ${a}${names[n]}`);
  });
  const s = terms.join(" ").replace(/^\+ /, "");
  return s || "0";
}

/** TeX of an exponent: "" for 1, "^{-1}", "^{2}". */
export const expTex = (E) => (E === 1 ? "" : `^{${E}}`);

export const statusBadge = (s) => {
  const cls = { verified: "ok", vacuous: "info", fails: "bad" }[s] || "";
  return `<span class="badge ${cls}">${esc(s)}</span>`;
};
