// Index of the investigations: one card per entry of data/investigations/catalog.json.
import { getJSON, esc, renderFooter } from "./common.js";
import { initKnowls } from "./knowl-ui.js";

async function main() {
  initKnowls();
  renderFooter();
  const cat = await getJSON("investigations/catalog.json");
  document.getElementById("cards").innerHTML = cat.investigations.map((x) => {
    const available = x.status === "available";
    const stats = x.stats ? `${x.stats.points.toLocaleString("en")} Hecke-acted values · ${x.stats.pairs} pairs (D<sub>co</sub>, D<sub>cy</sub>) · ${
      x.stats.verified.toLocaleString("en")} verified · triplet ${esc((x.triplet || "").replaceAll("_", "."))}` : "In preparation";
    return `<section class="card${available ? "" : " soon"}">
      <h2>${esc(x.title)}</h2>
      ${x.summary ? `<p>${esc(x.summary)}</p>` : ""}
      <p class="stats">${stats}</p>
      ${available ? `<a class="btn primary" href="${esc(x.page)}">Open</a>` : ""}
    </section>`;
  }).join("");
}

main().catch((e) => {
  document.getElementById("cards").innerHTML = `<p class="error">Could not load the investigations: ${esc(e.message)}</p>`;
  console.error(e);
});
