"""Export of investigation (h), "q-adic valuations and Rickards' intersection numbers", for the site.

Input (read only; exporter/rickards.json):
  - the P700 results of investigations/h_rickards_intersections/run.py (``rickards_intersections_P700.sobj``, pinned
    by its sha256): per (level, pair (Dco, Dcy)) the records (valuations of the J values at the primes of H, with their
    sources), the predicted side (sorted tables and the matrices Int^q of every comparison algebra) and the matches
    (per parity, weight b, prime of H above q and normalisation: the observed matrix V and the best strong map);
  - validate_dv.json of the same investigation (Step 0: Darmon-Vonk Tables 3.30, 3.32, 3.34);
  - the main database export (build/data/jvalues/<level>/pairs/<Dco>_<Dcy>.json): H, the factor f, the (S, c) labels
    and the in-field elements x of the J values.
Recomputed here (Sage, gp 2.17.2 with Q-Quadratic, so run it with the sage environment active):
  - the predicted side, with the calls and the gp seed of run.analyse_pair: it gives the explicit images of the strong
    maps (the results file keeps only their parameters) and the embeddings of the comparison tables; the tables and
    matrices must equal the stored ones;
  - the primes of H above every q, as two-element generators (q, alpha) in the order of the run (``field_nf`` with the
    primes of the pair, ``idealprimedec``), so that a reader can rebuild them without relying on that order;
  - the valuations ord_P(x) / (power f) of every in-field element of the main database, which must equal the stored
    valuations.
Output (SCHEMA.md, "Investigations"):
  data/investigations/catalog.json                    (entry h_rickards, exporter/inv_catalog.py)
  data/investigations/h_rickards/meta.json            stats, toy examples, Step 0, provenance
  data/investigations/h_rickards/index.json           column-wise, one row per comparison
  data/investigations/h_rickards/pairs/<level>_<Dco>_<Dcy>.json

Self-checks (the export fails if any does not hold): recomputed tables, positions and matrices equal the stored ones;
V = sign M[alpha(a)][beta(b)] on every exact row and the mismatch count of every other row; the in-field valuations;
the headline numbers of the investigation REPORT (rickards.json, "expected").

Usage (on a compute node, sage env): python exporter/export_rickards.py [--out build/data] [--main-data build/data]
    [--ncpus 16]
"""
from __future__ import annotations

import argparse
import datetime
import json
import socket
import sys
import time
from collections import Counter, defaultdict
from math import gcd
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO))
HOME = Path.home() / "DarmonVonk"
INV = HOME / "investigations/h_rickards_intersections"
sys.path.insert(0, str(INV))

import sage.all  # noqa: E402,F401
from sage.all import QQ, load, pari, parallel  # noqa: E402

import run  # noqa: E402  (investigations/h_rickards_intersections/run.py: verdict, our_tables, comparisons, seeds)
from level_computations import intersections as itx  # noqa: E402
from exporter.export_rising import sha256, git_info  # noqa: E402
from exporter.inv_catalog import update_catalog  # noqa: E402

SCHEMA_VERSION = 1
ID = "h_rickards"
CONFIG = REPO / "exporter/rickards.json"
GP_TIMEOUT = 900
PARITIES = ("p", "m", "e", "o")
TIERS = ("core-hyp", "core-outside", "exploratory", "diagnostics")

RESULTS = None  # set by export() before the parallel workers fork


# ---------------------------------------------------------------- small helpers

def rat(x):
    """A rational as an int, or the string "a/b"; None stays None."""
    if x is None:
        return None
    x = QQ(x)
    return int(x) if x.denominator() == 1 else f"{x.numerator()}/{x.denominator()}"


def jsonable(x):
    """Sage numbers, tuples, Counters -> JSON types (rationals as in :func:`rat`)."""
    if x is None or isinstance(x, (bool, str)):
        return x
    if isinstance(x, dict):
        return {str(k): jsonable(v) for k, v in x.items()}
    if isinstance(x, (list, tuple, set, frozenset)):
        return [jsonable(v) for v in x]
    if isinstance(x, float):
        return x
    try:
        return rat(x)
    except (TypeError, ValueError):
        return str(x)


