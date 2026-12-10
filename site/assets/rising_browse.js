// Browse page of the Hecke-rising investigation: filters kept in the URL, virtual table, copy of the Sage check.
import { copyText, esc, renderFooter, perfMark } from "./common.js";
import { initKnowls, kn, ki } from "./knowl-ui.js";
import { getIndex, getPair, parsePoint, sageSnippet, statusBadge, RISING, ROOT } from "./rising.js";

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

const state = { filters: {}, search: "" };
let table = null;
let allRows = [];

function readURL() {
  const q = new URLSearchParams(location.search);
  for (const f of FILTERS) if (q.has(f.key)) state.filters[f.key] = q.get(f.key);
  state.search = q.get("q") || "";
}

function writeURL() {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(state.filters)) if (v !== "") q.set(k, v);
  if (state.search) q.set("q", state.search);
  history.replaceState(null, "", `${location.pathname}${q.toString() ? "?" + q : ""}`);
}

function optionValues(f) {
  if (f.values) return f.values.filter((v) => allRows.some((r) => r[f.key] === v));
  const vals = [...new Set(allRows.map((r) => r[f.key]))].filter((v) => v !== null && v !== undefined);
  return f.numeric ? vals.sort((a, b) => a - b) : vals.sort((a, b) => String(a).localeCompare(String(b), "en", { numeric: true }));
}

function buildFilters() {
  const box = document.getElementById("filters");
  box.innerHTML = "";
  for (const f of FILTERS) {
    const opts = optionValues(f);
    const current = state.filters[f.key] ?? "";
    box.insertAdjacentHTML("beforeend", `<div class="filter"><span>${kn(f.knowl, f.label)}</span><select data-key="${f.key}" aria-label="${esc(f.key)}">
      <option value="">any</option>
      ${opts.map((v) => `<option value="${esc(v)}"${String(v) === current ? " selected" : ""}>${esc(v)}</option>`).join("")}
    </select></div>`);
  }
  box.insertAdjacentHTML("beforeend", `<div class="filter"><span>${kn("label", "Label contains")}</span>
    <input type="search" id="search" placeholder="e.g. 53.77-0." value="${esc(state.search)}" aria-label="label contains"></div>`);
  box.querySelectorAll("select").forEach((s) => s.addEventListener("change", () => {
    state.filters[s.dataset.key] = s.value;
    if (s.value === "") delete state.filters[s.dataset.key];
    applyFilters();
  }));
  let timer = null;
  document.getElementById("search").addEventListener("input", (e) => {
    state.search = e.target.value.trim();
    clearTimeout(timer);
    timer = setTimeout(applyFilters, 120);
  });
}

function rowMatches(r) {
  for (const [k, v] of Object.entries(state.filters)) if (String(r[k]) !== v) return false;
  return !state.search || r.label.includes(state.search);
}

function applyFilters() {
  table.setFilter(rowMatches);
  writeURL();
}

function updateStatus() {
  const shown = allRows.filter(rowMatches);
  const counts = {};
  for (const r of shown) counts[r.status] = (counts[r.status] || 0) + 1;
  document.getElementById("status").textContent =
    `Showing ${shown.length.toLocaleString("en")} of ${allRows.length.toLocaleString("en")} Hecke-acted values`;
  document.getElementById("breakdown").innerHTML = Object.entries(counts).map(([k, n]) => `${statusBadge(k)} ${n}`).join(" ");
  document.getElementById("perf").dataset.rows = String(shown.length);
}

function col(name, field, knowl, opts = {}) {
  const { html, ...rest } = opts;
  return { title: `${html || esc(name)}${knowl ? ki(knowl) : ""}`, titleDownload: name, field, ...rest };
}

const num = { hozAlign: "right", sorter: "number" };

function columns() {
  return [
    { formatter: "rowSelection", titleFormatter: "rowSelection", hozAlign: "center", headerSort: false, width: 34, download: false },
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
  readURL();
  const idx = await getIndex();
  perfMark("fetch_index_ms", T0);
  allRows = idx.rows.map((r) => {
    const o = Object.fromEntries(idx.columns.map((c, n) => [c, r[n]]));
    o.pair = `${o.Dco}_${o.Dcy}`;
    return o;
  });
  buildFilters();
  table = new Tabulator("#table", {
    data: allRows, index: "label", height: "min(72vh, 900px)", layout: "fitData", renderVertical: "virtual",
    selectableRows: true, selectableRowsRangeMode: "click", columns: columns(),
    placeholder: "No values match the filters",
  });
  table.on("tableBuilt", () => { table.setFilter(rowMatches); updateStatus(); perfMark("ready_ms", T0); });
  table.on("dataFiltered", () => setTimeout(updateStatus, 0));
  table.on("rowSelectionChanged", (data) => {
    const b = document.getElementById("copy-selected");
    b.disabled = data.length === 0;
    b.textContent = data.length ? `Copy ${data.length} selected as Sage` : "Copy selected as Sage";
  });
  table.on("rowDblClick", (e, row) => { if (e.ctrlKey || e.metaKey) copyRow(row.getData()); });
  table.on("cellDblClick", (e, cell) => {
    if (e.ctrlKey || e.metaKey) return;
    const v = cell.getValue();
    if (v !== null && v !== undefined && cell.getColumn().getField()) copyText(() => String(v), `“${v}”`);
  });
  document.getElementById("reset").addEventListener("click", () => { state.filters = {}; state.search = ""; buildFilters(); applyFilters(); });
  document.getElementById("copy-selected").addEventListener("click", () => copyMany(table.getSelectedData()));
  document.getElementById("csv").addEventListener("click", () => table.download("csv", "hecke_rising.csv", { delimiter: "," }, "active"));
}

main().catch((e) => {
  document.getElementById("status").innerHTML = `<span class="error">Could not load the data: ${esc(e.message)}</span>`;
  console.error(e);
});
