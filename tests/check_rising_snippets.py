"""Round trip of the "Check it yourself!" code of the Hecke-rising pages (run with Sage on a compute node).

1. node tests/rising_snippets.mjs writes, with the page's own code, the Sage script, the integer-only Python script and
   the in-page check of every Hecke-acted value of the export;
2. every Python script is run by CPython (python3 -I), every Sage script by this Sage process (preparsed, exec'd);
   each must print the stored zeta order (and valuation 0).
Usage: python tests/check_rising_snippets.py [--data build/data] [--sage-sample N]   (results/check_rising_snippets.json)
"""
import argparse
import contextlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
NODE = os.environ.get("NODE", str(Path.home() / ".local/share/fnm/node-versions/v26.14.0/installation/bin/node"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=str(REPO / "build/data"))
    ap.add_argument("--sage-sample", type=int, default=0, help="run only every N-th Sage script (0: all)")
    args = ap.parse_args()
    t0 = time.time()
    out = Path(tempfile.mkdtemp(prefix="rising_snippets_"))
    print(subprocess.run([NODE, str(REPO / "tests/rising_snippets.mjs"), args.data, str(out)], check=True,
                         capture_output=True, text=True).stdout.strip(), flush=True)
    js = {r["label"]: r for r in json.loads((out / "js_check.json").read_text())}
    res = {"js": {"n": len(js), "ok": sum(r["order"] == r["stored"] and r["valuation"] == 0 for r in js.values())}}
    # Python (CPython, isolated)
    ok, bad = 0, []
    for f in sorted((out / "python").glob("*.py")):
        label = f.stem
        p = subprocess.run([sys.executable, "-I", str(f)], capture_output=True, text=True)
        m = re.search(r"valuation (-?\d+) \| root of unity: (\w+) \| order (\w+)", p.stdout)
        good = bool(m) and m.group(1) == "0" and str(js[label]["stored"]) == m.group(3)
        ok += good
        if not good:
            bad.append([label, p.stdout.strip()[-200:], p.stderr.strip()[-200:]])
    res["python"] = {"n": len(js), "ok": ok, "bad": bad[:20]}
    print(f"python: {ok}/{len(js)}", flush=True)
    # Sage (this process)
    from sage.all import preparse
    import sage.all
    files = sorted((out / "sage").glob("*.sage"))
    if args.sage_sample:
        files = files[:: args.sage_sample]
    ok, bad = 0, []
    for f in files:
        label = f.stem
        buf = io.StringIO()
        ns = dict(sage.all.__dict__)
        try:
            with contextlib.redirect_stdout(buf):
                exec(preparse(f.read_text()), ns)
        except Exception as e:
            bad.append([label, f"{type(e).__name__}: {e}"])
            continue
        s = buf.getvalue()
        m = re.search(r"zeta of order (\d+)", s)
        good = "valuation 0" in s and "r^24 == 1: True" in s and bool(m) and int(m.group(1)) == js[label]["stored"]
        ok += good
        if not good:
            bad.append([label, s[-200:]])
    res["sage"] = {"n": len(files), "ok": ok, "bad": bad[:20]}
    print(f"sage: {ok}/{len(files)}", flush=True)
    res["seconds"] = round(time.time() - t0, 1)
    (REPO / "results/check_rising_snippets.json").write_text(json.dumps(res, indent=1))
    shutil.rmtree(out, ignore_errors=True)
    print("total failures:", (res["js"]["n"] - res["js"]["ok"]) + len(res["python"]["bad"]) + len(res["sage"]["bad"]))


if __name__ == "__main__":
    main()
