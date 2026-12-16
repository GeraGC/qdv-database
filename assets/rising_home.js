// Front page of the investigation "Hecke operators as discriminant rising": the model, what the data offers, toy
// examples, how it was computed.
import { esc, tex, renderFooter } from "./common.js";
import { initKnowls, kn, ki } from "./knowl-ui.js";
import { frontMatter, rowsOf, triplet, wireFrontMatter } from "./inv_common.js";
import { getMeta, getIndex, RISING, ROOT, BASE } from "./rising.js";

export const CL = "#1f5fbf"; // conductor-l part
export const C1 = "#b25e00"; // conductor-1 part

const FORMULA = `J(T_\\ell\\Delta_\\psi) \\;=\\; \\zeta\\cdot
  \\textcolor{${CL}}{\\underbrace{\\prod_{\\psi'\\in\\mathrm{fibre}(\\psi)} J(\\Delta_{\\psi'})}_{\\text{conductor } \\ell}}\\;\\cdot\\;
  \\textcolor{${C1}}{\\underbrace{\\prod_{\\mathfrak l\\mid \\ell} J(\\Delta_{[\\mathfrak l]\\psi})}_{\\text{conductor } 1}}`;


async function main() {
  initKnowls();
  renderFooter();
  const [meta, idx] = await Promise.all([getMeta(), getIndex()]);
  const s = meta.stats;
  const T = triplet(meta.triplet);
  const byLabel = new Map(rowsOf(idx).map((r) => [r.label, r]));
  const examples = meta.examples.filter((x) => x.label).map((x) => {
    const r = byLabel.get(x.label);
    const desc = r ? `D<sub>co</sub> = ${r.Dco}, D<sub>cy</sub> = ${r.Dcy}, T<sub>${r.ell}</sub> on the ${r.side}; ℓ ${r.ell_in_K}
      in ℚ(√${r.Dcy}); fibre of ${r.fibre} class${r.fibre > 1 ? "es" : ""}` : "";
    return `<a class="card example" href="${RISING}point.html?label=${encodeURIComponent(x.label)}">
      <h3>${esc(x.title)}</h3><p class="small">${desc}</p>${x.note ? `<p class="small">${esc(x.note)}</p>` : ""}
      <p class="mono small">${esc(x.label)}</p></a>`;
  }).join("");
  document.getElementById("main").innerHTML = `
  <p class="crumbs"><a href="${ROOT}investigations.html">Investigations</a> › Hecke operators as discriminant rising</p>
  <div class="point-head"><h1>Hecke operators as discriminant rising</h1>
    <a class="btn primary" href="${RISING}browse.html">Browse the data</a></div>
  <p class="lead">How does a Hecke operator act on a ${kn("jvalue", "J value")}? On the cycle side it moves the cycle of an
    optimal embedding to its ℓ + 1 neighbours, and almost all of them are cycles of the order of conductor ℓ. This
    investigation computes both sides and checks, value by value, that the Hecke-acted value is the product predicted
    by the neighbours.</p>

  <h2>The model${ki("rising_model")}</h2>
  <p>Triplet ${kn("triplet", `(p, D, N) = (${T.p}, ${T.D}, ${T.N})`)}: the maximal order R of the quaternion algebra of discriminant ${T.D}, and the
    ${T.p}-arithmetic group Γ = R[1/${T.p}]<sup>1</sup>. An ${kn("embeddings", "optimal embedding")} ψ of the order of discriminant D gives a cycle
    Δ<sub>ψ</sub>, and the cocycle of discriminant D<sub>co</sub> gives the value J(Δ<sub>ψ</sub>) ∈ ℚ<sub>${T.p * T.p}</sub>
    (the values of the main database, ${kn("parity", "parity")} J<sup>+</sup>).</p>
  <p>For a prime ℓ ∤ ${T.pD}, T<sub>ℓ</sub> replaces ψ by its ℓ + 1 neighbours αψα<sup>−1</sup>, with α ∈ R of reduced norm ℓ:</p>
  <ul>
    <li><strong style="color:${C1}">1 + (D/ℓ) neighbours</strong> are again optimal for 𝒪<sub>D</sub>: they are
      [𝔩]ψ for the primes 𝔩 | ℓ, acting through the ${kn("rising_narrow", "narrow class group")};</li>
    <li><strong style="color:${CL}">ℓ − (D/ℓ) neighbours</strong> are optimal for the order of conductor ℓ,
      of discriminant Dℓ². The units group them into ${kn("rising_fibre", "(ℓ − (D/ℓ)) / u<sub>ℓ</sub> classes")}, the fibre of ψ.</li>
  </ul>
  <div class="formula big" id="formula"></div>
  <p class="small">ζ is a root of unity. The conductor-ℓ factors are written on the stored classes: depending on the
    ${kn("rising_orientation", "orientation convention")} of the stored cycles, a fibre class φ enters as J(Δ<sub>φ</sub>)
    or as J(Δ<sub>φ̄</sub>)<sup>−1</sup>. The same decomposition holds for the Hecke operator acting on the cocycle
    (${kn("rising_side", "Hecke equivariance")}).</p>

  <h2>What this page offers</h2>
  <div class="tiles">
    <div><b>${s.points.toLocaleString("en")}</b><span>Hecke-acted values</span></div>
    <div><b>${s.pairs}</b><span>pairs (D<sub>co</sub>, D<sub>cy</sub>)</span></div>
    <div><b>${s.primes.length}</b><span>primes ℓ (${s.primes.join(", ")})</span></div>
    <div><b>${s.constituents.toLocaleString("en")}</b><span>conductor-ℓ values</span></div>
    <div><b>${s.verified.toLocaleString("en")}</b><span>${kn("rising_check", "verified")} (${s.vacuous} vacuous, ${s.fails} failing)</span></div>
  </div>
  <p>Every value has a page with its decomposition, the tables of its constituents and a “Check it yourself!”
    section: a SageMath script, a check that runs in this page, and an integer-only version that runs in
    <a href="https://sagebrush.space">Sagebrush</a>.</p>

  <h2>Toy examples</h2>
  <div class="cards examples">${examples}</div>

  <h2>How it was computed${ki("rising_check")}</h2>
  <ul>
    <li>The J values are computed at precision ${T.p}<sup>${meta.precision}</sup>: the Hecke-acted ones on both sides, and the values of every
      optimal embedding of discriminant Dℓ² with the same cocycle.</li>
    <li>The prediction uses no J value. Which classes form the fibre of ψ, and which [𝔩]ψ occur, is decided exactly
      from the embeddings: an embedding φ is a T<sub>ℓ</sub>-neighbour of ψ when the reduced norm on the lattice of
      intertwiners {x ∈ R : xψ = φx} represents ℓ, a question about binary quadratic forms of discriminant D.</li>
    <li>The check: J(T<sub>ℓ</sub>Δ) divided by the predicted product is a root of unity to the full precision. As a
      control, the product with the conductor-ℓ exponents reversed must not be; where it is too (all J<sup>+</sup> are
      torsion, as in 8_53), the point is marked vacuous.</li>
    <li>Status: ${kn("evidence", "numerical evidence")}; the decomposition is the classical action of T<sub>ℓ</sub> on optimal
      embeddings, not proved here for these cycles.</li>
  </ul>
  <p class="small muted">Data sources: ${esc(meta.provenance.sources.join(", "))} (${kn("rising_source", "what they are")}).</p>
  ${await frontMatter(meta, BASE, "Hecke operators as discriminant rising")}`;
  tex(document.getElementById("formula"), FORMULA, true);
  wireFrontMatter(idx, "hecke_rising.csv");
}

main().catch((e) => {
  document.getElementById("main").innerHTML = `<p class="error">Could not load the investigation: ${esc(e.message)}</p>`;
  console.error(e);
});