def nonzero(V: dict) -> bool:
    return any(v not in (0, None) for v in V.values())


def pkey(params) -> str:
    return json.dumps(jsonable(params), sort_keys=True)


def tier(entry: dict, Dco: int, Dcy: int) -> str:
    """core-hyp: the hypotheses of Conj. 3.27 (q coprime to D p Dco Dcy, Dco and Dcy coprime; summary.py);
    core-outside: the core algebra D p q otherwise; exploratory: the swap algebra and its Eichler order (q | D);
    diagnostics: q = p."""
    if entry["case"] == "core":
        return "core-hyp" if not entry["divides_discs"] and gcd(Dco, Dcy) == 1 else "core-outside"
    return {"q|D": "exploratory", "q|D-eichler": "exploratory", "q=p": "diagnostics"}[entry["case"]]


def comparison_label(level: str, Dco, Dcy, label: str, parity: str | None, b) -> str:
    """5.6.1-77.92-q47-Jp; -q3e for the Eichler order (q | D); -b0 for the weight b = 0 at q = p; no parity part for
    the comparisons without optimal embeddings."""
    q, _, variant = label.partition(":")
    base = f"{level.replace('_', '.')}-{Dco}.{Dcy}-q{q}{'e' if variant == 'eichler' else ''}"
    if parity is None:
        return base
    return f"{base}-J{parity}{'-b0' if b == 0 else ''}"


# ---------------------------------------------------------------- per pair (parallel): gp recomputation and checks

