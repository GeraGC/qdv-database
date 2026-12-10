"""Export of the investigation "Hecke operators as discriminant rising" (5_6_1) for the site.

Input (read only):
  - the per-point verification files of the investigation, investigations/z_hecke_eigenforms/rising_dataset/results/
    points/<source>_<Dco>_<D>.json (scripts/verify_points.py: exact prediction, conventions u and q, zeta, controls,
    equivariance, and the paths of the Hecke and rising files used);
  - the values themselves, from those paths (Hecke files: J(T_l Delta) on both sides and the l = 0 values; rising
    files: the conductor-l values);
  - the optimal embeddings (Precomputed_data/embeddings.json of the datasets, else of the work store) and the narrow
    class data of the investigation (results/candidates.json).
Output (SCHEMA.md, "Investigations"):
  data/investigations/catalog.json
  data/investigations/z_rising/index.json            column-wise rows, one per Hecke-acted value
  data/investigations/z_rising/meta.json             stats, toy examples, provenance
  data/investigations/z_rising/pairs/<Dco>_<D>.json  field, embeddings, values (base, conductor l), points
No recognition is recomputed; only the stored values are encoded (exporter/encode.py).

Usage (Sage, on a compute node): python exporter/export_rising.py [--out build/data] [--sources tierA prod]
Several sources of the same (Dco, D) (e.g. Tier A l <= 23 and production l = 19, l >= 29 for 53_77) go into one
pair file; every point records its source, its run and the Hecke file and session it was read from.
"""
from __future__ import annotations

import argparse
import datetime
import glob
import hashlib
import json
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO))

import sage.all  # noqa: E402,F401
from sage.all import ZZ, load  # noqa: E402

from exporter import encode  # noqa: E402
from exporter.inv_catalog import update_catalog  # noqa: E402

HOME = Path.home() / "DarmonVonk"
INV = HOME / "investigations/z_hecke_eigenforms/rising_dataset"
DATASETS = HOME / "datasets"
WORK = HOME / "PhD_tests/Level_computations"
SCHEMA_VERSION = 1
TRIPLET = (5, 6, 1)
TRIPLET_ID = "_".join(map(str, TRIPLET))  # "5_6_1"
PRECISION = 700
ID = "z_rising"


def sha256(path: Path) -> str:
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def git_info(path: Path) -> dict:
    g = lambda *a: subprocess.run(["git", "-C", str(path), *a], capture_output=True, text=True).stdout.strip()
    return {"commit": g("rev-parse", "HEAD"), "dirty": bool(g("status", "--porcelain", "--untracked-files=no"))}


def jp_value(entry: dict):
    return entry["Jeven"] * entry["J0"] / entry["Jodd"], int(entry["factor"])


def embeddings_table():
    tab = {}
    for root in (WORK, DATASETS):  # datasets first wins (stable), the work store adds the new discriminants
        p = root / "Precomputed_data/embeddings.json"
        if p.exists():
            for k, v in json.loads(p.read_text()).items():
                if k.startswith(f"EMB_{TRIPLET[1]}_{TRIPLET[2]}_"):
                    tab[int(k.split("_")[-1])] = v["embeddings"]
    return tab


def label(Dco, D, i, j, l=None, side="cycle"):
    base = f"{'.'.join(map(str, TRIPLET))}-{Dco}.{D}-{i}.{j}-Jp"
    return base if l is None else f"{base}-T{l}{'c' if side == 'cocycle' else ''}"


def status(pt):
    if pt["zeta_order"] is None:
        return "fails"
    return "vacuous" if pt["control_vacuous"] else "verified"


def exp_text(d: dict) -> str:
    """{k: E} -> "[0]·[2]⁻¹" (compact, for the index)."""
    sup = {1: "", -1: "⁻¹", 2: "²", -2: "⁻²", 3: "³", -3: "⁻³", 4: "⁴", -4: "⁻⁴"}
    return "·".join(f"[{k}]{sup.get(E, '^' + str(E))}" for k, E in sorted(d.items(), key=lambda kv: int(kv[0]))) or "–"


