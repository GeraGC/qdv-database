"""The catalog of the investigations, data/investigations/catalog.json (SCHEMA.md, "Investigations").

Every investigation exporter calls update_catalog(out, entry) with its own entry; the entries of the other
investigations are kept, so the exporters can run in any order. The investigations not exported yet appear as
placeholders ("in preparation"). An entry is
  {"id", "title", "status": "available" | "in preparation", "page", "summary", "stats", "stats_text", "triplet"}
(stats_text: the one-line summary of the card on investigations.html).

Plain Python (no Sage). Usage as a script: python exporter/inv_catalog.py [--out build/data] (adds the placeholders,
keeps the rest).
"""
from __future__ import annotations

import argparse
import datetime
import json
from pathlib import Path

SCHEMA_VERSION = 1
REPO = Path(__file__).resolve().parents[1]

# card order on investigations.html, and the placeholders of the investigations without an export
ORDER = ["z_rising", "h_rickards", "j_shimura"]
PLACEHOLDERS = {
    "h_rickards": {"id": "h_rickards", "title": "Valuations and Rickards' intersection numbers", "status": "in preparation"},
    "j_shimura": {"id": "j_shimura", "title": "Shimura reciprocity", "status": "in preparation"},
}


def catalog_path(out) -> Path:
    return Path(out) / "investigations" / "catalog.json"


def update_catalog(out, entry: dict | None = None) -> dict:
    """Merge ``entry`` (by id) into the catalog under ``out`` (build/data), add the missing placeholders, write it."""
    path = catalog_path(out)
    old = json.loads(path.read_text()) if path.exists() else {}
    entries = {x["id"]: x for x in old.get("investigations", [])}
    if entry is not None:
        if entry.get("status") == "available" and not entry.get("stats_text"):
            raise ValueError(f"available investigation {entry.get('id')} without stats_text")
        entries[entry["id"]] = entry
    for k, v in PLACEHOLDERS.items():
        entries.setdefault(k, v)
    ordered = [entries[k] for k in ORDER if k in entries] + [v for k, v in sorted(entries.items()) if k not in ORDER]
    cat = {"schema_version": SCHEMA_VERSION, "updated": datetime.datetime.now().isoformat(timespec="seconds"),
           "investigations": ordered}
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(cat, indent=1, ensure_ascii=False))
    return cat


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(REPO / "build/data"))
    c = update_catalog(ap.parse_args().out)
    print("\n".join(f"{x['id']}: {x['status']}" for x in c["investigations"]))
