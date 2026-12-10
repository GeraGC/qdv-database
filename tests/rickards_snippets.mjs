// Generate, from the exported data, the three checks of every comparison of investigation (h) with the page's own code
// (site/assets/rickards.js): the in-page check (run here, all rows), the PARI/GP valuation script of every comparison,
// and the gp + Q-Quadratic script of every distinct Int^q matrix (with the observed values of its first parity).
// Usage: node tests/rickards_snippets.mjs <data dir> <out dir>
// Writes <out>/val/<label>.gp, <out>/int/<label>.gp, <out>/js_check.json and <out>/manifest.json; the gp scripts are run
// by tests/check_rickards_snippets.py.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { jsCheck, gpIntSnippet, gpValuationSnippet } from "../site/assets/rickards.js";

const [data, out] = process.argv.slice(2);
const dir = join(data, "investigations/h_rickards/pairs");
mkdirSync(join(out, "val"), { recursive: true });
mkdirSync(join(out, "int"), { recursive: true });
const js = [], manifest = { val: [], int: [] };
for (const f of readdirSync(dir).sort()) {
  const pair = JSON.parse(readFileSync(join(dir, f), "utf8"));
  const main = JSON.parse(readFileSync(join(data, "jvalues", pair.triplet, "pairs", `${pair.Dco}_${pair.Dcy}.json`), "utf8"));
  for (const [key, comp] of Object.entries(pair.comparisons)) {
    const done = new Set();
    for (const [parity, byb] of Object.entries(comp.results || {})) {
      for (const [b, res] of Object.entries(byb)) {
        const rows = res.rows.map((r) => ({ prime: r.prime, norm: r.norm, check: jsCheck(comp.M[b], r) }));
        js.push({ label: res.label, tier: comp.tier, verdict: res.verdict, n: rows.length,
          consistent: rows.every((x) => x.check && x.check.consistent) });
        writeFileSync(join(out, "val", `${res.label}.gp`), gpValuationSnippet(pair, main, comp, res, res.label));
        manifest.val.push({ label: res.label, tier: comp.tier, rows: res.rows.length });
        if (!done.has(b)) {
          done.add(b);
          writeFileSync(join(out, "int", `${res.label}.gp`), gpIntSnippet(pair, comp, res, b, res.label));
          manifest.int.push({ label: res.label, tier: comp.tier, size: [comp.M[b].length, comp.M[b][0].length],
            rows_with_maps: res.rows.filter((r) => r.images1).length });
        }
      }
    }
  }
}
writeFileSync(join(out, "js_check.json"), JSON.stringify(js));
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest));
const bad = js.filter((r) => !r.consistent);
console.log(`${js.length} comparisons; in-page check consistent with the stored verdicts: ${js.length - bad.length}/${js.length}; ` +
  `${manifest.val.length} valuation scripts, ${manifest.int.length} Int^q scripts`);
if (bad.length) console.log("inconsistent:", JSON.stringify(bad.slice(0, 10)));
