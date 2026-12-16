// Explanations of the terms of the site ("knowls", after the LMFDB). Each entry:
//   title, cat (category), short (the first paragraph: shown in the popover, so it must say what the term is on its
//   own), body (further paragraphs on the full page; optional), see (related ids), source (where the definition comes
//   from), reviewed (false until checked by the authors).
// Math between $...$ is rendered with KaTeX. Bodies are HTML. Use kl(id, text) for a term that has its own entry
// (it opens that entry in a popover) and cite(key, loc) for a reference (an entry of the "references" category).
// Notation: that of [Gon26] specialised to F = Q (D, N, p instead of the ideals of the paper): B, R(N), R(pN),
// Gamma_0(N), quadratic orders O in K, optimal embeddings psi, cycles c^0_psi, cocycles Phi^•_psi, K_p, T (Hecke).
// DRAFT (2026-11-25): rewritten in the notation of [Gon26]; every entry must be reviewed before publication.

/** A term with its own entry: opens it in a popover (on every page that calls initKnowls). */
const kl = (id, text) => `<span class="kn" data-knowl="${id}" tabindex="0" role="button">${text}</span>`;

/** Short labels of the references (the entries ref_<key>). */
const REFS = {
  gon26: "Gon26", gmx21: "GMX21", dv21: "DV21", gre09: "Gre09", ric21: "Ric21", voi21: "Voi21",
  qq: "Q-Quadratic", dp: "darmonpoints", pari: "PARI/GP", magma: "Magma", sage: "SageMath",
};
/** A citation, e.g. cite("gmx21", "§4") gives [GMX21, §4], which opens the reference. */
const cite = (key, loc) => kl(`ref_${key}`, `[${REFS[key]}${loc ? `, ${loc}` : ""}]`);

const QQ_GUIDE = "https://github.com/JamesRickards-Canada/Q-Quadratic/blob/main/QQuadratic_GP_guide.pdf";

export const CATEGORIES = [
  ["setting", "Setting"],
  ["values", "J values"],
  ["methods", "Recognition methods"],
  ["certificates", "Certificates and fields"],
  ["precomputed", "Quaternion algebras and groups"],
  ["usage", "Using the data"],
  ["inv_rising", "Investigations: Hecke operators as discriminant rising"],
  ["inv_rickards", "Investigations: q-adic valuations and Rickards' intersection numbers"],
  ["references", "References"],
];

