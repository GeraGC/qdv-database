// Shared code of the investigation pages (investigations/<id>/*.html): the triplets, the URL state, filters and table of
// the browse pages, the tabs and row highlight of the point pages, badges and the Sagebrush link.
// Each investigation keeps its own module (rising.js, ...) for its labels, data files and checks.
import { esc, copyText, DATA, getRelease, doiLink, fmtBytes } from "./common.js";
import { kn, ki } from "./knowl-ui.js";

// ---------------------------------------------------------------- triplets

/** Triplets p.D.N of the database: p, the discriminant D of the quaternion algebra B = (a, b | ℚ) (ab, the abtuple of
 *  data/precomputed/tree.json) and the level N. */
export const TRIPLETS = {
  "3_10_1": { p: 3, D: 10, N: 1, ab: [10, 13] },
  "3_10_7": { p: 3, D: 10, N: 7, ab: [10, 13] },
  "3_14_5": { p: 3, D: 14, N: 5, ab: [14, 5] },
  "5_6_1": { p: 5, D: 6, N: 1, ab: [6, 5] },
  "5_6_7": { p: 5, D: 6, N: 7, ab: [6, 5] },
  "5_14_3": { p: 5, D: 14, N: 3, ab: [14, 5] },
  "7_6_5": { p: 7, D: 6, N: 5, ab: [6, 5] },
};

/** "5_6_1" -> {id, dot "5.6.1", p, D, N, ab, algebra "(6, 5 | ℚ)", pD 30}; an error for an unknown triplet. */
export function triplet(id) {
  const t = TRIPLETS[id];
  if (!t) throw new Error(`unknown triplet ${id}`);
  return { ...t, id, dot: id.replaceAll("_", "."), algebra: `(${t.ab[0]}, ${t.ab[1]} | ℚ)`, pD: t.p * t.D };
}

/** "[0, -3/2, 12/5, 1/10]" (coordinates in the basis 1, i, j, k of B) -> TeX. */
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

// ---------------------------------------------------------------- browse pages: URL state, filters, table

/** Index file (column-wise) -> one object per row. */
export const rowsOf = (idx) => idx.rows.map((r) => Object.fromEntries(idx.columns.map((c, n) => [c, r[n]])));

/** The filter state read from the URL: {filters: {key: value}, search} (the search box is the parameter q). */
export function readURLState(filters) {
  const q = new URLSearchParams(location.search);
  const state = { filters: {}, search: q.get("q") || "" };
  for (const f of filters) if (q.has(f.key)) state.filters[f.key] = q.get(f.key);
  return state;
}

export function writeURLState(state) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(state.filters)) if (v !== "") q.set(k, v);
  if (state.search) q.set("q", state.search);
  history.replaceState(null, "", `${location.pathname}${q.toString() ? "?" + q : ""}`);
}

/** The values offered by a filter: its fixed list (those present in the rows), else the distinct values, sorted. */
function optionValues(f, rows) {
  if (f.values) return f.values.filter((v) => rows.some((r) => r[f.key] === v));
  const vals = [...new Set(rows.map((r) => r[f.key]))].filter((v) => v !== null && v !== undefined);
  return f.numeric ? vals.sort((a, b) => a - b) : vals.sort((a, b) => String(a).localeCompare(String(b), "en", { numeric: true }));
}

/** The filter bar: one select per filter ({key, label (HTML), knowl, values?, numeric?}) and the label search.
 *  Calls onChange() after every change (the search is debounced). */
export function buildFilters(box, filters, rows, state, onChange, placeholder = "") {
  box.innerHTML = "";
  for (const f of filters) {
    const current = state.filters[f.key] ?? "";
    box.insertAdjacentHTML("beforeend", `<div class="filter"><span>${kn(f.knowl, f.label)}</span><select data-key="${f.key}" aria-label="${esc(f.key)}">
      <option value="">any</option>
      ${optionValues(f, rows).map((v) => `<option value="${esc(v)}"${String(v) === current ? " selected" : ""}>${esc(v)}</option>`).join("")}
    </select></div>`);
  }
  box.insertAdjacentHTML("beforeend", `<div class="filter"><span>${kn("label", "Label contains")}</span>
    <input type="search" id="search" placeholder="${esc(placeholder)}" value="${esc(state.search)}" aria-label="label contains"></div>`);
  box.querySelectorAll("select").forEach((s) => s.addEventListener("change", () => {
    state.filters[s.dataset.key] = s.value;
    if (s.value === "") delete state.filters[s.dataset.key];
    onChange();
  }));
  let timer = null;
  box.querySelector("#search").addEventListener("input", (e) => {
    state.search = e.target.value.trim();
    clearTimeout(timer);
    timer = setTimeout(onChange, 120);
  });
}

/** The row predicate of a filter state (values compared as strings; the search is a substring of the label). */
export const matcher = (state) => (r) => {
  for (const [k, v] of Object.entries(state.filters)) if (String(r[k]) !== v) return false;
  return !state.search || r.label.includes(state.search);
};