def export(args):
    started = datetime.datetime.now().isoformat(timespec="seconds")
    out = Path(args.out) / "investigations" / ID
    (out / "pairs").mkdir(parents=True, exist_ok=True)
    cand = {x["D"]: x for x in json.loads((INV / "results/candidates.json").read_text())["discriminants"]}
    emb = embeddings_table()
    sources = {}
    rows, pair_summ = [], []
    files = sorted(f for s in args.sources for f in (INV / "results/points").glob(f"{s}_*.json"))
    groups = {}  # (Dco, D) -> [verification files], one pair file per (Dco, D) whatever the sources
    for vf in files:
        sources[str(vf.relative_to(HOME))] = sha256(vf)
        ver = json.loads(vf.read_text())
        groups.setdefault((ver["Dco"], ver["D"]), []).append(ver)
    for (Dco, D), vers in sorted(groups.items()):
        field = None
        values = {"base": {}, "rising": {}}
        points, runs = [], []
        for ver in vers:
            for run in ver["runs"]:
                i = run["i"]
                hdirs = [Path(h) for h in run["files"].get("hecke_dirs") or [run["files"]["hecke_dir"]]]
                nb = len(emb[D])
                H, Hc, origin = {}, {}, {}
                for e in range(nb):  # merged over the directories, later ones win prime by prime (verify_points.load_hecke)
                    for name, tgt in ((f"J_{e}.sobj", H), (f"J_{e}_equivariant.sobj", Hc)):
                        for hdir in hdirs:
                            f = hdir / name
                            if not f.exists():
                                continue
                            sources[str(f.relative_to(HOME))] = sha256(f)
                            for k, v in load(str(f)).items():
                                if k != "generic_data":
                                    tgt.setdefault(e, {})[k] = v
                                    origin[(name, k)] = str(f.relative_to(HOME))
                base = {}
                for e in range(nb):
                    J, f = jp_value(H[e][0])
                    field = field or encode.padic_field(J.parent())
                    assert encode.padic_field(J.parent()) == field, ("field model differs", Dco, D, i, e)
                    base[str(e)] = {"label": label(Dco, D, i, e), "J": encode.padic(J), "factor": f}
                if str(i) in values["base"]:
                    assert values["base"][str(i)] == base, ("base values differ between sources", Dco, D, i)
                values["base"][str(i)] = base
                values["rising"].setdefault(str(i), {})
                for ls, rf in run["files"]["rising"].items():
                    l = int(ls)
                    sources[str(Path(rf).relative_to(HOME))] = sha256(rf)
                    R = load(rf)
                    assert ls not in values["rising"][str(i)], ("conductor-l values from two sources", Dco, D, i, l)
                    values["rising"][str(i)][ls] = {
                        str(k): {"label": label(Dco, D * l * l, i, k), "J": encode.padic(jp_value(v)[0]), "factor": jp_value(v)[1]}
                        for k, v in R.items() if k != "generic_data"}
                run_no = len(runs)
                runs.append({"source": ver["source"], "i": i, "rising_session": run["files"]["rising_session"],
                             "hecke_sessions": run["files"]["hecke_sessions"],
                             "hecke_sessions_cocycle": run["files"].get("hecke_sessions_cocycle", {}),
                             "hecke_dirs": [str(h.relative_to(HOME)) for h in hdirs if h.exists()],
                             "rising_files": {l: str(Path(p).relative_to(HOME)) for l, p in run["files"]["rising"].items()}})
                for pt in run["points"]:
                    src = H if pt["side"] == "cycle" else Hc
                    J, f = jp_value(src[pt["e"]][pt["l"]])
                    lab = label(Dco, D, i, pt["e"], pt["l"], pt["side"])
                    fname = f"J_{pt['e']}{'_equivariant' if pt['side'] == 'cocycle' else ''}.sobj"
                    sess = run["files"]["hecke_sessions" if pt["side"] == "cycle" else "hecke_sessions_cocycle"]
                    rec = {"label": lab, "source": ver["source"], "run": run_no,
                           **{k: pt[k] for k in ("side", "i", "e", "l", "kron", "u_l", "fibre", "n_rising",
                                                 "u", "q", "neighbours", "classes", "pred", "zeta_order",
                                                 "control_vacuous")},
                           "equivariance_zeta_order": pt.get("equivariance_zeta_order"), "status": status(pt),
                           "hecke_file": origin[(fname, pt["l"])],
                           "hecke_session": (sess.get(str(pt["e"])) or sess.get(pt["e"]) or {}).get(str(pt["l"])),
                           "J": encode.padic(J), "factor": f}
                    points.append(rec)
                    c = cand[D]
                    rows.append([lab, ver["source"], pt["side"], Dco, D, i, pt["e"], pt["l"],
                                 {1: "split", -1: "inert", 0: "ramified"}[pt["kron"]], pt["u_l"], pt["fibre"], pt["n_rising"],
                                 c["hplus"], "×".join(f"C{x}" for x in c["Clplus"]) or "1", pt["q"],
                                 exp_text(pt["pred"]["rising"]), exp_text(pt["pred"]["base"]), pt["zeta_order"], status(pt),
                                 pt.get("equivariance_zeta_order")])
        assert len({p["label"] for p in points}) == len(points), ("duplicate labels", Dco, D)
        embeddings = {"base": emb[D], "rising": {str(D * int(l) ** 2): emb[D * int(l) ** 2]
                                                  for v in vers for r in v["runs"] for l in r["files"]["rising"]}}
        assert {r["precision"] for v in vers for r in v["runs"]} == {PRECISION}
        pair = {"schema_version": SCHEMA_VERSION, "triplet": TRIPLET_ID, "Dco": Dco, "D": D,
                "sources": sorted({v["source"] for v in vers}), "precision": PRECISION, "padic_field": field,
                "narrow": {"h": cand[D]["h"], "hplus": cand[D]["hplus"], "Clplus": cand[D]["Clplus"],
                           "eps": cand[D]["eps"], "eps_norm": cand[D]["eps_norm"], "forms": cand[D]["forms"]},
                "embeddings": embeddings, "runs": runs, "values": values, "points": points}
        path = out / "pairs" / f"{Dco}_{D}.json"
        path.write_text(json.dumps(pair, separators=(",", ":")))
        pair_summ.append({"Dco": Dco, "D": D, "n_points": len(points), "file": str(path.relative_to(Path(args.out))),
                          "bytes": path.stat().st_size})
        print(f"{Dco}_{D}: {len(points)} points, {path.stat().st_size} bytes", flush=True)

    columns = ["label", "source", "side", "Dco", "Dcy", "i", "j", "ell", "ell_in_K", "u_ell", "fibre", "n_rising", "hplus",
               "clplus", "q", "cond_l", "cond_1", "zeta", "status", "equiv"]
    (out / "index.json").write_text(json.dumps({"schema_version": SCHEMA_VERSION, "columns": columns, "rows": rows},
                                               separators=(",", ":")))
    col = {c: n for n, c in enumerate(columns)}
    ok = lambda r: r[col["status"]] == "verified"
    used_labels, used_pairs = set(), set()

    def pick(pred, key=None):
        """A verified point of the category, preferring a pair not used by an earlier example (deterministic)."""
        cands = [r for r in rows if r[col["status"]] == "verified" and pred(r) and r[0] not in used_labels]
        if key:
            cands.sort(key=key)
        else:
            cands.sort(key=lambda r: (r[col["Dco"]], r[col["Dcy"]], r[col["i"]], r[col["j"]], r[col["ell"]]))
        fresh = [r for r in cands if (r[col["Dco"]], r[col["Dcy"]]) not in used_pairs]
        r = (fresh or cands or [None])[0]
        if r is None:
            return None
        used_labels.add(r[0])
        used_pairs.add((r[col["Dco"]], r[col["Dcy"]]))
        return r[0]

    cyc = lambda r: r[col["side"]] == "cycle"
    # curated toy examples (the plan of 2026-12-09), each replaced by the automatic pick of its category if it is not
    # a verified point of the export
    curated = [
        ("Inert ℓ: no conductor-1 part", "5.6.1-92.12-0.0-Jp-T7",
         "7 is inert in ℚ(√3): only cycles of conductor 7, the 2 classes of the fibre of ψ₀.",
         lambda r: cyc(r) and r[col["ell_in_K"]] == "inert" and r[col["q"]] == 1),
        ("The narrow class at work (1)", "5.6.1-53.12-0.0-Jp-T13",
         "13 = 4² − 3·1²: 𝔩 is narrowly principal and the conductor-1 part is J(Δ₀)².",
         lambda r: cyc(r) and r[col["ell_in_K"]] == "split" and r[col["q"]] == 1),
        ("The narrow class at work (2)", "5.6.1-53.12-0.0-Jp-T11",
         "11 = −(1² − 3·2²): 𝔩 is not narrowly principal and the conductor-1 part moves to J(Δ₁)².",
         lambda r: cyc(r) and r[col["ell_in_K"]] == "split"),
        ("Four narrow classes", "5.6.1-53.168-0.0-Jp-T11",
         "Cl⁺(168) = C2 × C2: as ℓ varies, [𝔩]ψ₀ runs over all four classes (here ψ₃).",
         lambda r: cyc(r) and r[col["hplus"]] == 4 and r[col["ell_in_K"]] == "split"),
        ("Ramified ℓ: a single conductor-1 neighbour", "5.6.1-53.77-0.0-Jp-T7",
         "7 divides 77: one conductor-1 neighbour, ψ₆, and a fibre of 7/u₇ = 1 class.",
         lambda r: cyc(r) and r[col["ell_in_K"]] == "ramified"),
        ("The largest fibre", "5.6.1-12.293-0.0-Jp-T97",
         "48 of the 192 cycles of discriminant 293·97² enter the product.", cyc),
        ("Conjugated classes (q = −1)", "5.6.1-92.8-0.0-Jp-T7",
         "The fibre is written on the classes of the conjugate embeddings, with exponent −1.",
         lambda r: cyc(r) and r[col["q"]] == -1 and r[col["ell_in_K"]] != "ramified"),
        ("Hecke operator on the cocycle", "5.6.1-12.168-0.0-Jp-T7c",
         "T₇ acting on the cocycle: the same constituents as T₇ on the cycle.",
         lambda r: r[col["side"]] == "cocycle"),
    ]
    by_label = {r[0]: r for r in rows}
    examples = []
    for title, lab, note, pred in curated:
        if lab in by_label and ok(by_label[lab]) and lab not in used_labels:
            used_labels.add(lab)
            examples.append({"title": title, "label": lab, "note": note})
        else:
            examples.append({"title": title, "label": pick(pred), "note": None})
    stats = {"points": len(rows), "pairs": len(pair_summ),
             "primes": sorted({r[col["ell"]] for r in rows}),
             "verified": sum(ok(r) for r in rows), "vacuous": sum(r[col["status"]] == "vacuous" for r in rows),
             "fails": sum(r[col["status"]] == "fails" for r in rows),
             "constituents": sum(len(v) for f in (out / "pairs").glob("*.json")
                                 for i in json.loads(f.read_text())["values"]["rising"].values() for v in i.values())}
    meta = {"schema_version": SCHEMA_VERSION, "id": ID, "title": "Hecke operators as discriminant rising",
            "triplet": TRIPLET_ID, "precision": PRECISION, "stats": stats, "examples": examples, "pairs": pair_summ,
            "provenance": {"exported": started, "host": __import__("socket").gethostname(), "sources": args.sources,
                           "inputs_sha256": sources,
                           "code": {"dvk-database": git_info(REPO), "investigations": git_info(HOME / "investigations")}}}
    (out / "meta.json").write_text(json.dumps(meta, indent=1))
    update_catalog(args.out, {
        "id": ID, "title": meta["title"], "status": "available", "page": "investigations/rising/",
        "summary": "The Hecke-acted value J(T_ℓΔ) as a product of the values of the cycles of discriminant Dℓ² over its "
                   "fibre and of the conductor-1 neighbours [𝔩]ψ, checked exactly for every point.",
        "stats": {k: stats[k] for k in ("points", "pairs", "verified")}, "triplet": TRIPLET_ID,
        "stats_text": f"{stats['points']:,} Hecke-acted values · {stats['pairs']} pairs (Dco, Dcy) · "
                      f"{stats['verified']:,} verified · triplet {'.'.join(map(str, TRIPLET))}"})
    print(f"{len(rows)} points ({stats['verified']} verified, {stats['vacuous']} vacuous, {stats['fails']} fail), "
          f"{stats['constituents']} conductor-l values", flush=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(REPO / "build/data"))
    ap.add_argument("--sources", nargs="*", default=["tierA", "prod"])
    export(ap.parse_args())