export const KNOWLS = {
  // SETTING
  triplet: {
    cat: "setting", title: "Triplet p.D.N",
    short: String.raw`A triplet $p.D.N$ (e.g. 5.6.1) fixes the arithmetic data of a computation: an indefinite ${kl("quaternion_algebra", "quaternion algebra")} $B$ over $\mathbb{Q}$ of discriminant $D$, an ${kl("eichler_order", "Eichler order")} $R(N) \subseteq B$ of level $N$ (maximal when $N = 1$) and a prime $p \nmid DN$. The ${kl("cycle", "cycles")} and ${kl("cocycle", "cocycles")} are built from ${kl("optimal_embedding", "optimal embeddings")} of real quadratic orders into $R(N)$, and live on the groups $\Gamma_0(N) = R(N)^\times_1$ and $\Gamma_0(pN) = R(pN)^\times_1$ of norm-one units, where $R(pN) \subseteq R(N)$ is the suborder of level $pN$ ${cite("gon26", "§3.1")}.`,
    body: String.raw`<p>Since $p \nmid D$, $B$ splits at $p$. The embeddings $\iota_p \colon B \hookrightarrow M_2(\mathbb{Q}_p)$ and $\iota_\infty \colon B \hookrightarrow M_2(\mathbb{R})$ are fixed with $\iota_p(R(N) \otimes \mathbb{Z}_p) = M_2(\mathbb{Z}_p)$ and $\iota_p(R(pN) \otimes \mathbb{Z}_p)$ the matrices with lower left entry in $p\mathbb{Z}_p$. Through them $\Gamma_0(N)$ acts on the $p$-adic upper half plane $\mathcal{H}_p = \mathbb{P}^1(\mathbb{C}_p) \setminus \mathbb{P}^1(\mathbb{Q}_p)$ and on the complex upper half plane $\mathcal{H}$.</p>
      <p>The quadratic orders that can be used are those of the ${kl("candidate", "admissible discriminants")} of the triplet (in particular $p$ is inert in their fields). The case $N = 1$ is the construction of ${cite("gmx21")}; when the Shimura curve $\Gamma_0(N) \backslash \mathcal{H}$ has positive genus (all exported triplets with $N > 1$) the construction needs a ${kl("killer", "Hecke killer")}. The groups of each triplet are stored as ${kl("sarith_group", "group data")}.</p>`,
    see: ["jvalue", "candidate", "quaternion_algebra", "eichler_order", "sarith_group"], source: "[Gon26, §3.1]; datasets/Precomputed_data/candidates.json; level-computations-dev/dvk_computation.py",
    reviewed: false,
  },
  discriminants: {
    cat: "setting", title: "Discriminants Dco and Dcy",
    short: String.raw`A ${kl("jvalue", "J value")} pairs a ${kl("cocycle", "cocycle")} and a ${kl("cycle", "cycle")}, attached to optimal embeddings into $R(N)$ of two real quadratic orders $\mathcal{O}_{co} \subseteq K_{co}$ and $\mathcal{O}_{cy} \subseteq K_{cy}$. $D_{co}$ and $D_{cy}$ are their discriminants: $D_{co}$ that of the order defining the cocycle $\Phi^\bullet_\psi$, $D_{cy}$ that of the order defining the cycle $c^0_{\psi'}$ at which it is evaluated. Both are ${kl("candidate", "admissible")} for the triplet, and $K_{co} = \mathbb{Q}(\sqrt{D_{co}})$, $K_{cy} = \mathbb{Q}(\sqrt{D_{cy}})$.`,
    body: String.raw`<p>In general a discriminant is $\Delta = d_K f^2$, with $d_K$ the discriminant of $K = \mathbb{Q}(\sqrt{\Delta})$, and $\mathcal{O}$ is the order of conductor $f$ of $K$; the class field attached to $\mathcal{O}$ is then the narrow ring class field of conductor $f$ (see ${kl("H", "the field $H$")}). All the exported discriminants are fundamental ($f = 1$, $\mathcal{O} = \mathcal{O}_K$).</p>`,
    see: ["embeddings", "H", "candidate"], source: "level-computations-dev/dvk_wrappers.py (conjectural_field_poly)",
    reviewed: false,
  },
  embeddings: {
    cat: "setting", title: "Embeddings i and j",
    short: String.raw`$i$ and $j$ identify the two ${kl("optimal_embedding", "optimal embeddings")} of a ${kl("jvalue", "J value")} $J^\bullet(\psi_i, \psi'_j)$: $\psi_i \in \mathcal{E}(\mathcal{O}_{co}, R(N))$ defines the ${kl("cocycle", "cocycle")} and $\psi'_j \in \mathcal{E}(\mathcal{O}_{cy}, R(N))$ the ${kl("cycle", "cycle")}. Each index is a position (from 0) in a fixed list of representatives of the $\Gamma_0(N)$-conjugacy classes of optimal embeddings of the order into $R(N)$, computed once and stored. The order of the list is the output order of ${cite("qq")} and has no arithmetic meaning; the ${kl("sc_label", "(S, c) labels")} describe the classes intrinsically.`,
    body: String.raw`<p>The list for $(D, N, \Delta)$ is the output of Q-Quadratic's <code>qa_embed</code> ${cite("qq")} (<a href="${QQ_GUIDE}">GP guide</a>), which gives each embedding $\psi$ by $\psi\big((\delta + \sqrt{\Delta})/2\big)$, $\delta \in \{0, 1\}$, $\delta \equiv \Delta \pmod 2$. Its length is $\#\,\Gamma_0(N) \backslash \mathcal{E}(\mathcal{O}, R(N))$, which is $2^{\omega(DN)} h^+(\Delta)$ when $\Delta$ is coprime to $DN$ ($\omega$ the number of prime divisors, $h^+$ the narrow class number). Every computation of the triplet reads the same list, so the indices are consistent across the database.</p>`,
    see: ["sc_label", "optimal_embedding", "label"], source: "level-computations-dev/data_management.py (qa_embed); level_computations/embedding_labels.py",
    reviewed: false,
  },
  sc_label: {
    cat: "setting", title: "(S, c) labels of embeddings",
    short: String.raw`An intrinsic name for a class of ${kl("optimal_embedding", "optimal embeddings")}, relative to the class of embedding 0. For $\Delta$ coprime to $DN$, the classes $\Gamma_0(N) \backslash \mathcal{E}(\mathcal{O}, R(N))$ form a torsor under $\{\pm 1\}^{\omega(DN)} \times \mathrm{Cl}^+(\mathcal{O})$: a local orientation at each prime $\ell \mid DN$, and the narrow class group ${cite("ric21", "§4.4–4.5")}. The label $(S, c)$ of $\psi_i$ says that $\psi_i$ is obtained from $\psi_0$ by changing the orientations at the primes of $S$ (with the Atkin–Lehner element $w_S$) and then acting by the narrow class of position $c$ in the list of Q-Quadratic's <code>bqf_ncgp_lexic</code> ${cite("qq")}.`,
    body: String.raw`<p>Labels are written $(\emptyset, 0)$, $(\{2,3\}, 1)$, … ; $(\emptyset, 0)$ is embedding 0 itself. <code>bqf_ncgp_lexic</code> lists representatives of $\mathrm{Cl}^+(\Delta)$ lexicographically, starting with the identity, the component of highest order moving first (<a href="${QQ_GUIDE}">GP guide</a>). The labels were computed with ${cite("ric21", "Thm 4.5.4")}. They are available for the triplets 5.6.1 and 3.10.1; for the other triplets the column shows “–”.</p>`,
    see: ["embeddings", "optimal_embedding"], source: "investigations/j_shimura_reciprocity/labels.py; level_computations/embedding_labels.py",
    reviewed: false,
  },
  cycle: {
    cat: "setting", title: "Cycle c⁰ of an embedding",
    short: String.raw`To an ${kl("optimal_embedding", "optimal embedding")} $\psi' \in \mathcal{E}(\mathcal{O}_{cy}, R(N))$ one attaches $c_{\psi'} = [\gamma_{\psi'} \otimes \tau_{\psi',p}] \in H_1(\Gamma_0(N), \mathrm{Div}\, A_0)$, where $\gamma_{\psi'} = \psi'(u)$ for $u$ a generator of the norm-one units of $\mathcal{O}_{cy}$ modulo torsion, and $\tau_{\psi',p} \in \mathcal{H}_p$ is its fixed point on which $\psi'(a)$ acts by $a$. The cycle at which the ${kl("cocycle", "cocycles")} are evaluated is a lift $c^0_{\psi'} \in H_1(\Gamma_0(N), \mathrm{Div}^0 A_0)$ of $m\, T c_{\psi'}$, with $T$ the ${kl("killer", "Hecke killer")} and $m$ the ${kl("cycle_factor", "cycle factor")} ${cite("gon26", "§3.2")}.`,
    body: String.raw`<p>$A_0 = \{z \in \mathbb{C}_p : |z| \le 1,\ |z - t| \ge 1 \text{ for all } t \in \mathbb{Z}_p\}$ is the standard affinoid, preserved by $\Gamma_0(N)$; up to conjugating $\psi'$ one may assume $\tau_{\psi',p} \in A_0$ ${cite("gon26", "Lemma 3.5")}. The obstruction to lifting $c_{\psi'}$ to degree zero is its degree in $H_1(\Gamma_0(N), \mathbb{Z})$, which a Hecke operator $T$ kills; the lift depends on $T$ and is determined up to the image of $H_2(\Gamma_0(N), \mathbb{Z})$ ${cite("gon26", "Rem. 3.10")}. The construction follows ${cite("gre09", "§7")} and ${cite("gmx21", "§3")}.</p>`,
    see: ["cocycle", "killer", "cycle_factor", "jvalue"], source: "[Gon26, §3.2]; darmonpoints/darmonvonk.py (darmon_vonk_cycle)",
    reviewed: false,
  },
  cocycle: {
    cat: "setting", title: "Cocycles Φ of an embedding",
    short: String.raw`To an ${kl("optimal_embedding", "optimal embedding")} $\psi \in \mathcal{E}(\mathcal{O}_{co}, R(N))$ one attaches $\varphi_\psi \in H^1(\Gamma_0(N), \mathrm{Div}\, A_0)$, which records the signed intersections of the paths $C(x, \gamma x)$ with the $\Gamma_0(N)$-translates of the geodesic of $\gamma_\psi$, together with the corresponding translates of the $p$-adic fixed point $\tau_{\psi,p}$. After a ${kl("killer", "Hecke killer")} it lifts to $\varphi^0_\psi$ with values in $\mathrm{Div}^0 A_0$, and $\phi_\psi = (\eta \circ \mathrm{res} \circ W_p)(\varphi^0_\psi) \in H^1(\Gamma_0(pN), \Lambda)$. The evaluated cocycles are $\Phi^-_\psi = \sum_{n \ge 0} U_p^n \phi_\psi$, $\Phi^+_\psi = \sum_{n \ge 0} (-1)^{n+1} U_p^n \phi_\psi$, $\Phi^{\mathrm{even}}_\psi = \sum_{n \text{ even}} U_p^n \phi_\psi$ and $\Phi^{\mathrm{odd}}_\psi = \sum_{n \text{ odd}} U_p^n \phi_\psi$ ${cite("gon26", "§3.3–3.4")}.`,
    body: String.raw`<p>Explicitly, $\varphi_\psi(\gamma) = \sum_\omega \delta_\gamma(\omega)\, \omega_p$, the sum over the $\Gamma_0(N)$-orbit of the real fixed point $\tau_{\psi,\infty}$ of $\iota_\infty(\gamma_\psi)$: $\delta_\gamma(\omega) \in \{0, \pm 1\}$ is the signed intersection of $C(x, \gamma x)$ with $C(\omega, \omega')$, and $\omega_p = \gamma_\omega^{-1} \tau_{\psi,p}$ for any $\gamma_\omega \in \Gamma_0(N)$ with $\gamma_\omega \omega = \tau_{\psi,\infty}$. The sum is finite and the class does not depend on the base point $x$ ${cite("gon26", "Prop. 3.18, 3.24")}.</p>
      <p>$W_p$ is the Atkin–Lehner operator of an element $w_p \in R(pN)$ of reduced norm $p$, $\mathrm{res}$ the restriction from $\Gamma_0(N)$ to $\Gamma_0(pN)$, $\eta(P - Q) = \mathrm{dlog}\big((x - P)/(x - Q)\big)$, and $\Lambda$ a ring of power series over $\bar{\mathbb{Z}}_p$; $U_p$ is the Hecke operator at $p$ ${cite("gon26", "Def. 3.25–3.27")}. Thus $\Phi^+_\psi = \Phi^{\mathrm{odd}}_\psi - \Phi^{\mathrm{even}}_\psi$ and $\Phi^-_\psi = \Phi^{\mathrm{odd}}_\psi + \Phi^{\mathrm{even}}_\psi$. The signs of $\Phi^\pm_\psi$ are exchanged with respect to ${cite("gmx21", "§5")}, to match the $J^+$ of ${cite("dv21")} ${cite("gon26", "Rem. 3.28")}. In practice the series are truncated when the terms are below the working ${kl("padic_field", "precision")}.</p>`,
    see: ["cycle", "parity", "killer", "jvalue"], source: "[Gon26, §3.3–3.4]; darmonpoints/darmonvonk.py (darmon_vonk_cocycle, OverconvergentDVCocycle)",
    reviewed: false,
  },
  killer: {
    cat: "setting", title: "Hecke killer",
    short: String.raw`The ${kl("cycle", "cycle")} $c_{\psi'}$ and the ${kl("cocycle", "cocycle")} $\varphi_\psi$ lift to $\mathrm{Div}^0 A_0$-valued classes only if their degrees in $H_1(\Gamma_0(N), \mathbb{Z})$ and $H^1(\Gamma_0(N), \mathbb{Z})$ vanish. The Hecke killer is a Hecke operator $T$ killing both degrees: $T c_{\psi'}$ and $T \varphi_\psi$ are lifted instead ${cite("gon26", "§3.2–3.3")}. It is needed when the Shimura curve $\Gamma_0(N) \backslash \mathcal{H}$ has positive genus; in genus 0, $H_1(\Gamma_0(N), \mathbb{Z})$ is finite, $H^1(\Gamma_0(N), \mathbb{Z}) = 0$, and an integer ${kl("cycle_factor", "cycle factor")} suffices. The operator used is shown for each triplet and run.`,
    body: String.raw`<p>The genus of $\Gamma_0(N) \backslash \mathcal{H}$ is the dimension of $S_2(\Gamma_0(DN))^{D\text{-new}}$ (Jacquet–Langlands), and $H_1(\Gamma_0(N), \mathbb{Z})$ has rank twice the genus ${cite("gon26", "Rem. 3.11")}. The exported triplets with $N = 1$ (5.6.1 and 3.10.1) have genus 0; those with $N > 1$ have positive genus.</p>
      <p>All exported triplets with $N > 1$ use a killer of type B: a linear combination of operators $T_\ell$, $\ell \nmid DNp$, killing both degrees. Types A (a polynomial in one $T_\ell$) and C (involving $U_\ell$ or $W_\ell$) were also considered. The lifted classes, hence the values, depend on the choice of $T$ ${cite("gon26", "Rem. 3.10")}.</p>`,
    see: ["cycle", "cocycle", "cycle_factor", "triplet"], source: "[Gon26, §3.2–3.3]; level_computations/hecke_killers.py; investigations/i_level_feasibility/probe.py (select)",
    reviewed: false,
  },

  // VALUES
  jvalue: {
    cat: "values", title: "J value",
    short: String.raw`$J^\bullet(\psi, \psi') \in K_p^\times$ is the value of the ${kl("cocycle", "cocycle")} $\Phi^\bullet_\psi$ attached to an ${kl("embeddings", "embedding")} $\psi = \psi_i$ of discriminant $D_{co}$ at the ${kl("cycle", "cycle")} $c^0_{\psi'}$ attached to an embedding $\psi' = \psi'_j$ of discriminant $D_{cy}$, through the multiplicative pairing of ${cite("gmx21", "§6")}, in one of four ${kl("parity", "parities")} $\bullet \in \{+, -, e, o\}$. It lies in the ${kl("padic_field", "$p$-adic field $K_p$")} and is known to a finite precision. Guitart, Masdeu and Xarles conjecture that such values are algebraic and lie in the ${kl("H", "field $H$")} ${cite("gmx21")}, extending the conjectures of Darmon and Vonk ${cite("dv21")}; see the articles for the precise statements.`,
    body: String.raw`<p>The page of a value shows its $p$-adic expansion, the stored raw evaluations, the recognitions found by each method (${kl("lindep", "lindep")}, ${kl("algdep", "algdep")}, ${kl("in_field", "in-field")}) and their ${kl("certificates", "comparison")}. The value is named by its ${kl("label", "label")}.</p>`,
    see: ["parity", "padic_field", "H", "certificates", "evidence"], source: "level-computations-dev/db_handlers/jvalues_db.py",
    reviewed: false,
  },
  parity: {
    cat: "values", title: "Parities Jp, Jm, Je, Jo, Jn, Jq",
    short: String.raw`Each pair $(\psi, \psi')$ gives six values, four of them as follows. With $\langle \cdot, \cdot \rangle$ the multiplicative pairing and $J_0 = \langle \varphi^0_\psi, c^0_{\psi'} \rangle$ the pairing of the ${kl("cocycle", "cocycle")} before $W_p$ and $U_p$ with the ${kl("cycle", "cycle")}: $J^+ = J_0 \langle \Phi^+_\psi, c^0_{\psi'} \rangle$ (Jp), $J^- = J_0 \langle \Phi^-_\psi, c^0_{\psi'} \rangle$ (Jm), $J^e = J_0 \langle \Phi^{\mathrm{odd}}_\psi, c^0_{\psi'} \rangle$ (Je) and $J^o = \langle \Phi^{\mathrm{even}}_\psi, c^0_{\psi'} \rangle$ (Jo). The labels e and o follow the naming of the code, opposite to that of ${cite("gon26", "Def. 3.27")}; see below. Two more parities do not depend on the ${kl("lift_free", "degree-zero lift")}: $J_n = (J^-)^{(p-1)/2} J_0$ (Jn) and $J_q = J_{\mathrm{even}} J_{\mathrm{odd}}^{-p}$ (Jq).`,
    body: String.raw`<p>The datasets store three raw evaluations: $J_{\mathrm{even}} = \langle \Phi^{\mathrm{odd}}_\psi, c^0_{\psi'} \rangle$, $J_{\mathrm{odd}} = \langle \Phi^{\mathrm{even}}_\psi, c^0_{\psi'} \rangle$ (the names of the code) and $J_0$. The four parities are $J^+ = J_{\mathrm{even}} J_0 / J_{\mathrm{odd}}$, $J^- = J_{\mathrm{even}} J_{\mathrm{odd}} J_0$, $J^e = J_{\mathrm{even}} J_0$ and $J^o = J_{\mathrm{odd}}$; these formulas are checked on the exported raw values for every point.</p>
      <p><b>Naming.</b> ${cite("dp")} calls “even” the sum of $U_p^n \phi_\psi$ over odd $n$ (the terms $n \ge 1$ split by the parity of $n - 1$), so the labels Je and Jo correspond to $\Phi^{\mathrm{odd}}_\psi$ and $\Phi^{\mathrm{even}}_\psi$ of ${cite("gon26", "Def. 3.27")}. $J^\pm$ agree with $\Phi^\pm_\psi$. The naming will be made consistent in a later version.</p>
      <p><b>Jn and Jq.</b> $J_n = (J_{\mathrm{even}} J_{\mathrm{odd}})^{(p-1)/2} J_0^{(p+1)/2}$ and $J_q = J_{\mathrm{even}} J_{\mathrm{odd}}^{-p} = (J^+)^{(p+1)/2} / J_n$ are recognized like the other parities only in part: $J_n$ by the ${kl("in_field", "in-field")} method, the ${kl("support_lindep", "support lindep")} and a ${kl("derived_certificate", "derived certificate")} $(J^-)^{(p-1)/2} J_0$; $J_q$ only by derived certificates (from $J^+$ and $J_n$). No lindep or algdep is run on them.</p>
      <p>$J_0$ is a product of cross-ratios of points of $K_{co}$ and $K_{cy}$; for the triplets of level 1 (and for 7.6.5) it is recognized in ${kl("T_field", "$K_{co} K_{cy}$")} for every value, but for the other triplets with a ${kl("killer", "Hecke killer")} only for a few (the killer acts on the cycle; where $J_0$ lies then is open). Including it lowers the heights of the values. When a ${kl("cycle_factor", "scaling")} $s \neq 1$ is stored, each parity is replaced by an $s$-th root; every exported value has $s = 1$.</p>`,
    see: ["jvalue", "cocycle", "cycle_factor"], source: "[Gon26, Def. 3.27]; level-computations-dev/dvk_wrappers.py (dvk_J_values_mult); darmonpoints/darmonvonk.py (OverconvergentDVCocycle.improve)",
    reviewed: false,
  },
  lift_free: {
    cat: "values", title: "Degree-zero lift and lift-free values",
    short: String.raw`The ${kl("cycle", "cycle")} $c^0_{\psi'}$ is a lift to $\mathrm{Div}^0 A_0$ of $m\, T c_{\psi'}$, and such a lift is determined only up to the image of $H_2(\Gamma_0(N), \mathbb{Z})$ ${cite("gon26", "Rem. 3.10")}. Changing the lift by $n$ times the image of the fundamental class multiplies the stored evaluations $(J_{\mathrm{even}}, J_{\mathrm{odd}}, J_0)$ by $(C^{pn}, C^{n}, C^{(1-p)n})$ for one constant $C$. So $J^+ = J_{\mathrm{even}} J_0 / J_{\mathrm{odd}}$ and $J_q = J_{\mathrm{even}} J_{\mathrm{odd}}^{-p}$ do not depend on the lift, while $J^-$, $J^e$ and $J^o$ are defined up to a power of $C$.`,
    body: String.raw`<p>The exponents come from $U_p$ acting on the period of the fundamental class by its degree $p$ and from corestriction after transfer being multiplication by the index $p + 1$. In every case computed so far $C$ is an algebraic unit (most often a unit of $K_{co}$). Every product $J_{\mathrm{even}}^a J_{\mathrm{odd}}^b J_0^c$ with $pa + b + (1-p)c = 0$ is lift-free, and these are the products of powers of $J^+$ and $J_q$, or equally of $J^+$ and $J_n = (J^+)^{(p+1)/2}/J_q = (J^-)^{(p-1)/2} J_0$.</p>
      <p><b>Why $J_n$.</b> In the family of lift-free values $J_q (J^+)^k$ the height is a convex function of $k$ with a flat minimum, and $J_n^{-1}$ ($k = -(p+1)/2$) sits at its centre; in practice $J_n$ needs the fewest $p$-adic digits, so it is the one recognized directly; $J_q$ is then certified from $J^+$ and $J_n$ (a ${kl("derived_certificate", "derived certificate")}). Where the stored precision is too low for $J_n$ (7.6.5), it is certified from $J^-$ and $J_0$.</p>
      <p>Values of the same pair computed with another presentation of the group, another $p$-adic field or another backend agree on $J^+$ and $J_q$ (after the conversion described under ${kl("padic_field", "p-adic field")}), not necessarily on the other parities.</p>`,
    see: ["cycle", "parity", "padic_field", "derived_certificate"], source: "investigations/k_j0_role/lift_ambiguity/REPORT.md; investigations/recognition_performance/jq_lift_free/REPORT.md; level-computations-dev/level_computations/lift_free.py",
    reviewed: false,
  },
  cycle_factor: {
    cat: "values", title: "Cycle factor and scaling",
    short: String.raw`The cycle factor is the positive integer $m$ such that $m\, T c_{\psi'}$ lifts to the degree-zero ${kl("cycle", "cycle")} $c^0_{\psi'}$ ($T$ the ${kl("killer", "Hecke killer")}, or $T = 1$); in genus 0 an integer always suffices ${cite("gon26", "Rem. 3.11")}. The stored values are those of the lift of $m\, T c_{\psi'}$: the value at the lift of $T c_{\psi'}$ would be an $m$-th root, determined only up to roots of unity, and is not taken. The scaling $s$ is an extra integer multiple of the cycle and the cocycle allowed by the code; it is 1 for every exported value.`,
    see: ["cycle", "killer", "parity"], source: "darmonpoints/darmonvonk.py (darmon_vonk_cycle: zero_degree_equivalent); db_handlers/jvalues_core.py (cycle_factor)",
    reviewed: false,
  },
  padic_field: {
    cat: "values", title: "p-adic field, precision and valuation",
    short: String.raw`The ${kl("jvalue", "J values")} lie in $K_p$, the completion at $p$ of $K_{co}$ and $K_{cy}$ (both have $p$ inert, so $K_p$ is the unramified quadratic extension of $\mathbb{Q}_p$). It is given as $K_p = \mathbb{Q}_p(g)$, $g$ a root of the stated quadratic polynomial (in ${cite("sage")}: <code>Qp(p, cap).extension(f)</code>, not the default modulus of <code>Qq</code>). A value is $J = p^{v}(u_0 + u_1 g) + O(p^{P})$ with $u_0 + u_1 g$ a unit: $v = v(J)$ is the valuation, $P$ the absolute precision and $P - v$ the relative precision.`,
    body: String.raw`<p>The polynomial is the minimal polynomial of a generator of $\mathcal{O}_K$, $K = \mathbb{Q}(\sqrt{D_{co}})$, for the first cocycle discriminant of the computation (e.g. $x^2 - 2$ for 5.6.1, from $D_{co} = 8$). The precision of the triplet (P700, P500, …) is the working precision; individual values carry slightly fewer digits.</p>
      <p><b>Field convention.</b> Given $K_p$, the code embeds $\sqrt{\Delta}$ as the first square root of $4\Delta$ found by enumerating residues in the basis $(1, g)$, halved. So the presentation of $K_p$ decides the sign of $\sqrt{\Delta}$, hence which of the two fixed points is used. Computations from December 2026 on use the field B1, $K_p = \mathbb{Q}_p(\sqrt{\delta})$ with $\delta$ the least quadratic non-residue mod $p$, where the sign is fixed by residues for every $\Delta$. Each pair states its relation to B1: <i>same</i> (computed in B1), <i>iso</i> (another field, the same numbers through a field isomorphism) or <i>conj</i> (the sign of $\sqrt{D_{cy}}$ differs: the ${kl("lift_free", "lift-free")}  value at cycle embedding $j$ is the inverse of the B1 value at the conjugate embedding $\psi'_j \circ \sigma$).</p>`,
    see: ["jvalue", "sage", "lift_free"], source: "level-computations-dev/dvk_computation.py (_init_padic_field); level_computations/field_convention.py; SCHEMA.md",
    reviewed: false,
  },

  // METHODS
  lindep: {
    cat: "methods", title: "Lindep",
    short: String.raw`A search for a multiplicative relation $J^r \prod g^{c} \prod \varepsilon^{u} = $ (root of unity) in the ${kl("H", "field $H$")}, by lattice reduction on $p$-adic logarithms: $g$ runs over generators of powers of the prime ideals above a list of ${kl("primes", "primes")}, $\varepsilon$ over the units of $H$. The column says whether a relation was found and whether its polynomial vanishes at the value (“ok”), see below.`,
    body: String.raw`<p>The primes tried are those $\ell$ dividing $(D_{co} D_{cy} - x^2)/4$ for some integer $x$ and not split in $K_{co}$ or $K_{cy}$, in stages of growing size. From a relation, the minimal polynomial $f$ of the value is reconstructed (shown as <code>ff</code>), and <code>ffsmall</code> is a <code>polredbest</code> ${cite("pari")} polynomial of the same field (it does not vanish at $J$).</p>
      <p>The $p$-adic logarithm forgets powers of $p$ and roots of unity, so the relation determines $J^r$ only up to them. The ${kl("certificates", "certificate comparison")} then checks at which number $f$ vanishes: at $J/p^{v(J)}$ or at $J$ (the <i>root</i>).</p>
      <ul><li><b>ok</b>: a relation was found and its polynomial vanishes at $J/p^{v}$ or at $J$;</li>
      <li><b>unverified</b>: a relation was found but its polynomial vanishes at neither; the certificate comparison does not count it;</li>
      <li><b>none</b>: no relation within the primes and dimensions tried;</li><li>“–”: no lindep file.</li></ul>
      <p>Lindep has no held-out check of its own.</p>`,
    see: ["primes", "support_lindep", "field_tier", "certificates"], source: "level_computations/recognition/lindep.py; darmonpoints/darmonvonk.py (prime_list_candidates); recognition/certificates.py (from_lindep)",
    reviewed: false,
  },
  primes: {
    cat: "methods", title: "Primes of a lindep relation",
    short: String.raw`The rational primes $\ell$ whose prime ideals appear with a non-zero exponent in the ${kl("lindep", "lindep")} relation. The relation uses one generator per prime ideal above $\ell$, so a prime can appear several times (different ideals above $\ell$, numbered $g_{\ell,1}, g_{\ell,2}, \dots$ on the value page). An empty list means that $J$ is a unit up to powers of $p$ and roots of unity. A small “s” marks primes taken from the ${kl("support_lindep", "support lindep")} (when there is no staged lindep relation).`,
    see: ["lindep", "support_lindep"], source: "SCHEMA.md",
    reviewed: false,
  },
  support_lindep: {
    cat: "methods", title: "Support lindep",
    short: String.raw`A ${kl("lindep", "lindep")} whose list of primes is the support of the element found by the ${kl("in_field", "in-field method")}: the primes $q$ with $v_{\mathfrak{P}}(x) \neq 0$ at some prime $\mathfrak{P}$ of $H$ above $q$. It finds the relation by itself, in a much smaller lattice, and gives a second ${kl("certificates", "certificate")} from a different method. Only the triplet 7.6.5 has support lindeps.`,
    see: ["lindep", "in_field", "certificates"], source: "db_handlers/jvalues_core.py (save_cycle_support_lindeps)",
    reviewed: false,
  },
  algdep: {
    cat: "methods", title: "Algdep",
    short: String.raw`A search, by lattice reduction (LLL), for a polynomial of given degree vanishing at $z$, where $z^{pw} = J\zeta$ for a root of unity $\zeta \in K_p$ and $pw \in \{1, 2, 4, 8, 16\}$. Several degrees are tried. The status is <b>success</b> when a polynomial was found whose height is small (below 5 times that of the defining polynomial of ${kl("H", "$H$")}), <b>returned</b> when one was found but it is not small, and <b>none</b> otherwise.`,
    body: String.raw`<p>The candidates $z$ are the value times every root of unity of ${kl("padic_field", "$K_p$")} and their $2^d$-th roots, $d \le 4$. For each degree the page shows the root power $pw$, the order of $\zeta$, the polynomial <code>ff</code> (vanishing at $z$) and its <code>polredbest</code> ${cite("pari")} form, and the polynomial of $J$ itself after removing the root (“de-rooted”). Algdep has a held-out check (“confirmed” in the ${kl("certificates", "certificates")}).</p>`,
    see: ["algdep_match", "certificates"], source: "level_computations/recognition/algdep.py; db_handlers/algdep_db.py (point_status, successful_keys, twist_data)",
    reviewed: false,
  },
  algdep_match: {
    cat: "methods", title: "Lindep field ≅ algdep field",
    short: String.raw`Whether the field defined by the ${kl("lindep", "lindep")} polynomial is isomorphic to the field of the smallest-degree successful ${kl("algdep", "algdep")} of the same value (<code>nfisisom</code> of ${cite("pari")}, 10 s limit). “absent”: no successful algdep; “–”: no lindep.`,
    see: ["lindep", "algdep"], source: "db_handlers/lindep_db.py (algdep_matches)",
    reviewed: false,
  },
  in_field: {
    cat: "methods", title: "In-field recognition",
    short: String.raw`A search for an element $x$ of $L = $ ${kl("H", "$H$")} with $\iota(x) = (J\zeta)^e$ for an embedding $\iota \colon L \hookrightarrow K_p$, a root of unity $\zeta$ and a power $e$, without a list of primes: one lattice reduction in $\mathcal{O}_L$ (or $\mathcal{O}_L^2$). The column says whether a solution was accepted; $e$ is the power found.`,
    body: String.raw`<p>Two forms: the <b>quotient</b> form finds $\beta, \gamma \in \mathcal{O}_L$ with $\iota(\beta) = z\,\iota(\gamma)$, $x = \beta/\gamma$; the <b>involution</b> form (for norm-one values, $z \cdot \mathrm{Frob}(z) = 1$) finds $\beta$ with $x = \beta / s(\beta)$, $s$ an automorphism of order 2 (Hilbert 90).</p>
      <p><b>Acceptance</b>: the lattice is reduced with some digits held out, and the solution must also satisfy the congruence on them. A random lattice vector does so with probability about $p^{-\text{held}}$, without any arithmetic assumption. Coordinates are in the power basis of the generator of $L$.</p>`,
    see: ["certificates", "support_lindep", "H"], source: "level_computations/recognition/in_field.py",
    reviewed: false,
  },

  // CERTIFICATES AND FIELDS
  certificates: {
    cat: "certificates", title: "Certificates and their comparison",
    short: String.raw`Each method that recognizes $J$ (${kl("lindep", "lindep")}, ${kl("algdep", "algdep")}, ${kl("in_field", "in-field")}) claims an algebraic number. All claims are reduced to the minimal polynomial over $\mathbb{Q}$ of the canonical value $\tilde{J} = (J/p^{v(J)})^M$, $M = \operatorname{lcm}(12, p^2 - 1)$, which removes the roots of unity, powers and powers of $p$ on which the methods differ. <b>agree</b>: several methods count and give the same polynomial; <b>single</b>: one method counts; <b>conflict</b>: several count and some differ; <b>none</b>: none counts.`,
    body: String.raw`<p>For each certificate the page shows the ${kl("cert_degree", "degree")} of that polynomial, how many $p$-adic digits it cancels at $\tilde{J}$ (next to the precision of $\tilde{J}$), whether the method's own held-out check passed (“confirmed”; lindep has none) and whether it counts (a certificate whose check failed, or whose polynomial vanishes nowhere, is listed but not counted). Certificates with equal polynomials share a group (fingerprint).</p>
      <p><b>What agreement means.</b> Two methods that agree found the same algebraic number independently; a conflict means that at least one accepted a spurious relation. Agreement is strong ${kl("evidence", "numerical evidence")}, not a proof that $J$ equals that number.</p>`,
    see: ["evidence", "cert_degree", "lindep", "algdep", "in_field"], source: "level_computations/recognition/certificates.py (compare)",
    reviewed: false,
  },
  derived_certificate: {
    cat: "certificates", title: "Derived certificates",
    short: String.raw`A derived certificate recognizes a product $J = \prod_i V_i^{c_i}$ of values that already have ${kl("in_field", "in-field")} certificates $x_i$ (in $L$, or in a subfield such as ${kl("T_field", "$K_{co} K_{cy}$")} for $J_0$), without a lattice reduction: $y = \prod_i x_i^{E c_i / e_i}$ is an element of $L$ with $\iota(y) = (J \zeta)^E$. It counts only when the canonical polynomial of $y$ cancels more than half of the $p$-adic digits of $\tilde{J}$ for this $J$ (see ${kl("certificates", "certificates")}).`,
    body: String.raw`<p>Here $\iota(x_i) = (V_i \zeta_i)^{e_i}$ are the in-field claims, $E$ is the least positive rational with every $E c_i / e_i$ an integer, and the subfields are embedded into $L$ by the embedding that matches the $p$-adic embeddings. The page states the product used (the route): $J_n = (J^-)^{(p-1)/2} J_0$, and $J_q = (J^+)^{(p+1)/2} J_n^{-1}$ or $(J^+)^{(p+1)/2} (J^-)^{-(p-1)/2} J_0^{-1}$. A derived certificate is not independent of the in-field certificates it uses, but it is checked against $J$ itself; next to a direct in-field certificate of $J$ it is a second method.</p>`,
    see: ["certificates", "in_field", "lift_free", "parity"], source: "level-computations-dev/level_computations/recognition/derived.py; db_handlers/jvalues_core.py (derived_routes)",
    reviewed: false,
  },
  cert_degree: {
    cat: "certificates", title: "Degree",
    short: String.raw`The degree over $\mathbb{Q}$ of the canonical polynomial of a value (the minimal polynomial of $\tilde{J} = (J/p^{v(J)})^M$, see ${kl("certificates", "certificates")}), when all counted certificates have the same degree.`,
    see: ["certificates"], source: "SCHEMA.md",
    reviewed: false,
  },
  H: {
    cat: "certificates", title: "The field H",
    short: String.raw`$H$ is the compositum of the narrow ring class fields of the orders $\mathcal{O}_{co}$ and $\mathcal{O}_{cy}$ of ${kl("discriminants", "discriminants")} $D_{co}$ and $D_{cy}$ (their narrow Hilbert class fields when both are fundamental), given by a defining polynomial. It is the field where the conjectures place the ${kl("jvalue", "J values")} ${cite("gmx21")}, and the field in which ${kl("lindep", "lindep")} and the ${kl("in_field", "in-field method")} search.`,
    body: String.raw`<p>The polynomial is computed with <code>bnrclassfield</code> and <code>polcompositum</code> of ${cite("pari")}, reduced with <code>polredabs</code> when a narrow class group is not cyclic or a discriminant is not fundamental (so that it does not depend on the run).</p>`,
    see: ["T_field", "field_tier", "discriminants"], source: "level-computations-dev/dvk_wrappers.py (conjectural_field_poly)",
    reviewed: false,
  },
  T_field: {
    cat: "certificates", title: "The field Kco Kcy",
    short: String.raw`$K_{co} K_{cy} = \mathbb{Q}(\sqrt{D_{co}}, \sqrt{D_{cy}})$, the compositum of the two real quadratic fields of a value; it is a subfield of ${kl("H", "$H$")}. A value whose field lies in $K_{co} K_{cy}$ is called trivial (${kl("field_tier", "field of J")}).`,
    see: ["field_tier", "H"], source: "dvk_wrappers.py (trivial_subfield_poly)",
    reviewed: false,
  },
  field_tier: {
    cat: "certificates", title: "Field of J",
    short: String.raw`Where the field generated by the root of the ${kl("lindep", "lindep")} polynomial ($J$ or $J/p^{v}$, <i>not</i> $J^r$) sits relative to ${kl("H", "$H$")}: <b>trivial</b> (inside ${kl("T_field", "$K_{co} K_{cy}$")}), <b>generating</b> (isomorphic to $H$), <b>in_H</b> (inside $H$, neither trivial nor all of $H$), <b>outside_H</b> (not inside $H$), <b>undecided</b> (a check timed out).`,
    body: String.raw`<p>When a value has no staged lindep relation but a ${kl("support_lindep", "support lindep")} (7.6.5), the field of the support lindep is shown, marked with a small “s”.</p>
      <p>The checks are <code>nfisincl</code> and <code>nfisisom</code> of ${cite("pari")} on the polredbest polynomial, with a 10 s limit.</p>
      <p><b>What outside_H means.</b> The value $J$ (or $J/p^{v}$) itself does not lie in a subfield of $H$. It does <i>not</i> mean that the value was not recognized: the lindep relation still gives $J^r$ in $H$ up to a root of unity and a power of $p$. Typically $r > 1$ and $J$ generates a Kummer-type extension of $H$. Whether this is compatible with the conjectures depends on the ${kl("parity", "parity")} and the normalization; see the articles.</p>`,
    see: ["H", "T_field", "lindep"], source: "db_handlers/report_utils.py (compute_field_checks)",
    reviewed: false,
  },
  evidence: {
    cat: "certificates", title: "Numerical evidence",
    short: String.raw`A recognition is a relation that holds to the stated number of $p$-adic digits. It is numerical evidence, not a proof. The site shows, for each value, the digits cancelled, the held-out checks and whether independent methods agree (${kl("certificates", "certificates")}), so that the strength of the evidence can be judged.`,
    see: ["certificates"], source: "",
    reviewed: false,
  },

  // PRECOMPUTED DATA
  quaternion_algebra: {
    cat: "precomputed", title: "Quaternion algebra",
    short: String.raw`$B = \left(\frac{a, b}{\mathbb{Q}}\right)$, with basis $1, i, j, k$, $i^2 = a$, $j^2 = b$, $ij = -ji = k$, of discriminant $D$: the product of the primes at which $B$ ramifies ($B \otimes \mathbb{Q}_\ell$ a division algebra). All algebras here are indefinite ($B \otimes \mathbb{R} \cong M_2(\mathbb{R})$), so $D$ is a product of an even number of primes. Quaternions are written by their coordinates in $1, i, j, k$ ${cite("voi21")}.`,
    see: ["eichler_order", "triplet"], source: "datasets/Precomputed_data/quaternion_algebras.json",
    reviewed: false,
  },
  eichler_order: {
    cat: "precomputed", title: "Eichler order",
    short: String.raw`An Eichler order $R(N)$ of level $N$ in the ${kl("quaternion_algebra", "quaternion algebra")} $B$: the intersection of two maximal orders, with $R(N) \otimes \mathbb{Z}_\ell \cong \begin{pmatrix} \mathbb{Z}_\ell & \mathbb{Z}_\ell \\ N\mathbb{Z}_\ell & \mathbb{Z}_\ell \end{pmatrix}$ for $\ell \mid N$ and maximal at the other primes; $R(1)$ is a maximal order ${cite("voi21")}. It is given by a $\mathbb{Z}$-basis in the coordinates $1, i, j, k$. Each ${kl("triplet", "triplet")} uses $R(N)$ and its suborder $R(pN)$.`,
    see: ["fuchsian_group", "optimal_embedding", "triplet"], source: "[Gon26, Def. 2.7]; datasets/Precomputed_data/eichler_orders.json",
    reviewed: false,
  },
  candidate: {
    cat: "precomputed", title: "Candidate and admissible discriminants",
    short: String.raw`The precomputed data of a ${kl("triplet", "triplet")} $p.D.N$: the prime $p$, the admissible discriminants up to a bound, and Hecke data. A discriminant $\Delta$ is admissible when it is a fundamental discriminant, $\Delta > 1$, no prime $\ell \mid Dp$ splits in $\mathbb{Q}(\sqrt{\Delta})$, no prime $\ell \mid N$ is inert in it, and $p \nmid \Delta$; then $p$ is inert in $\mathbb{Q}(\sqrt{\Delta})$ and ${kl("optimal_embedding", "optimal embeddings")} of discriminant $\Delta$ into $R(N)$ exist ${cite("voi21")}.`,
    body: String.raw`<p>The Hecke data is a list of pairs $(\ell, P)$, a polynomial $P$ in the Hecke operator at $\ell$, considered for the ${kl("killer", "Hecke killer")}; the killer actually used by each exported run is recorded with the run. The candidate also requires the Eichler orders $R(N)$ and $R(pN)$ and the lists of embeddings of each admissible discriminant.</p>`,
    see: ["triplet", "killer", "sarith_group", "discriminants"], source: "datasets/Precomputed_data/candidates.json; Scripts/candidate_generation.py; darmonpoints/darmonvonk.py (admissible_discriminants)",
    reviewed: false,
  },
  optimal_embedding: {
    cat: "precomputed", title: "Optimal embeddings",
    short: String.raw`An embedding $\psi \colon K \hookrightarrow B$ of a real quadratic field is $(\mathcal{O}, R(N))$-optimal, for an order $\mathcal{O} \subseteq \mathcal{O}_K$, when $\psi^{-1}(R(N)) = \mathcal{O}$; $\mathcal{E}(\mathcal{O}, R(N))$ is the set of them ${cite("gon26", "§3.1")}. The precomputed data lists representatives of $\Gamma_0(N) \backslash \mathcal{E}(\mathcal{O}, R(N))$ (conjugacy by norm-one units of $R(N)$), computed with ${cite("qq")}; each is given by the image of $(\delta + \sqrt{\Delta})/2$ in the coordinates $1, i, j, k$. Their positions are the ${kl("embeddings", "indices $i$, $j$")} of the J values.`,
    see: ["embeddings", "sc_label", "eichler_order"], source: "datasets/Precomputed_data/embeddings.json",
    reviewed: false,
  },
  fuchsian_group: {
    cat: "precomputed", title: "Fuchsian group of an order",
    short: String.raw`The group $\iota_\infty(\Gamma_0(M))/\{\pm 1\}$, $\Gamma_0(M) = R(M)^\times_1$ the norm-one units of an ${kl("eichler_order", "Eichler order")}, acting on the upper half plane $\mathcal{H}$; for a triplet, $M = N$ and $M = pN$. It is stored exactly: generators (quaternions), relation words, a fundamental domain and the splitting $\iota_\infty$ at infinity, computed with ${cite("magma")}. The abelian invariants of $\Gamma_0(M)^{\mathrm{ab}}$ are stored as a check. The data rebuild the group without Magma.`,
    see: ["sarith_group", "eichler_order", "killer"], source: "darmonpoints-dev/darmonpoints/arithgroup_io.py",
    reviewed: false,
  },
  sarith_group: {
    cat: "precomputed", title: "Group data of a triplet",
    short: String.raw`Everything the computation of a ${kl("triplet", "triplet")} needs about its groups, stored exactly: the ${kl("fuchsian_group", "Fuchsian groups")} $\Gamma_0(N)$ and $\Gamma_0(pN)$, the Atkin–Lehner element $w_p \in R(pN)$, the coset representatives used for $U_p$ ${cite("gon26", "Def. 3.25–3.26")}, and the $p$-adic splitting $\iota_p$ to a finite precision. ${cite("dp")} calls this an S-arithmetic group: it determines the $p$-arithmetic group $R(N)[1/p]^\times_1$ used by ${cite("dv21")}, although the construction itself only uses $\Gamma_0(N)$ and $\Gamma_0(pN)$.`,
    see: ["fuchsian_group", "triplet"], source: "darmonpoints-dev/darmonpoints/arithgroup_io.py",
    reviewed: false,
  },

  // USING THE DATA
  label: {
    cat: "usage", title: "Labels of values",
    short: String.raw`A ${kl("jvalue", "J value")} is labelled $p.D.N\text{-}D_{co}.D_{cy}\text{-}i.j\text{-}\mathrm{parity}$, e.g. <code>5.6.1-8.53-0.3-Je</code>: the ${kl("triplet", "triplet")}, the two ${kl("discriminants", "discriminants")}, the two ${kl("embeddings", "embedding indices")} and the ${kl("parity", "parity")} (Jp, Jm, Je, Jo). The label is the address of its page.`,
    see: ["triplet", "discriminants", "embeddings", "parity"], source: "SCHEMA.md",
    reviewed: false,
  },
  sage: {
    cat: "usage", title: "Sage code",
    short: String.raw`Every value has one line of ${cite("sage")} code that defines the ${kl("padic_field", "$p$-adic field")} $K_p$ (variable <code>K</code>, generator <code>g</code>), the value $J$ exactly to its precision, the ${kl("H", "field $H$")} and the ${kl("lindep", "lindep")} polynomial $f$, with a comment saying where $f$ vanishes. Every line was run in Sage and gives the stored value.`,
    body: String.raw`<p>On the table: Ctrl+double-click (⌘+double-click) a row copies its line; the checkboxes and “Copy selected as Sage” copy a block defining dictionaries <code>J[label]</code>, <code>f[label]</code> and <code>H[(Dco, Dcy)]</code>. Copying to the clipboard needs https or localhost; otherwise a window shows the text to copy.</p>`,
    see: ["padic_field", "label"], source: "exporter/export_jvalues.py (sage_line); tests/check_export.py",
    reviewed: false,
  },
  provenance: {
    cat: "usage", title: "Data version and provenance",
    short: String.raw`The data come from a versioned dataset repository at a stated commit, exported at a pinned precision per ${kl("triplet", "triplet")}. Each value page lists the files it was read from, the computation run, the ${kl("killer", "Hecke killer")} and the commits of the code. The format is documented in SCHEMA.md.`,
    see: ["sage"], source: "SCHEMA.md; exporter/levels.json",
    reviewed: false,
  },

  // REFERENCES
  ref_gon26: {
    cat: "references", title: "[Gon26] Gonzalo Calbetó",
    short: String.raw`G. Gonzalo Calbetó, <i>Quaternionic $p$-adic singular moduli with a level structure</i>, in preparation. The notation of this site follows it.`,
    see: [], source: "", reviewed: false,
  },
  ref_gmx21: {
    cat: "references", title: "[GMX21] Guitart, Masdeu, Xarles",
    short: String.raw`X. Guitart, M. Masdeu, X. Xarles, <i>A quaternionic construction of $p$-adic singular moduli</i>, Res. Math. Sci. 8 (2021), no. 3, Paper No. 45. <a href="https://doi.org/10.1007/s40687-021-00274-3">doi:10.1007/s40687-021-00274-3</a>`,
    see: [], source: "", reviewed: false,
  },
  ref_dv21: {
    cat: "references", title: "[DV21] Darmon, Vonk",
    short: String.raw`H. Darmon, J. Vonk, <i>Singular moduli for real quadratic fields: a rigid analytic approach</i>, Duke Math. J. 170 (2021), no. 1, 23–93. <a href="https://doi.org/10.1215/00127094-2020-0035">doi:10.1215/00127094-2020-0035</a>`,
    see: [], source: "", reviewed: false,
  },
  ref_gre09: {
    cat: "references", title: "[Gre09] Greenberg",
    short: String.raw`M. Greenberg, <i>Stark–Heegner points and the cohomology of quaternionic Shimura varieties</i>, Duke Math. J. 147 (2009), no. 3, 541–575. <a href="https://doi.org/10.1215/00127094-2009-017">doi:10.1215/00127094-2009-017</a>`,
    see: [], source: "", reviewed: false,
  },
  ref_ric21: {
    cat: "references", title: "[Ric21] Rickards, thesis",
    short: String.raw`J. Rickards, <i>Intersections of closed geodesics on Shimura curves</i>, PhD thesis, McGill University, 2021.`,
    see: [], source: "", reviewed: false,
  },
  ref_voi21: {
    cat: "references", title: "[Voi21] Voight, Quaternion algebras",
    short: String.raw`J. Voight, <i>Quaternion algebras</i>, Graduate Texts in Mathematics 288, Springer, 2021. <a href="https://doi.org/10.1007/978-3-030-56694-4">doi:10.1007/978-3-030-56694-4</a> (open access).`,
    see: [], source: "", reviewed: false,
  },
  ref_qq: {
    cat: "references", title: "Q-Quadratic",
    short: String.raw`J. Rickards, <i>Q-Quadratic</i>, a PARI/GP package for binary quadratic forms and quaternion algebras over $\mathbb{Q}$: <a href="https://github.com/JamesRickards-Canada/Q-Quadratic">github.com/JamesRickards-Canada/Q-Quadratic</a>. Its functions (<code>qa_embed</code>, <code>bqf_ncgp_lexic</code>, …) are documented in the <a href="${QQ_GUIDE}">GP guide</a>.`,
    see: [], source: "", reviewed: false,
  },
  ref_dp: {
    cat: "references", title: "darmonpoints",
    short: String.raw`M. Masdeu, <i>darmonpoints</i>, a SageMath package for Darmon points and Darmon–Vonk cocycles: <a href="https://github.com/mmasdeu/darmonpoints">github.com/mmasdeu/darmonpoints</a>. The computations use an extended version of it.`,
    see: [], source: "", reviewed: false,
  },
  ref_pari: {
    cat: "references", title: "PARI/GP",
    short: String.raw`The PARI Group, <i>PARI/GP</i>: <a href="https://pari.math.u-bordeaux.fr/">pari.math.u-bordeaux.fr</a>. The functions used (<code>polredbest</code>, <code>polredabs</code>, <code>nfisincl</code>, <code>nfisisom</code>, <code>bnrclassfield</code>, <code>polcompositum</code>) are documented in its <a href="https://pari.math.u-bordeaux.fr/dochtml/html/">user's guide</a>.`,
    see: [], source: "", reviewed: false,
  },
  ref_magma: {
    cat: "references", title: "Magma",
    short: String.raw`W. Bosma, J. Cannon, C. Playoust, <i>The Magma algebra system I: the user language</i>, J. Symbolic Comput. 24 (1997), 235–265. <a href="https://doi.org/10.1006/jsco.1996.0125">doi:10.1006/jsco.1996.0125</a>`,
    see: [], source: "", reviewed: false,
  },
  ref_sage: {
    cat: "references", title: "SageMath",
    short: String.raw`The Sage Developers, <i>SageMath</i>: <a href="https://www.sagemath.org">sagemath.org</a>.`,
    see: [], source: "", reviewed: false,
  },

  // INVESTIGATIONS: Hecke operators as discriminant rising (investigations/rising/). DRAFT 2026-12-09.
  rickards_conjecture: {
    cat: "inv_rickards", title: "Rickards' conjecture on the factorisation of J values",
    short: String.raw`Darmon–Vonk ${cite("dv21", "Conj. 3.27")} and Rickards ${cite("ric21", "Conj. 12")}, for $\Gamma = \mathrm{SL}_2(\mathbb{Z}[1/p])$: if a prime $q$ splits in $K_1$ or in $K_2$ then $\mathrm{ord}_q J_p(\tau_1, \tau_2) = 0$; otherwise, for a suitable embedding of $H$ into $\overline{\mathbb{Q}}_q$, $\mathrm{ord}_q J_p(\tau_1, \tau_2) = (\varphi_1 \cdot \varphi_2)_q$, the ${kl("rickards_int", "$q$-weighted intersection number")}, in a maximal order of the quaternion algebra ramified at $\{p, q\}$, of the optimal embeddings $\varphi_i$ attached to $\tau_i$.`,
    body: String.raw`<p>Our J values come from the algebra $B$ of discriminant $D$, split at $p$. The transcription tested here replaces the algebra ramified at $\{p, q\}$ by the algebra of discriminant $D p q$ (the <i>core</i> comparison, for $q$ coprime to $Dp$); the cases $q \mid D$ and $q = p$ are explored with other algebras (${kl("rickards_tier", "tiers")}). The bijections $\varphi \mapsto \alpha(\varphi)$ between our embeddings and those of the comparison order are not given by the conjecture: the investigation searches the ${kl("rickards_maps", "strong maps")}, compatible with orientations and class groups.</p><p>The observed side is $\mathrm{ord}_{\mathfrak P} J$ at each prime $\mathfrak P$ of the field $H$ above $q$, computed exactly from J located in $H$ (${kl("rickards_levelB", "valuation sources")}). Status: ${kl("evidence", "numerical evidence")}.</p>`,
    see: ["rickards_int", "rickards_maps", "rickards_tier", "rickards_verdict"], source: "investigations/h_rickards_intersections/run.py (docstring); results/REPORT.md", reviewed: false,
  },
  rickards_int: {
    cat: "inv_rickards", title: "q-weighted intersection number Int^q",
    short: String.raw`For two optimal embeddings $\varphi_1, \varphi_2$ into an order $\mathcal{O}$, $\mathrm{Int}^q(\varphi_1, \varphi_2) = \sum \operatorname{sign}(\ell)\,(b + v_q(\ell))$ over the $x$-linked pairs of Rickards' ${cite("qq")}, with $\ell$ their signed level; $b = 1$ is Rickards' $\mathrm{Int}^q$ (Darmon–Vonk (70)–(71)), $b = 0$ the weight of Darmon–Vonk (39)–(40), used here only at $q = p$.`,
    body: String.raw`<p>The matrix $M = \mathrm{Int}^q$ is computed between all the optimal embeddings of discriminants $D_{co}$ and $D_{cy}$ into the comparison order, listed in Q-Quadratic's sorted tables: one row per orientation (labelled by the primes at which it differs from the first) and one position per narrow class. The computation is reproducible: with gp's seed 0 the export recomputes every table and matrix and finds the stored ones.</p>`,
    see: ["rickards_conjecture", "rickards_maps"], source: "level_computations/intersections.gp (iq_weight, iq_tablematrix)", reviewed: false,
  },
  rickards_tier: {
    cat: "inv_rickards", title: "Tiers and cases of a comparison",
    short: String.raw`<b>Core, under the hypotheses</b>: $q$ coprime to $D p D_{co} D_{cy}$ and $\gcd(D_{co}, D_{cy}) = 1$, compared in the algebra of discriminant $Dpq$; this is the transcription of the conjecture. <b>Core, outside the hypotheses</b>: the same algebra when $q \mid D_{co}D_{cy}$ or the discriminants share a factor. <b>Exploratory</b> ($q \mid D$): the swap algebra of discriminant $Dp/q$ and an Eichler order of level $q$ in it, not part of the conjecture. <b>Diagnostics</b> ($q = p$): $B$ itself with our own embeddings, the analogue of Darmon–Vonk Thm. 3.26.`,
    see: ["rickards_conjecture", "rickards_qp"], source: "investigations/h_rickards_intersections/summary.py", reviewed: false,
  },
  rickards_maps: {
    cat: "inv_rickards", title: "Strong maps",
    short: String.raw`A strong map sends our embedding $a$ (row $r$, class position $i$ in our sorted table) to the comparison embedding in the row labelled $((\mathrm{label}(r) \cap \mathrm{Ram}) \,\triangle\, s) \cup c$ at position $t \cdot i$: $s$ shifts our orientations at the ramified primes of $D$, $c$ fixes the orientation at the primes not ramified in $B$ (such as $p$, $q$), $t$ is a class translation. A match is $V[a, b] = \pm M[\alpha(a)][\beta(b)]$ for a pair of strong maps and one global sign.`,
    body: String.raw`<p>The export lists the parameters $(s, c, t)$ of the best pair and its images. The number of exact (map pair, sign) among all of them is shown as “exact maps”; when the matrix is not identically 0, the ${kl("rickards_nullrate", "null rate")} says how informative a match is. Weak maps (class-equivariant only, orbit by orbit) are tried when no strong map matches; they never match exactly in this data.</p>`,
    see: ["rickards_nullrate", "rickards_verdict"], source: "level_computations/intersections.py (strong_maps, match_tables)", reviewed: false,
  },
  rickards_nullrate: {
    cat: "inv_rickards", title: "Null rate",
    short: String.raw`The fraction of 200 seeded random shuffles of the observed entries that still match the predicted matrix exactly under some strong map pair and sign. A null rate of 0 means that no shuffle matches: the match says something beyond the freedom left by the maps.`,
    see: ["rickards_maps"], source: "level_computations/intersections.py (null_rate)", reviewed: false,
  },
  rickards_norm: {
    cat: "inv_rickards", title: "Normalisation ord_P or ord_q",
    short: String.raw`$\mathrm{ord}_{\mathfrak P}$ is normalised by $\mathrm{ord}_{\mathfrak P}(\mathfrak P) = 1$, so $\mathrm{ord}_q = \mathrm{ord}_{\mathfrak P}/e$ for a prime $\mathfrak P$ of ramification index $e$ over $q$. When $q$ ramifies in $H$ ($e > 1$) both normalisations are compared, and the better one is kept for the verdict. All valuations are of J of the cycle, i.e. divided by the ${kl("cycle_factor", "cycle factor")} f.`,
    see: ["rickards_verdict"], source: "investigations/h_rickards_intersections/run.py", reviewed: false,
  },
  rickards_levelB: {
    cat: "inv_rickards", title: "Valuation sources",
    short: String.raw`$\mathrm{ord}_{\mathfrak P} J$ is computed in the field $H$ in two independent ways: from the ${kl("lindep", "lindep")} polynomial, by locating an element $\rho \in H$ whose image in $\mathbb{Q}_{p^2}$ is $p^s \zeta J^k$ ($\mathrm{ord}_{\mathfrak P} J = \mathrm{ord}_{\mathfrak P}(\rho)/k$); and from the ${kl("in_field", "in-field")} element $x$ with $x = (J\zeta)^e$. The primes $\mathfrak P$ are those of PARI's idealprimedec, exported as $(q, \alpha)$ so that they can be rebuilt in any order.`,
    body: String.raw`<p>The two sources agree at every prime for the 2,376 records that have both. 56 values rest on the lindep location only; 576 records have neither (their pairs were not recognized).</p>`,
    see: ["in_field", "lindep", "rickards_selfcheck"], source: "investigations/h_rickards_intersections/run.py (observed, locate_lindep, in_field_valuations)", reviewed: false,
  },
  rickards_parity: {
    cat: "inv_rickards", title: "Parities in the comparison",
    short: String.raw`The conjecture is about $J_p(\tau_1, \tau_2)$; the parity ${kl("parity", "Jp")} $= J_{even} J_0 / J_{odd}$ plays its role here. The parities Jm, Je and Jo go through the same comparison as an exploration.`,
    see: ["parity", "rickards_conjecture"], source: "", reviewed: false,
  },
  rickards_verdict: {
    cat: "inv_rickards", title: "Verdict of a comparison",
    short: String.raw`Per prime $\mathfrak P$ of $H$ above $q$: <b>exact</b> if a strong map pair matches every entry, <b>zero=zero</b> if observed and predicted are both identically 0, else <b>mismatch</b>. The verdict of the comparison is zero=zero when every prime is; otherwise the common verdict of the primes where the observed matrix is not 0 (<b>mixed</b> if they differ).`,
    body: String.raw`<p>The summary of the run kept the best prime instead; for 24 comparisons at $q = p$ that read “zero” although another prime mismatches. The <b>shape</b> of a non-exact comparison says where the two sides agree under some map pair: “obs ⊂ pred” (equal wherever the observed value is not 0), “pred ⊂ obs”, “observed 0”, “predicted 0” or “neither”.</p>`,
    see: ["rickards_maps", "rickards_norm"], source: "exporter/export_rickards.py (comparison_verdict)", reviewed: false,
  },
  rickards_qp: {
    cat: "inv_rickards", title: "The case q = p",
    short: String.raw`At $q = p$ the comparison uses $B$ itself and our stored embeddings, weighted by $\operatorname{sign}(\ell)\, v_p(\ell)$ ($b = 0$, Darmon–Vonk (39)–(40)) and by $\operatorname{sign}(\ell)(1 + v_p(\ell))$ ($b = 1$). No row matches exactly: where both sides are non-zero the observed value is $\pm\mathrm{Int}^p$ on part of the support, and for the pairs of 93 with 8 or 92 the observed $\pm1$ stands against $\mathrm{Int}^p = \pm 2$.`,
    see: ["rickards_tier"], source: "results/REPORT.md (Rerun at P700)", reviewed: false,
  },
  rickards_step0: {
    cat: "inv_rickards", title: "Step 0: calibration on Darmon–Vonk's tables",
    short: String.raw`Before using our J values, the comparison code was run on the examples of Darmon–Vonk ${cite("dv21", "Tables 3.30, 3.32, 3.34")} (for $\mathrm{SL}_2(\mathbb{Z}[1/p])$): all 17 rows are reproduced. This fixes the sign convention ($I - I'$ against $J^+$; 4 rows need the swapped orientation) and the normalisation of the Newton slopes ($\mathrm{ord}_q$, or $\mathrm{ord}_{\mathfrak P}$ with $e = 2$ in 2 rows).`,
    see: ["rickards_int"], source: "investigations/h_rickards_intersections/validate_dv.py", reviewed: false,
  },
  rickards_selfcheck: {
    cat: "inv_rickards", title: "Check it yourself",
    short: String.raw`Each comparison page gives three checks: in the page, $\pm M[\alpha(a)][\beta(b)]$ recomputed from the stored matrix and the images of the maps and compared with every observed entry; a plain PARI/GP script that rebuilds each prime $\mathfrak P = (q, \alpha)$ of $H$ and recomputes $\mathrm{ord}_{\mathfrak P} J = \mathrm{ord}_{\mathfrak P}(x)/(\mathrm{power}\cdot f)$ from the in-field element $x$ of the main database; and a gp script with Rickards' ${cite("qq")} that rebuilds the comparison order from the algebra $(a, b)$ and its basis and recomputes $\mathrm{Int}^q$ between the stored embeddings.`,
    body: String.raw`<p>All three are run for every comparison before each release (tests/check_rickards_snippets.py): the in-page check agrees with the stored verdicts, every valuation is recovered, and every $\mathrm{Int}^q$ matrix is reproduced exactly (no random seed is involved once the order is given).</p>`,
    see: ["rickards_maps", "rickards_levelB", "rickards_int"], source: "site/assets/rickards.js (jsCheck, gpValuationSnippet, gpIntSnippet)", reviewed: false,
  },
  rising_model: {
    cat: "inv_rising", title: "Hecke operators as discriminant rising",
    short: String.raw`For a prime $\ell \nmid 30$, the Hecke operator $T_\ell$ replaces the cycle of an ${kl("embeddings", "optimal embedding")} $\psi$ of $\mathcal{O}_D$ by the cycles of its $\ell + 1$ neighbours $\alpha\psi\alpha^{-1}$, $\alpha \in R$ of reduced norm $\ell$. The $1 + (D/\ell)$ neighbours that are again optimal for $\mathcal{O}_D$ are the ${kl("rising_narrow", "$[\mathfrak l]\psi$")}; the others are optimal for the order of conductor $\ell$, of discriminant $D\ell^2$, and form the ${kl("rising_fibre", "fibre")} of $\psi$. Hence $J(T_\ell\Delta_\psi) = \zeta \prod_{\psi' \in \mathrm{fibre}(\psi)} J(\Delta_{\psi'}) \prod_{\mathfrak l \mid \ell} J(\Delta_{[\mathfrak l]\psi})$ with $\zeta$ a root of unity.`,
    body: String.raw`<p>This is the classical action of $T_\ell$ on optimal embeddings, as for Heegner points. The investigation checks it numerically, for every stored Hecke-acted value, with the prediction computed exactly from the embeddings (${kl("rising_check", "the check")}). The conductor-$\ell$ factors are written on the stored classes of discriminant $D\ell^2$, with the ${kl("rising_orientation", "orientation convention")} of the stored cycles.</p>`,
    see: ["rising_fibre", "rising_narrow", "rising_orientation", "rising_check", "rising_side"], source: "investigations/z_hecke_eigenforms/reports/rising_discriminants.md", reviewed: false,
  },
  rising_fibre: {
    cat: "inv_rising", title: "Fibre and unit index",
    short: String.raw`The $\ell - (D/\ell)$ neighbours of $\psi$ that are optimal for $\mathcal{O}_{D\ell^2} = \mathbb{Z} + \ell\mathcal{O}_D$ are permuted by the units of $\mathcal{O}_D$ in orbits of size $u_\ell$, the least $k \ge 1$ with $\varepsilon^k \in \mathcal{O}_{D\ell^2}$ ($\varepsilon$ the generator of the norm-one units). Each orbit is one cycle of conductor $\ell$, so the fibre of $\psi$ has $(\ell - (D/\ell))/u_\ell$ classes, and the order of discriminant $D\ell^2$ has $\#\mathrm{emb}(D)\,(\ell - (D/\ell))/u_\ell$ optimal embeddings.`,
    body: String.raw`<p>Which stored embedding $\varphi$ of discriminant $D\ell^2$ is in the fibre of $\psi$ is decided exactly: it is when the reduced norm on the lattice of intertwiners $\{x \in R : x\,\psi(\ell\sqrt D) = \varphi(\sqrt{D\ell^2})\,x\}$ represents $\ell$. That norm is $g$ times a primitive binary quadratic form of discriminant $D$, so the question is an equivalence of forms.</p>`,
    see: ["rising_model", "rising_narrow"], source: "rising_dataset/scripts/fibre_table.py", reviewed: false,
  },
  rising_narrow: {
    cat: "inv_rising", title: "Conductor-1 neighbours and the narrow class",
    short: String.raw`When $\ell$ splits in $\mathbb{Q}(\sqrt D)$, two neighbours of $\psi$ are again optimal for $\mathcal{O}_D$: $[\mathfrak l]\psi$ and $[\bar{\mathfrak l}]\psi$, where the narrow class group $\mathrm{Cl}^+(D)$ acts on the optimal embeddings; when $\ell$ ramifies there is one, $[\mathfrak l]\psi$; when $\ell$ is inert, none. $[\mathfrak l]\psi = \psi$ exactly when $\mathfrak l$ has a totally positive generator.`,
    body: String.raw`<p>The class is computed from the binary quadratic form of the intertwiner lattice of $\psi$ and $\psi'$, compared with the forms $(\ell, b, c)$ of the primes above $\ell$. For the exported discriminants $\mathrm{Cl}^+(D)$ is 1, $C_2$ or $C_2 \times C_2$ (168, 348).</p>`,
    see: ["rising_model", "rising_fibre"], source: "", reviewed: false,
  },
  rising_orientation: {
    cat: "inv_rising", title: "Orientation of the stored conductor-ℓ cycles (u, q)",
    short: String.raw`The stored cycle of an embedding $\varphi$ of discriminant $D\ell^2$ uses its own unit and the fixed point $\tau_\varphi$ on which $\varphi(\sqrt{D\ell^2})$ acts by the chosen square root in $\mathbb{Q}_{25}$; the Hecke translate of $\Delta_\psi$ uses the unit of $D$ and the point $\alpha\tau_\psi$. With $u = \pm1$ the relative direction of the units and $q = \sqrt{4D\ell^2}/(\ell\sqrt{4D}) = \pm1$, a fibre class $\varphi$ enters as $J(\Delta_\varphi)^{u}$ when $q = 1$, and as $J(\Delta_{\bar\varphi})^{-u}$ when $q = -1$.`,
    body: String.raw`<p>Reversing the unit inverts $J$; changing the fixed point does not: the piece $(\gamma_\varphi, \bar\tau_\varphi)$ is the reversed cycle of the conjugate embedding $\bar\varphi$. The point pages show, for $q = -1$, which fibre member each stored class comes from. $q$ depends on $\ell$ modulo 5 and on the model of $\mathbb{Q}_{25}$ of the run.</p>
      <p><b>Field convention.</b> The values of this investigation were computed before the ${kl("padic_field", "B1 convention")}, each pair in the model of $\mathbb{Q}(\sqrt{D_{co}})$ stated on its page. Every check here compares values of one pair, computed in the same field and session, so no verdict depends on the convention. To compare these values with values computed in the B1 field $\mathbb{Q}_5(\sqrt{2})$ (all computations from December 2026 on), use the ${kl("lift_free", "lift-free")} values $J^+$ and $J_q$ and the conversion described under ${kl("padic_field", "p-adic field")}. The models $x^2 - 2$, $x^2 - x - 13$ and $x^2 - x - 23$ ($D_{co} = 8, 53, 93$) choose the signs of $\sqrt{D_{co}}$ and $\sqrt{D}$ consistently with B1 for every $D$ (up to changing both, which is the field isomorphism), so their values are those of B1 through a field isomorphism. In the models $x^2 - 3$, $x^2 - 23$ and $x^2 - x - 19$ ($D_{co} = 12, 92, 77$) the relative sign differs from B1 for some cycle discriminants $D$, and for those the B1 value at an embedding is the inverse of the stored value at its conjugate embedding.</p>`,
    see: ["rising_fibre", "rising_check", "padic_field", "lift_free"], source: "rising_discriminants.md §5 (corrected 2026-12-09); PhD_tests/darmonpoints_upstream_sync/field_model/REPORT.md §5, §7", reviewed: false,
  },
  rising_side: {
    cat: "inv_rising", title: "Hecke operator on the cycle or on the cocycle",
    short: String.raw`$T_\ell$ can act on the cycle, $J(\varphi, T_\ell\Delta)$, or on the cocycle, $J(T_\ell\varphi, \Delta)$ (one more lift of the cocycle per prime). By Hecke equivariance the two agree up to the stored factor and a root of unity, so both decompose with the same constituents; for each cocycle-side value the page also reports the ratio of the two.`,
    see: ["rising_model", "rising_check"], source: "", reviewed: false,
  },
  rising_check: {
    cat: "inv_rising", title: "The check of a Hecke-acted value",
    short: String.raw`A value is <b>verified</b> when $J(T_\ell\Delta)$ divided by the predicted product of its constituents (with the stored factors normalized) is a root of unity to the full precision $5^{700}$, and the <b>control</b>, the same product with the conductor-$\ell$ exponents reversed, is not. When the control is a root of unity too (e.g. all $J^+$ of the pair are torsion) the point is <b>vacuous</b>; it <b>fails</b> when the quotient is not a root of unity.`,
    body: String.raw`<p>The prediction uses no $J$ value: the fibre and the conductor-1 neighbours come from the embeddings alone (${kl("rising_fibre", "fibre")}, ${kl("rising_narrow", "narrow class")}). This is ${kl("evidence", "numerical evidence")}.</p>`,
    see: ["rising_model", "rising_selfcheck"], source: "rising_dataset/scripts/verify_points.py", reviewed: false,
  },
  rising_selfcheck: {
    cat: "inv_rising", title: "Check it yourself",
    short: String.raw`Each point page gives the check three ways: a SageMath script that rebuilds every value in $\mathbb{Q}_5(g)$ and divides; the same computation in the page, with integers modulo $5^N$ (multiplication in $(\mathbb{Z}/5^N)[g]$, the valuation and the order of the quotient as a root of unity); and that integer-only check as plain Python, which also runs in the browser through Sagebrush (which has no unramified extensions of $\mathbb{Q}_p$).`,
    see: ["rising_check", "sage"], source: "", reviewed: false,
  },
  rising_source: {
    cat: "inv_rising", title: "Sources of the Hecke-acted values",
    short: String.raw`<b>tierA</b>: a recomputation at precision 700 of the pairs among the discriminants 8, 53, 77, 93, for every cocycle and cycle embedding, both acting sides, $\ell \in \{7, 11, 13, 17, 23\}$, with the conductor-$\ell$ values. <b>prod</b>: the dataset of this investigation, at precision 700 for cocycle embedding 0: 14 pairs with cycle discriminants up to 348 (narrow class groups up to $C_2\times C_2$), every cycle embedding, all $7 \le \ell < 100$, on the cycle side, and for $D_{co} = 12, 53$ (and $93$ at $\ell \le 23$) on the cocycle side too. For 53_77 and 93_8 it adds $\ell = 19$ and $\ell \ge 29$ to Tier A.`,
    see: ["rising_model"], source: "", reviewed: false,
  },
};
