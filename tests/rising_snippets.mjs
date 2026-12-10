// Generate, from the exported data, the three checks of every Hecke-acted value with the page's own code
// (site/assets/rising.js): the Sage script, the integer-only Python script, and the in-page BigInt check.
// Usage: node tests/rising_snippets.mjs <data dir> <out dir>
// Writes <out>/sage/<label>.sage, <out>/python/<label>.py and <out>/js_check.json; the Sage and Python scripts are run by
// tests/check_rising_snippets.py. Node only (no browser): rising.js needs fetch only for loading, not used here.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { sageSnippet, pythonSnippet, jsCheck } from "../site/assets/rising.js";

const [data, out] = process.argv.slice(2);
const dir = join(data, "investigations/z_rising/pairs");
mkdirSync(join(out, "sage"), { recursive: true });
mkdirSync(join(out, "python"), { recursive: true });
const js = [];
for (const f of readdirSync(dir).sort()) {
  const pair = JSON.parse(readFileSync(join(dir, f), "utf8"));
  for (const pt of pair.points) {
    const label = `5.6.1-${pair.Dco}.${pair.D}-${pt.i}.${pt.e}-Jp-T${pt.l}${pt.side === "cocycle" ? "c" : ""}`;
    writeFileSync(join(out, "sage", `${label}.sage`), sageSnippet(pair, pt, label));
    writeFileSync(join(out, "python", `${label}.py`), pythonSnippet(pair, pt, label));
    const t = performance.now();
    const r = jsCheck(pair, pt);
    js.push({ label, stored: pt.zeta_order, ...r, ms: Math.round(performance.now() - t) });
  }
}
writeFileSync(join(out, "js_check.json"), JSON.stringify(js));
const bad = js.filter((r) => r.order !== r.stored || r.valuation !== 0);
console.log(`${js.length} points; in-page check equals the stored zeta: ${js.length - bad.length}/${js.length}; max ${Math.max(...js.map((r) => r.ms))} ms`);
if (bad.length) console.log("mismatches:", JSON.stringify(bad.slice(0, 10)));
