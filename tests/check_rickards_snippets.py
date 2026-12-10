"""Round trip of the "Check it yourself!" code of the pages of investigation (h) (run on a compute node with the sage
environment active, whose gp 2.17.2 is the one Q-Quadratic's library is built for).

1. node tests/rickards_snippets.mjs writes, with the page's own code (site/assets/rickards.js), the in-page check of
   every comparison, the PARI/GP valuation script of every comparison and the gp + Q-Quadratic script of every distinct
   Int^q matrix;
2. every gp script is run (gp -q -f, in parallel; the line "\\r qquadratic.gp" is pointed at the local Q-Quadratic):
   - valuation scripts: the rebuilt primes have the (e, f) of the page and every recomputed ord_P equals the stored one;
   - Int^q scripts: the recomputed matrix equals the stored one, and at every prime the number of observed entries
     equal to sign * Int^q(alpha(a), beta(b)) equals the stored count.
Usage: python tests/check_rickards_snippets.py [--data build/data] [--jobs 16] [--only val|int]
Writes results/check_rickards_snippets.json.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
NODE = os.environ.get("NODE", str(Path.home() / ".local/share/fnm/node-versions/v26.14.0/installation/bin/node"))
QQUADRATIC = os.environ.get("QQUADRATIC", str(Path.home() / "DarmonVonk/Q-Quadratic/qquadratic.gp"))
TIMEOUT = 1200


def run_gp(path: Path) -> tuple[str, str, float]:
    text = path.read_text().replace("\\r qquadratic.gp", f"\\r {QQUADRATIC}", 1) + "\n\\q\n"
    t = time.time()
    try:
        p = subprocess.run(["gp", "-q", "-f", "--stacksize=200000000"], input=text, capture_output=True, text=True, timeout=TIMEOUT)
        return p.stdout, p.stderr, time.time() - t
    except subprocess.TimeoutExpired:
        return "", "TIMEOUT", time.time() - t


def judge_val(out: str) -> list[str]:
    problems = []
    if "***" in out:
        problems.append("gp error: " + out[out.index("***"):][:300])
    ef = re.search(r"e, f of the primes above q: .*\((as on the page|DIFFERENT from the page)\)", out)
    if not ef or ef.group(1) != "as on the page":
        problems.append("primes: " + (ef.group(0) if ef else "no e, f line"))
    lines = re.findall(r"^(P_\d+.*?): (\d+) of (\d+) recomputed valuations", out, re.M)
    if not lines:
        problems.append("no valuation line")
    for name, k, n in lines:
        if k != n:
            problems.append(f"{name}: {k} of {n}")
    return problems


def judge_int(out: str) -> list[str]:
    problems = []
    if "***" in out:
        problems.append("gp error: " + out[out.index("***"):][:300])
    if not re.search(r"Int\^q matrix \d+ x \d+: equal to the stored one", out):
        problems.append("matrix: " + (re.search(r"Int\^q matrix.*", out).group(0) if "Int^q matrix" in out else "no matrix line"))
    for name, k, n, s, sn in re.findall(r"^(P_\d+.*?): (\d+) of (\d+) observed entries .*\[stored: (\d+) of (\d+)\]", out, re.M):
        if (k, n) != (s, sn):
            problems.append(f"{name}: {k} of {n}, stored {s} of {sn}")
    return problems


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=str(REPO / "build/data"))
    ap.add_argument("--jobs", type=int, default=16)
    ap.add_argument("--only", choices=["val", "int"], default=None)
    args = ap.parse_args()
    t0 = time.time()
    out = Path(tempfile.mkdtemp(prefix="rickards_snippets_"))
    print(subprocess.run([NODE, str(REPO / "tests/rickards_snippets.mjs"), args.data, str(out)], check=True,
                         capture_output=True, text=True).stdout.strip(), flush=True)
    js = json.loads((out / "js_check.json").read_text())
    res = {"js": {"n": len(js), "ok": sum(r["consistent"] for r in js)},
           "gp_version": subprocess.run(["gp", "-q", "-f"], input="print(version())\n\\q\n", capture_output=True, text=True).stdout.strip()}
    for kind, judge in (("val", judge_val), ("int", judge_int)):
        if args.only and args.only != kind:
            continue
        files = sorted((out / kind).glob("*.gp"))
        bad, seconds = [], []
        with ThreadPoolExecutor(args.jobs) as ex:
            for f, (stdout, stderr, sec) in zip(files, ex.map(run_gp, files)):
                seconds.append(sec)
                err = [l for l in stderr.splitlines() if l.strip() and "new maximum stack size" not in l]
                problems = judge(stdout) + ([f"stderr: {' | '.join(err)[:300]}"] if err else [])
                if problems:
                    bad.append({"label": f.stem, "problems": problems[:5]})
        res[kind] = {"n": len(files), "ok": len(files) - len(bad), "bad": bad[:30],
                     "max_seconds": round(max(seconds, default=0), 1), "total_seconds": round(sum(seconds), 1)}
        print(f"{kind}: {len(files) - len(bad)}/{len(files)} (max {res[kind]['max_seconds']} s per script)", flush=True)
        for b in bad[:10]:
            print("   ", b["label"], b["problems"][:2], flush=True)
    res["seconds"] = round(time.time() - t0, 1)
    (REPO / "results/check_rickards_snippets.json").write_text(json.dumps(res, indent=1))
    shutil.rmtree(out, ignore_errors=True)
    fails = (res["js"]["n"] - res["js"]["ok"]) + sum(res[k]["n"] - res[k]["ok"] for k in ("val", "int") if k in res)
    print("total failures:", fails)


if __name__ == "__main__":
    main()
