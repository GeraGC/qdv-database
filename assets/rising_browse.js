// Browse page of the Hecke-rising investigation: filters kept in the URL, virtual table, copy of the Sage check.
import { copyText, esc, renderFooter, perfMark } from "./common.js";
import { initKnowls, ki } from "./knowl-ui.js";
import { browseTable, col, num, readURLState, rowsOf, selectColumn } from "./inv_common.js";
import { getIndex, getPair, parsePoint, sageSnippet, statusBadge, RISING } from "./rising.js";

const T0 = performance.now();

const FILTERS = [
  { key: "pair", label: "Pair", knowl: "discriminants" },
  { key: "Dco", label: "D<sub>co</sub>", numeric: true, knowl: "discriminants" },
  { key: "Dcy", label: "D<sub>cy</sub>", numeric: true, knowl: "discriminants" },
  { key: "side", label: "Acting on", values: ["cycle", "cocycle"], knowl: "rising_side" },
  { key: "ell", label: "ℓ", numeric: true, knowl: "rising_model" },
  { key: "ell_in_K", label: "ℓ in ℚ(√D<sub>cy</sub>)", values: ["split", "inert", "ramified"], knowl: "rising_model" },
  { key: "hplus", label: "h<sup>+</sup>(D<sub>cy</sub>)", numeric: true, knowl: "rising_narrow" },
  { key: "fibre", label: "Fibre size", numeric: true, knowl: "rising_fibre" },
  { key: "q", label: "q", values: [1, -1], knowl: "rising_orientation" },
  { key: "zeta", label: "ζ order", numeric: true, knowl: "rising_check" },
  { key: "status", label: "Check", values: ["verified", "vacuous", "fails"], knowl: "rising_check" },
  { key: "source", label: "Source", knowl: "rising_source" },
];

function columns() {
  return [
    selectColumn(),
    col("Label", "label", "label", { frozen: true, width: 230,
      formatter: (c) => `<a class="lbl" href="${RISING}point.html?label=${encodeURIComponent(c.getValue())}">${esc(c.getValue())}</a>` }),
    col("Acting on", "side", "rising_side", { width: 98 }),
    col("Dco", "Dco", "discriminants", { html: "D<sub>co</sub>", width: 72, ...num }),
    col("Dcy", "Dcy", "discriminants", { html: "D<sub>cy</sub>", width: 72, ...num }),
    col("i", "i", "embeddings", { width: 50, ...num }),
    col("j", "j", "embeddings", { width: 50, ...num }),
    col("ℓ", "ell", "rising_model", { width: 56, ...num }),
    col("ℓ in K", "ell_in_K", "rising_model", { width: 96 }),
    col("u_ℓ", "u_ell", "rising_fibre", { html: "u<sub>ℓ</sub>", width: 64, ...num }),
    col("Fibre", "fibre", "rising_fibre", { width: 70, ...num }),
    col("#emb Dℓ²", "n_rising", "rising_fibre", { html: "#emb Dℓ²", width: 96, ...num }),
    col("h+", "hplus", "rising_narrow", { html: "h<sup>+</sup>", width: 58, ...num }),
    col("q", "q", "rising_orientation", { width: 52, ...num }),
    col("Conductor ℓ", "cond_l", "rising_fibre", { width: 200, formatter: (c) => `<span class="cl">${esc(c.getValue())}</span>` }),
    col("Conductor 1", "cond_1", "rising_narrow", { width: 110, formatter: (c) => `<span class="c1">${esc(c.getValue())}</span>` }),
    col("ζ", "zeta", "rising_check", { html: "ζ order", width: 80, ...num }),
    col("Check", "status", "rising_check", { width: 96, formatter: (c) => statusBadge(c.getValue()) }),
    col("Equiv.", "equiv", "rising_side", { width: 76, hozAlign: "center",
      formatter: (c) => (c.getValue() === null || c.getValue() === undefined ? '<span class="muted">–</span>' : "✓") }),
    { title: `Sage${ki("sage")}`, headerSort: false, hozAlign: "center", width: 76, download: false,
      formatter: () => '<button class="copy" title="Copy the Sage check of this value">copy</button>',
      cellClick: (e, cell) => { if (e.target.closest("button")) copyRow(cell.getRow().getData()); } },
  ];
}

async function snippet(label) {
  const L = parsePoint(label);
  const pair = await getPair(L.Dco, L.D);
  const pt = pair.points.find((x) => x.side === L.side && x.i === L.i && x.e === L.e && x.l === L.l);
  return sageSnippet(pair, pt, label);
}

function copyRow(row) {
  copyText(() => snippet(row.label), `Sage check of ${row.label}`);
}

async function copyMany(rows) {
  if (rows.length > 100 && !confirm(`Copy ${rows.length} scripts?`)) return;
  copyText(async () => (await Promise.all(rows.map((r) => snippet(r.label)))).join("\n"), `${rows.length} Sage checks`);
}

async function main() {
  initKnowls();
  renderFooter();
  const state = readURLState(FILTERS);
  const idx = await getIndex();
  perfMark("fetch_index_ms", T0);
  const rows = rowsOf(idx).map((o) => ({ ...o, pair: `${o.Dco}_${o.Dcy}` }));
  browseTable({
    rows, columns: columns(), filters: FILTERS, state, noun: "Hecke-acted values", badge: statusBadge, statusKey: "status",
    placeholder: "No values match the filters", searchPlaceholder: "e.g. 53.77-0.", csvName: "hecke_rising.csv",
    copyRow, copyMany, onReady: () => perfMark("ready_ms", T0),
  });
}

main().catch((e) => {
  document.getElementById("status").innerHTML = `<span class="error">Could not load the data: ${esc(e.message)}</span>`;
  console.error(e);
});