/** A Tabulator column with a knowl icon in its header (name: the CSV header and the default title). */
export function col(name, field, knowl, opts = {}) {
  const { html, ...rest } = opts;
  return { title: `${html || esc(name)}${knowl ? ki(knowl) : ""}`, titleDownload: name, field, ...rest };
}

export const num = { hozAlign: "right", sorter: "number" };

/** The row-selection column (first column of a browse table). */
export const selectColumn = () => ({ formatter: "rowSelection", titleFormatter: "rowSelection", hozAlign: "center",
  headerSort: false, width: 34, download: false });

/** The browse table and its toolbar (ids filters, status, reset, copy-selected, csv in the page):
 *  opts = {rows, columns, filters, state, noun ("Hecke-acted values"), badge (status -> HTML), statusKey,
 *          placeholder, searchPlaceholder, csvName, copyRow(row), copyMany(rows), copyNoun ("Sage")}.
 *  Returns the Tabulator. The filters and the search are kept in the URL. */
export function browseTable(opts) {
  const { rows, columns, filters, state } = opts;
  const match = () => matcher(state);
  let table = null;
  const status = () => {
    const shown = rows.filter(match());
    const counts = {};
    if (opts.statusKey) for (const r of shown) counts[r[opts.statusKey]] = (counts[r[opts.statusKey]] || 0) + 1;
    document.getElementById("status").textContent =
      `Showing ${shown.length.toLocaleString("en")} of ${rows.length.toLocaleString("en")} ${opts.noun}`;
    const bd = document.getElementById("breakdown");
    if (bd) bd.innerHTML = Object.entries(counts).map(([k, n]) => `${opts.badge ? opts.badge(k) : esc(k)} ${n}`).join(" ");
    const perf = document.getElementById("perf");
    if (perf) perf.dataset.rows = String(shown.length);
  };
  const apply = () => { table.setFilter(match()); writeURLState(state); };
  const rebuild = () => buildFilters(document.getElementById("filters"), filters, rows, state, apply, opts.searchPlaceholder);
  rebuild();
  table = new Tabulator("#table", {
    data: rows, index: "label", height: "min(72vh, 900px)", layout: "fitData", renderVertical: "virtual",
    selectableRows: true, selectableRowsRangeMode: "click", columns,
    placeholder: opts.placeholder || "No rows match the filters",
  });
  table.on("tableBuilt", () => { table.setFilter(match()); status(); opts.onReady?.(); });
  table.on("dataFiltered", () => setTimeout(status, 0));
  const noun = opts.copyNoun || "Sage";
  table.on("rowSelectionChanged", (data) => {
    const b = document.getElementById("copy-selected");
    if (!b) return;
    b.disabled = data.length === 0;
    b.textContent = data.length ? `Copy ${data.length} selected as ${noun}` : `Copy selected as ${noun}`;
  });
  if (opts.copyRow) table.on("rowDblClick", (e, row) => { if (e.ctrlKey || e.metaKey) opts.copyRow(row.getData()); });
  table.on("cellDblClick", (e, cell) => {
    if (e.ctrlKey || e.metaKey) return;
    const v = cell.getValue();
    if (v !== null && v !== undefined && cell.getColumn().getField()) copyText(() => String(v), `“${v}”`);
  });
  document.getElementById("reset").addEventListener("click", () => { state.filters = {}; state.search = ""; rebuild(); apply(); });
  if (opts.copyMany) document.getElementById("copy-selected")?.addEventListener("click", () => opts.copyMany(table.getSelectedData()));
  document.getElementById("csv")?.addEventListener("click", () => table.download("csv", opts.csvName, { delimiter: "," }, "active"));
  return table;
}

// ---------------------------------------------------------------- point pages

/** Tabs: in each .tabs group, the buttons .tab[data-tab] show the .tabpane[data-pane] of the same name and hide the other
 *  panes of that group (several groups may share a page; pane names must differ between groups). */
export function wireTabs(root) {
  root.querySelectorAll(".tabs").forEach((group) => {
    const buttons = [...group.querySelectorAll(".tab")];
    const names = new Set(buttons.map((b) => b.dataset.tab));
    const panes = [...root.querySelectorAll(".tabpane")].filter((p) => names.has(p.dataset.pane));
    buttons.forEach((b) => b.addEventListener("click", () => {
      buttons.forEach((x) => x.classList.toggle("active", x === b));
      panes.forEach((p) => { p.hidden = p.dataset.pane !== b.dataset.tab; });
    }));
  });
}

/** Hovering an element of the selector highlights it (class hl). */
export function wireHighlight(root, selector = "tr[data-k]") {
  root.querySelectorAll(selector).forEach((el) => {
    el.addEventListener("mouseenter", () => el.classList.add("hl"));
    el.addEventListener("mouseleave", () => el.classList.remove("hl"));
  });
}