def pair_work(level: str, Dco: int, Dcy: int, main_data: str) -> dict:
    """The predicted side recomputed as run.analyse_pair does it (same calls, same seed), the explicit strong maps of
    every comparison, the primes of H above every q, and the in-field valuations recomputed from the main database."""
    t0 = time.time()
    p, D, N = (int(x) for x in level.split("_"))
    data = RESULTS[level][(Dco, Dcy)]
    problems = []
    S = itx.IntersectionGP(seed=run.GP_SEED, timeout=GP_TIMEOUT)
    ours = run.our_tables(S, (p, D, N), Dco, Dcy)
    for name in ("Dco", "Dcy"):
        st = data["our_tables"][name]
        if (ours[name]["table"]["labels"], ours[name]["table"]["h"], ours[name]["positions"]) != \
                (st["labels"], st["h"], st["positions"]):
            problems.append(f"our table {name} differs from the stored one")
    comps = {}
    for q, variant, case, ramified in run.comparisons(D, p, data["primes"]):
        label = str(q) if variant == "main" else f"{q}:{variant}"
        stored = data["predicted"][label]
        oriented = ramified
        if case == "q=p":
            key = S.stored_order(D, N)
            targets = {"Dco": ours["Dco"]["table"], "Dcy": ours["Dcy"]["table"]}
            weights = (0, 1)
        else:
            key = S.maximal_order(ramified) if variant == "main" else S.eichler_order(ramified, q)
            weights = (1,)
            if variant == "eichler":
                oriented = tuple(sorted(set(ramified) | {q}))
            try:
                targets = {"Dco": S.sorted_table(key, Dco), "Dcy": S.sorted_table(key, Dcy)}
            except itx.GPTimeout as error:
                problems.append(f"{label}: gp timeout {error}")
                continue
        if targets["Dco"] is None or targets["Dcy"] is None:
            if not stored.get("no_embeddings"):
                problems.append(f"{label}: no embeddings now, stored with tables")
            comps[label] = {"no_embeddings": True}
            continue
        if stored.get("no_embeddings") or stored.get("tables") is None:
            problems.append(f"{label}: tables now, stored without")
            continue
        for name in ("Dco", "Dcy"):
            if (targets[name]["labels"], targets[name]["h"]) != (stored["tables"][name]["labels"], stored["tables"][name]["h"]):
                problems.append(f"{label}: table {name} differs from the stored one")
        M = {}
        for b in weights:
            M[b] = S.int_matrix(key, targets["Dco"], targets["Dcy"], q, b)
            if M[b] != stored["M"][b]:
                problems.append(f"{label}: Int matrix b={b} differs from the stored one")
        # the algebra (a, b) and the basis of the order, for the gp + Q-Quadratic snippet (qa_init_ab, qa_ord_init)
        Qn, On = S._orders[key]
        abvec = [str(x) for x in pari(S.gp.eval(f"print({Qn}[3])").strip())]
        order = {"basis": S.gp.eval(f"print({On}[1])").strip(), "type": int(S.gp.eval(f"print({On}[2])").strip())}
        maps = {}
        for name in ("Dco", "Dcy"):
            maps[name] = {pkey(params): images for params, images in
                          itx.strong_maps(ours[name]["table"], targets[name], ours[name]["positions"], oriented)}
        comps[label] = {
            "oriented": list(oriented), "algebra_ab": abvec[:2], "order": order,
            "tables": {name: {"labels": [list(x) for x in t["labels"]], "h": t["h"], "rows": t["rows"],
                              "forms": t["forms"], "mult": t["mult"],
                              "flat": [list(x) for x in itx.flat_labels(t)]} for name, t in targets.items()},
            "maps": maps}
    gp_seconds = time.time() - t0

    # primes of H above every q (order of the run), as (q, alpha)
    nf = itx.field_nf(data["H_poly"], data["primes"])
    pol = nf[0]
    ideals = {}
    for q in data["primes"]:
        out = []
        for P in pari.idealprimedec(nf, q):
            alpha = pari.lift(pari.nfbasistoalg(nf, P[1]))
            coeffs = [str(c) for c in pari(alpha).Vecrev(int(pol.poldegree()))]
            if pari.idealhnf(nf, q, pari.Mod(alpha, pol)) != pari.idealhnf(nf, P):
                problems.append(f"prime above {q}: (q, alpha) is not the prime ideal")
            out.append({"e": int(P[2]), "f": int(P[3]), "alpha": coeffs})
        ideals[int(q)] = out

    # in-field valuations from the main database's x
    main = json.loads((Path(main_data) / "jvalues" / level / "pairs" / f"{Dco}_{Dcy}.json").read_text())
    if (int(main["precision"]), main["session"]) != (int(data["J_dataset"][0]), str(data["J_dataset"][1])):
        problems.append("J session differs from the main database")
    if main["H"].replace(" ", "") != str(data["H_poly"]).replace(" ", ""):
        problems.append("H differs from the main database")
    points = {pt["label"]: pt for pt in main["points"]}
    checked = 0
    for rec in data["records"]:
        if not rec["valuations_in_field"]:
            continue
        lab = f"{p}.{D}.{N}-{Dco}.{Dcy}-{rec['emb']}.{rec['cyc']}-J{rec['parity']}"
        pt, ident = points.get(lab), main["identifiers"].get(f"{rec['emb']}.{rec['cyc']}")
        x = (pt or {}).get("in_field") or {}
        if not x.get("x") or ident is None:
            problems.append(f"{lab}: no in-field x in the main database")
            continue
        if int(ident["factor"]) != int(rec["f"]):
            problems.append(f"{lab}: factor {ident['factor']} != {rec['f']}")
        if rec["in_field"].get("automorphism") is not None:
            problems.append(f"{lab}: in-field automorphism (not handled by the export)")
        element = pari.Mod(run.nf_element([QQ(c) for c in x["x"]]), pol)
        power = QQ(x["power"])
        for q in data["primes"]:
            for i, P in enumerate(pari.idealprimedec(nf, q)):
                v = QQ(int(pari.nfeltval(nf, element, P))) / power
                if v != rec["valuations_in_field"][q][i]["ord_P"]:
                    problems.append(f"{lab}: ord_P (q={q}, prime {i}) {v} != stored {rec['valuations_in_field'][q][i]['ord_P']}")
        checked += 1
    return {"comps": comps, "ideals": ideals, "in_field_checked": checked, "problems": problems,
            "gp_seconds": round(gp_seconds, 1), "seconds": round(time.time() - t0, 1),
            "main": {"labels": main["labels"], "H": main["H"], "session": main["session"], "precision": main["precision"],
                     "factors": {k: int(v["factor"]) for k, v in main["identifiers"].items()},
                     "with_x": sorted(l for l, pt in points.items() if (pt.get("in_field") or {}).get("x"))}}


