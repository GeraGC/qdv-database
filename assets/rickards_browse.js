// Browse page of investigation (h): one row per comparison (level, pair, q, parity, b), filters kept in the URL.
// Without parameters it opens on the core comparisons under the hypotheses with non-zero data.
import { copyText, esc, renderFooter, perfMark } from "./common.js";
import { initKnowls } from "./knowl-ui.js";
import { browseTable, col, num, readURLState, rowsOf, selectColumn, writeURLState } from "./inv_common.js";
import { getIndex, verdictBadge, tierBadge, PAGES } from "./rickards.js";

const T0 = performance.now();

const FILTERS = [
  { key: "triplet", label: "Triplet", knowl: "triplet" },
  { key: "pair", label: "Pair", knowl: "discriminants" },
  { key: "Dco", label: "D<sub>co</sub>", numeric: true, knowl: "discriminants" },
  { key: "Dcy", label: "D<sub>cy</sub>", numeric: true, knowl: "discriminants" },
  { key: "q", label: "q", numeric: true, knowl: "rickards_conjecture" },
  { key: "tier", label: "Tier", values: ["core-hyp", "core-outside", "exploratory", "diagnostics"], knowl: "rickards_tier" },
  { key: "case", label: "Case", values: ["core", "q|D", "q|D-eichler", "q=p"], knowl: "rickards_tier" },
  { key: "parity", label: "Parity", values: ["p", "m", "e", "o"], knowl: "rickards_parity" },
  { key: "b", label: "b", values: [1, 0], knowl: "rickards_int" },
  { key: "verdict", label: "Verdict", values: ["exact", "mismatch", "mixed", "weak", "zero=zero", "no embeddings"], knowl: "rickards_verdict" },
  { key: "nonzero", label: "Observed ≠ 0", values: ["yes", "no"], knowl: "rickards_verdict" },
  { key: "shape", label: "Shape", knowl: "rickards_verdict" },
  { key: "norm", label: "Norm.", knowl: "rickards_norm" },
];

const DEFAULT = { tier: "core-hyp", nonzero: "yes" };

const pct = (x) => (x === null || x === undefined ? '<span class="muted">–</span>' : String(x));

function columns() {
  return [
    selectColumn(),
    col("Label", "label", "label", { frozen: true, width: 210,
      formatter: (c) => `<a class="lbl" href="${PAGES}point.html?label=${encodeURIComponent(c.getValue())}">${esc(c.getValue())}</a>` }),
    col("Tier", "tier", "rickards_tier", { width: 112, formatter: (c) => tierBadge(c.getValue()) }),
    col("Dco", "Dco", "discriminants", { html: "D<sub>co</sub>", width: 70, ...num }),
    col("Dcy", "Dcy", "discriminants", { html: "D<sub>cy</sub>", width: 70, ...num }),
    col("q", "q", "rickards_conjecture", { width: 60, ...num }),
    col("Parity", "parity", "rickards_parity", { width: 70 }),
    col("b", "b", "rickards_int", { width: 46, ...num }),
    col("Verdict", "verdict", "rickards_verdict", { width: 112, formatter: (c) => verdictBadge(c.getValue()) }),
    col("Primes", "primes_txt", "rickards_levelB", { html: "primes exact / obs ≠ 0 / all", width: 150, hozAlign: "center" }),
    col("e,f", "ef", "rickards_norm", { width: 92 }),
    col("Entries", "entries", "rickards_maps", { width: 72, ...num }),
    col("Mismatches", "mismatches", "rickards_maps", { width: 96, ...num }),
    col("Exact maps", "maps_txt", "rickards_maps", { width: 104, hozAlign: "right" }),
    col("Null rate", "null_rate", "rickards_nullrate", { width: 84, ...num, formatter: (c) => pct(c.getValue()) }),
    col("Observed", "obs_values", "rickards_verdict", { width: 120 }),
    col("Int^q", "pred_values", "rickards_int", { html: "Int<sup>q</sup>", width: 110 }),
    col("Shape", "shape", "rickards_verdict", { width: 110 }),
    col("Split clause", "split_clause", "rickards_conjecture", { width: 96, hozAlign: "center",
      formatter: (c) => (c.getValue() ? "violated" : c.getValue() === false ? "✓" : "–") }),
    col("Coverage", "coverage", "rickards_levelB", { width: 86, hozAlign: "right" }),
    col("Sources", "level_b", "rickards_levelB", { width: 170 }),
  ];
}

const copyRow = (row) => copyText(() => row.label, row.label);
const copyMany = (rows) => copyText(() => rows.map((r) => r.label).join("\n") + "\n", `${rows.length} labels`);

async function main() {
  initKnowls();
  renderFooter();
  if (!location.search) history.replaceState(null, "", `${location.pathname}?${new URLSearchParams(DEFAULT)}`);
  const state = readURLState(FILTERS);
  const idx = await getIndex();
  perfMark("fetch_index_ms", T0);
  const rows = rowsOf(idx).map((o) => ({
    ...o, pair: `${o.Dco}_${o.Dcy}`, nonzero: o.primes_nonzero > 0 ? "yes" : "no",
    primes_txt: o.parity ? `${o.primes_exact} / ${o.primes_nonzero} / ${o.n_primes}` : "",
    maps_txt: o.n_maps ? `${o.n_exact} / ${o.n_maps}` : "",
  }));
  browseTable({
    rows, columns: columns(), filters: FILTERS, state, noun: "comparisons", badge: verdictBadge, statusKey: "verdict",
    placeholder: "No comparisons match the filters", searchPlaceholder: "e.g. 77.92-q47", csvName: "rickards_comparisons.csv",
    copyRow, copyMany, copyNoun: "labels", onReady: () => perfMark("ready_ms", T0),
  });
  document.getElementById("show-core").addEventListener("click", () => {
    history.replaceState(null, "", `${location.pathname}?${new URLSearchParams(DEFAULT)}`);
    location.reload();
  });
  writeURLState(state);
}

main().catch((e) => {
  document.getElementById("status").innerHTML = `<span class="error">Could not load the data: ${esc(e.message)}</span>`;
  console.error(e);
});