/** A badge renderer from {value: css class} (ok, info, bad, ...; unknown values get no class). */
export const badgeFor = (classes) => (s) => `<span class="badge ${classes[s] || ""}">${esc(s)}</span>`;

/** "Open in Sagebrush": the code as a one-cell notebook link (raw deflate + base64url; nothing runs on open). */
export async function sagebrushLink(code) {
  const data = new TextEncoder().encode(JSON.stringify([code]));
  const cs = new CompressionStream("deflate-raw");
  const buf = await new Response(new Blob([data]).stream().pipeThrough(cs)).arrayBuffer();
  let bin = "";
  new Uint8Array(buf).forEach((b) => { bin += String.fromCharCode(b); });
  const z = btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `https://sagebrush.space/#z=${z}`;
}

// ---------------------------------------------------------------- front pages: downloads, provenance, citation

/** Index file (column-wise) -> CSV text (fields with commas, quotes or newlines are quoted). */
export function indexCSV(idx) {
  const cell = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [idx.columns.join(","), ...idx.rows.map((r) => r.map(cell).join(","))].join("\n") + "\n";
}

/** The closing sections of an investigation front page: downloads, provenance, how to cite. ``base`` is the data folder
 *  of the investigation (e.g. "investigations/h_rickards/"); ``csvName`` the name of the CSV of the index.
 *  Call wireFrontMatter(idx, csvName) after inserting the HTML. */
export async function frontMatter(meta, base, title) {
  const prov = meta.provenance || {};
  const code = prov.code || {};
  const commit = (k) => (code[k] && code[k].commit ? `${esc(k)} ${esc(code[k].commit.slice(0, 8))}${code[k].dirty ? " (dirty)" : ""}` : null);
  const pairs = (meta.pairs || []).map((x) => `<li><a class="mono small" href="${DATA}${base}${esc(x.file.replace(/^investigations\/[^/]+\//, ""))}">${
    esc(x.file.split("/").pop())}</a> <span class="muted small">${fmtBytes(x.bytes)}</span></li>`).join("");
  const rel = await getRelease();
  const authors = (rel.authors || []).join(", ");
  const url = location.href.split(/[?#]/)[0];
  const cite = rel.doi || rel.concept_doi
    ? `${authors ? esc(authors) + ". " : ""}${esc(rel.title || "Quaternionic Darmon–Vonk data")}, release ${esc(rel.version)}. Zenodo, ${
      doiLink(rel.doi)}${rel.concept_doi ? ` (all versions: ${doiLink(rel.concept_doi)})` : ""}. Investigation “${esc(title)}”, ${esc(url)}.`
    : `Quaternionic Darmon–Vonk data (preview, not yet released). Investigation “${esc(title)}”, ${esc(url)}, accessed ${
      new Date().toISOString().slice(0, 10)}. A citable release with a DOI will replace this line.`;
  return `
  <h2>Downloads</h2>
  <ul>
    <li><a href="${DATA}${base}index.json">index.json</a>: the table of the browse page (column-wise JSON) ·
      <a href="#" id="dl-csv">the same as CSV</a></li>
    <li><a href="${DATA}${base}meta.json">meta.json</a>: statistics, toy examples and provenance</li>
    <li><details><summary>${(meta.pairs || []).length} data files, one per pair (all the data of the pages)</summary><ul>${pairs}</ul></details></li>
  </ul>
  <p class="small muted">Format: SCHEMA.md, “Investigations”. Data under CC BY 4.0, code under MIT (see the repository).</p>
  <h2>Provenance${ki("provenance")}</h2>
  <div class="kv">
    <div>exported</div><div>${esc(prov.exported || "?")}</div>
    <div>code</div><div class="small">${["dvk-database", "investigations", "level-computations-dev"].map(commit).filter(Boolean).join(" · ") || "?"}</div>
    ${prov.results_sha256 ? `<div>input</div><div class="small mono">${esc(prov.results || "")} · sha256 ${esc(prov.results_sha256.slice(0, 16))}…</div>` : ""}
    ${prov.run ? `<div>run</div><div class="small">${esc(prov.run.timestamp || "")} · level-computations ${esc((prov.run.level_computations_commit || "").slice(0, 8))} ·
      Q-Quadratic ${esc((prov.run.qquadratic_commit || "").slice(0, 8))} · gp ${esc(prov.run.gp_version || "")}, seed ${esc(prov.run.gp_seed ?? "")}</div>` : ""}
  </div>
  <details><summary>The full provenance record</summary><div class="bigval">${esc(JSON.stringify(prov, null, 1))}</div></details>
  <h2>How to cite</h2>
  <p class="small">${cite}</p>`;
}

/** Wires the CSV link of frontMatter. */
export function wireFrontMatter(idx, csvName) {
  document.getElementById("dl-csv")?.addEventListener("click", (e) => {
    e.preventDefault();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([indexCSV(idx)], { type: "text/csv" }));
    a.download = csvName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}