# ---------------------------------------------------------------- comparison rows

def prime_rows(rows: list, M, comp: dict, problems: list, where: str) -> list[dict]:
    """The rows of one (label, parity, b): per prime of H above q and normalisation, V, the verdict and the best strong
    map with its images; checks V = sign M[alpha(a)][beta(b)] (exact) or the mismatch count."""
    out = []
    for r in rows:
        st = r["strong"]
        v = run.verdict(r, M)
        row = {"prime": int(r["prime"]), "e": int(r["e"]), "norm": r["norm"], "verdict": v, "nonzero": nonzero(r["V"]),
               "V": {f"{a}.{b}": rat(x) for (a, b), x in sorted(r["V"].items())},
               "exact": bool(st["exact"]), "mismatches": st["mismatches"], "entries": st["entries"],
               "sign": st["sign"], "params1": jsonable(st["params1"]), "params2": jsonable(st["params2"]),
               "n_exact": st["n_exact"], "n_maps": st["n_maps"], "on_V": st["mismatches_on_V_support"],
               "on_M": st["mismatches_on_M_support"], "null_rate": r["null_rate"],
               "weak": None if r["weak"] is None else {"exact": bool(r["weak"]["exact"]), "mismatches": r["weak"]["mismatches"]}}
        if st["params1"] is not None:
            i1 = comp["maps"]["Dco"].get(pkey(st["params1"]))
            i2 = comp["maps"]["Dcy"].get(pkey(st["params2"]))
            if i1 is None or i2 is None:
                problems.append(f"{where}: stored map parameters not among the recomputed strong maps")
            else:
                row["images1"], row["images2"] = i1, i2
                count = sum(1 for (a, b), x in r["V"].items() if x is not None and x != st["sign"] * M[i1[a]][i2[b]])
                if count != st["mismatches"]:
                    problems.append(f"{where} prime {r['prime']} {r['norm']}: {count} mismatches recomputed, "
                                    f"{st['mismatches']} stored")
        out.append(row)
    return out


def best_per_prime(rows: list[dict]) -> list[dict]:
    """Per prime of H above q, the better normalisation (verdict, then non-zero data, then fewest mismatches)."""
    best = {}
    for r in rows:
        k = (run._ORDER[r["verdict"]], not r["nonzero"], r["mismatches"] or 0)
        if r["prime"] not in best or k < best[r["prime"]][0]:
            best[r["prime"]] = (k, r)
    return [best[i][1] for i in sorted(best)]


def comparison_verdict(per_prime: list[dict], M) -> str:
    """zero=zero: observed and predicted identically 0 at every prime; otherwise the verdict at the primes where the
    observed matrix is not 0 (all of them if there is none): exact / weak / mismatch, or "mixed" if they differ.
    (The summary of the run takes the best prime instead, which reads "zero" for q = p rows whose other primes
    mismatch.)"""
    if all(r["verdict"] == "zero" for r in per_prime):
        return "zero=zero"
    informative = [r for r in per_prime if r["nonzero"]] or per_prime
    # an identically 0 prime ("zero") among the informative ones only occurs when all are 0; count it as mismatch
    kinds = {r["verdict"] if r["verdict"] != "zero" else "mismatch" for r in informative}
    return kinds.pop() if len(kinds) == 1 else "mixed"


def shape(obs_values, pred_values, on_V, on_M) -> str:
    """summary.support_shape: where the two sides agree under some map pair."""
    if obs_values in ([], ["0"]):
        return "observed 0"
    if pred_values == [0]:
        return "predicted 0"
    if on_V == 0:
        return "obs ⊂ pred"
    if on_M == 0:
        return "pred ⊂ obs"
    return "neither"


# ---------------------------------------------------------------- export

def export(args):
    global RESULTS
    started = datetime.datetime.now().isoformat(timespec="seconds")
    cfg = json.loads(CONFIG.read_text())
    src = HOME / cfg["results"]
    digest = sha256(src)
    if digest != cfg["results_sha256"]:
        raise RuntimeError(f"{src}: sha256 {digest} != pinned {cfg['results_sha256']}")
    obj = load(str(src))
    md, RESULTS = obj["metadata"], obj["results"]
    out = Path(args.out) / "investigations" / ID
    (out / "pairs").mkdir(parents=True, exist_ok=True)
    jobs = [(level, Dco, Dcy, args.main_data) for level in sorted(RESULTS) for (Dco, Dcy) in sorted(RESULTS[level])]
    print(f"{len(jobs)} pairs; gp recomputation with seed {run.GP_SEED} on {args.ncpus} processes", flush=True)
    work = {}
    for (a, _), res in parallel(ncpus=args.ncpus)(pair_work)(jobs):
        if not isinstance(res, dict):
            raise RuntimeError(f"pair job {a[:3]} failed: {res}")
        work[a[:3]] = res
        print(f"  {a[0]} {a[1]}_{a[2]}: gp {res['gp_seconds']} s, total {res['seconds']} s, "
              f"{res['in_field_checked']} in-field values checked, {len(res['problems'])} problems", flush=True)
    problems = [f"{k[0]} {k[1]}_{k[2]}: {x}" for k, r in work.items() for x in r["problems"]]

    columns = ["label", "triplet", "Dco", "Dcy", "q", "variant", "case", "tier", "parity", "b", "verdict", "norm",
               "n_primes", "ef", "primes_nonzero", "primes_exact", "entries", "mismatches", "n_exact", "n_maps",
               "null_rate", "obs_values", "pred_values", "shape", "split", "split_clause", "coverage", "level_b"]
    rows, pair_summ = [], []
    stats = Counter()
    for (level, Dco, Dcy), res in sorted(work.items()):
        data = RESULTS[level][(Dco, Dcy)]
        p, D, N = (int(x) for x in level.split("_"))
        recs = data["records"]
        records_out = []
        for rec in recs:
            vals = {str(q): [rat(v["ord_P"] / rec["f"]) for v in vs] for q, vs in rec["valuations"].items()}
            cc = rec.get("cross_check")
            cert = rec.get("certificate")
            records_out.append(jsonable({
                "label": f"{p}.{D}.{N}-{Dco}.{Dcy}-{rec['emb']}.{rec['cyc']}-J{rec['parity']}",
                "emb": rec["emb"], "cyc": rec["cyc"], "parity": rec["parity"], "f": int(rec["f"]), "v_J": rec["v_J"],
                "source": rec["valuation_source"],
                "lindep": {"status": rec["lindep"]["status"], "root": rec["lindep"].get("root"),
                           "power": rec["lindep"].get("power")},
                "in_field": {"status": rec["in_field"].get("status"), "power": jsonable(rec["in_field"].get("power"))},
                "certificate": jsonable(cert),
                "location": jsonable(rec["location"]),
                "both_sources": cc is not None, "agree": None if cc is None else bool(cc["agree"]),
                "V": vals}))
            stats["records"] += 1
            stats["doubly_certified"] += bool(cc and cc["agree"])
            stats["both_sources"] += cc is not None
        cov = {par: (sum(1 for r in recs if r["parity"] == par and r["valuations"]),
                     sum(1 for r in recs if r["parity"] == par)) for par in PARITIES}
        lb = {par: Counter("both" if r.get("cross_check") is not None else (r["valuation_source"] or "none")
                           for r in recs if r["parity"] == par) for par in PARITIES}
        comps_out = {}
        for label, entry in data["predicted"].items():
            q = int(entry["q"])
            t = tier(entry, Dco, Dcy)
            split = f"{'split' if entry['split'][0] else 'non-split'} in ℚ(√{Dco}), {'split' if entry['split'][1] else 'non-split'} in ℚ(√{Dcy})"
            base = {"triplet": level, "Dco": Dco, "Dcy": Dcy, "q": q, "variant": entry["variant"], "case": entry["case"],
                    "tier": t, "split": split}
            if entry.get("no_embeddings") or entry.get("timeout"):
                comps_out[label] = {**base, "no_embeddings": bool(entry.get("no_embeddings")),
                                    "ramified": list(entry["ramified"])}
                rows.append({**base, "label": comparison_label(level, Dco, Dcy, label, None, None), "parity": None,
                             "b": None, "verdict": "no embeddings" if entry.get("no_embeddings") else "gp timeout"})
                stats["no_embeddings_labels"] += 1
                continue
            comp = res["comps"][label]
            ideals = res["ideals"][q]
            comps_out[label] = {**base, "ramified": list(entry["ramified"]), "oriented": comp["oriented"],
                                "algebra_ab": comp["algebra_ab"], "order": comp["order"],
                                "divides_discs": bool(entry["divides_discs"]),
                                "tables": comp["tables"], "M": {str(b): M for b, M in entry["M"].items()},
                                "results": {}}
            for parity, by_b in data["matches"].get(label, {}).items():
                for b, prow in by_b.items():
                    M = entry["M"][b]
                    where = f"{level} {Dco}_{Dcy} {label} {parity} b{b}"
                    prs = prime_rows(prow, M, comp, problems, where)
                    best = best_per_prime(prs)
                    verdict = comparison_verdict(best, M)
                    nz = [r for r in best if r["nonzero"]]
                    data_rows = [r for r in prs if r["nonzero"]] or prs
                    obs_values = sorted({str(v) for r in prs for v in r["V"].values() if v is not None})
                    pred_values = sorted({x for row in M for x in row})
                    on_V = min((r["on_V"] for r in data_rows if r["on_V"] is not None), default=None)
                    on_M = min((r["on_M"] for r in data_rows if r["on_M"] is not None), default=None)
                    lab = comparison_label(level, Dco, Dcy, label, parity, b)
                    exact_nz = [r for r in nz if r["verdict"] == "exact"]
                    ef = Counter((i["e"], i["f"]) for i in ideals)
                    row = {**base, "label": lab, "parity": parity, "b": int(b), "verdict": verdict,
                           "norm": ",".join(sorted({r["norm"] for r in (nz or best)})),
                           "n_primes": len(ideals), "ef": " ".join(f"{n}×({e},{f})" for (e, f), n in sorted(ef.items())),
                           "primes_nonzero": len(nz), "primes_exact": len(exact_nz),
                           "entries": max((r["entries"] for r in best), default=0),
                           "mismatches": min((r["mismatches"] for r in (nz or best) if r["mismatches"] is not None), default=None),
                           "n_exact": max((r["n_exact"] for r in best), default=0),
                           "n_maps": max((r["n_maps"] for r in best), default=0),
                           "null_rate": max((r["null_rate"] for r in exact_nz if r["null_rate"] is not None), default=None),
                           "obs_values": " ".join(obs_values), "pred_values": " ".join(map(str, pred_values)),
                           "shape": "exact" if verdict == "exact" else "zero=zero" if verdict == "zero=zero" else
                           shape(obs_values, pred_values, on_V, on_M),
                           "split_clause": q in data["split_clause"].get(parity, []),
                           "coverage": f"{cov[parity][0]}/{cov[parity][1]}",
                           "level_b": " ".join(f"{k} {n}" for k, n in sorted(lb[parity].items()))}
                    rows.append(row)
                    comps_out[label]["results"].setdefault(parity, {})[str(b)] = {
                        "label": lab, "verdict": verdict, "rows": prs}
                    stats["comparisons"] += 1
        pair = {"schema_version": SCHEMA_VERSION, "triplet": level, "p": p, "D": D, "N": N, "Dco": Dco, "Dcy": Dcy,
                "precision": int(data["J_dataset"][0]), "session": str(data["J_dataset"][1]),
                "H": str(data["H_poly"]), "H_degree": int(data["H_degree"]), "primes": [int(q) for q in data["primes"]],
                "cocycle_embs": list(data["cocycle_embs"]), "cycle_embs": list(data["cycle_embs"]),
                "factors": res["main"]["factors"], "sc_labels": res["main"]["labels"],
                "our_tables": {k: {"labels": [list(x) for x in v["labels"]], "h": v["h"],
                                   "positions": [list(x) for x in v["positions"]]} for k, v in data["our_tables"].items()},
                "prime_ideals": {str(q): v for q, v in res["ideals"].items()},
                "split_clause": jsonable(data["split_clause"]),
                "comparisons": comps_out, "records": records_out}
        path = out / "pairs" / f"{level}_{Dco}_{Dcy}.json"
        path.write_text(json.dumps(jsonable(pair), separators=(",", ":"), ensure_ascii=False))
        pair_summ.append({"triplet": level, "Dco": Dco, "Dcy": Dcy, "file": str(path.relative_to(Path(args.out))),
                          "bytes": path.stat().st_size, "comparisons": sum(len(c.get("results", {})) for c in comps_out.values())})

    # headline numbers (REPORT, "Rerun at P700")
    core = [r for r in rows if r.get("tier") == "core-hyp" and r["parity"] is not None]
    cases = defaultdict(list)
    for r in core:
        cases[(r["triplet"], r["Dco"], r["Dcy"], r["q"])].append(r)
    nonzero_rows = [r for r in core if r["verdict"] != "zero=zero"]
    nonzero_cases = {k for k, rs in cases.items() if any(r["verdict"] != "zero=zero" for r in rs)}
    stats = dict(stats)  # from here on also lists: plain dict updates
    one_sided = {k for k, rs in cases.items() if any(r["shape"] in ("observed 0", "predicted 0") for r in rs)}
    stats.update({
        "core_hyp_nonzero_rows": len(nonzero_rows),
        "core_hyp_nonzero_exact": sum(r["verdict"] == "exact" for r in nonzero_rows),
        "core_hyp_nonzero_null_rate_max": max((r["null_rate"] or 0) for r in nonzero_rows) if nonzero_rows else None,
        "core_hyp_nonzero_cases": len(nonzero_cases),
        "core_hyp_nonzero_primes": sorted({k[3] for k in nonzero_cases}),
        "core_hyp_nonzero_ordered_pairs": len({(k[1], k[2]) for k in nonzero_cases}),
        "core_hyp_nonzero_unordered_pairs": len({tuple(sorted((k[1], k[2]))) for k in nonzero_cases}),
        "core_hyp_zero_cases": len([k for k, rs in cases.items() if all(r["verdict"] == "zero=zero" for r in rs)]),
        "core_hyp_zero_primes": len({k[3] for k, rs in cases.items() if all(r["verdict"] == "zero=zero" for r in rs)}),
        "core_hyp_one_sided_cases": len(one_sided),
        "pairs": len(pair_summ), "triplets": sorted({r["triplet"] for r in rows})})
    stats["by_tier"] = {t: dict(Counter(r["verdict"] for r in rows if r["tier"] == t)) for t in TIERS}
    stats["in_field_checked"] = sum(r["in_field_checked"] for r in work.values())
    for k, v in cfg["expected"].items():
        if stats.get(k) != v:
            problems.append(f"headline {k}: {stats.get(k)} != expected {v}")
    if stats["core_hyp_nonzero_exact"] != stats["core_hyp_nonzero_rows"] or stats["core_hyp_nonzero_null_rate_max"] != 0:
        problems.append("core under the hypotheses: not every non-zero row is exact with null rate 0")
    if stats["in_field_checked"] != stats["doubly_certified"]:
        problems.append(f"in-field values checked {stats['in_field_checked']} != doubly certified {stats['doubly_certified']}")

    (out / "index.json").write_text(json.dumps(
        {"schema_version": SCHEMA_VERSION, "columns": columns, "rows": jsonable([[r.get(c) for c in columns] for r in rows])},
        separators=(",", ":"), ensure_ascii=False))

    # toy examples (plan of 2026-12-09), each replaced by an automatic pick of its category if absent
    by_label = {r["label"]: r for r in rows}
    gz = sorted((r for r in core if r["verdict"] == "zero=zero" and r["parity"] == "p" and (r["Dco"], r["Dcy"]) == (77, 92)
                 and r["triplet"] == "5_6_1"), key=lambda r: r["q"])
    curated = [
        ("The smallest exact match", "3.10.1-53.92-q31-Jp",
         "q = 31: the valuations equal ± the intersection numbers entry by entry, under strong maps."),
        ("Eight primes above q", "5.6.1-77.92-q47-Jp", "q = 47 splits into 8 primes of H; the match is exact at each."),
        ("A second pair", "5.6.1-92.93-q71-Jp", "q = 71 for the pair (92, 93)."),
        ("Both sides zero", gz[0]["label"] if gz else None,
         "A prime of the Gross–Zagier list: every J value is a unit there and every intersection number is 0."),
        ("Outside the hypotheses (1)", "5.6.1-53.92-q23-Je", "q = 23 divides 92: still an exact match for parity e."),
        ("Outside the hypotheses (2)", "5.6.1-53.92-q23-Jp", "For parity p an extra ±1 appears."),
        ("q | D: the swap algebra", "5.6.1-8.77-q3-Jp", "q = 3 divides D = 6: an exploratory comparison."),
        ("q = p: half the intersection number", "5.6.1-8.93-q5-Jp", "Observed ±1 where the intersection number is ±2."),
    ]
    examples = []
    for title, lab, note in curated:
        if lab in by_label:
            examples.append({"title": title, "label": lab, "note": note})
        else:
            problems.append(f"toy example {lab!r} ({title}) is not a comparison of the export")
    step0 = json.loads((HOME / cfg["validate_dv"]).read_text())
    meta = {"schema_version": SCHEMA_VERSION, "id": ID, "title": "q-adic valuations and Rickards' intersection numbers",
            "precision": cfg["precision"], "triplets": stats["triplets"], "stats": dict(stats), "examples": examples,
            "step0": step0["summary"], "pairs": pair_summ,
            "provenance": {"exported": started, "host": socket.gethostname(),
                           "results": cfg["results"], "results_sha256": digest,
                           "run": {k: jsonable(md.get(k)) for k in (
                               "timestamp", "level_computations_commit", "level_computations_dirty", "qquadratic_commit",
                               "qquadratic_dirty", "qquadratic_library_sha256", "gp_version", "gp_seed",
                               "intersections_gp_sha256", "intersections_py_sha256", "util_sha256", "datasets_versions",
                               "darmonpoints-dev")},
                           "validate_dv_sha256": sha256(HOME / cfg["validate_dv"]),
                           "gp_recomputed": {"seed": run.GP_SEED, "gp_version": run.gp_preflight()},
                           "code": {"dvk-database": git_info(REPO), "investigations": git_info(HOME / "investigations"),
                                    "level-computations-dev": git_info(HOME / "level-computations-dev")}},
            "problems": problems}
    (out / "meta.json").write_text(json.dumps(jsonable(meta), indent=1, ensure_ascii=False))
    print(json.dumps(jsonable({k: v for k, v in stats.items() if k != "by_tier"}), ensure_ascii=False))
    print("by tier:", json.dumps(jsonable(stats["by_tier"]), ensure_ascii=False))
    print(f"{len(rows)} index rows, {sum(x['bytes'] for x in pair_summ):,} bytes of pair files", flush=True)
    if problems:
        print(f"{len(problems)} PROBLEMS:\n  " + "\n  ".join(problems[:80]), flush=True)
        raise SystemExit(1)
    update_catalog(args.out, {
        "id": ID, "title": meta["title"], "status": "available", "page": "investigations/rickards/",
        "summary": "The q-adic valuations of the J values against the q-weighted intersection numbers Int^q of "
                   "Rickards' conjecture (Darmon–Vonk Conj. 3.27), prime by prime of the field H.",
        "stats": {k: stats[k] for k in ("comparisons", "core_hyp_nonzero_rows", "core_hyp_nonzero_cases")},
        "triplet": ",".join(stats["triplets"]),
        "stats_text": f"{stats['comparisons']:,} comparisons · {stats['core_hyp_nonzero_cases']} non-zero core cases, "
                      f"all exact · triplets {', '.join(t.replace('_', '.') for t in stats['triplets'])}"})
    print("OK: all self-checks passed; catalog updated", flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(REPO / "build/data"))
    ap.add_argument("--main-data", default=str(REPO / "build/data"))
    ap.add_argument("--ncpus", type=int, default=16)
    export(ap.parse_args())
