"""Write topics from a compact Python spec file and update index.json (newest first).
Usage: python3 scripts/add_topics.py path/to/batch.py
The batch file defines TOPICS = [dict(id=..., title=..., subtitle=..., specialty=..., source_doc=..., cards=[...], references=[...]), ...]"""
import json, sys, pathlib, runpy
ROOT = pathlib.Path(__file__).resolve().parent.parent
topics = runpy.run_path(sys.argv[1])["TOPICS"]
idx = json.loads((ROOT / "index.json").read_text())
listed = {t["id"]: t for t in idx["topics"]}
for t in topics:
    (ROOT / "topics" / f"{t['id']}.json").write_text(json.dumps(t, ensure_ascii=False, indent=2) + "\n")
    listed[t["id"]] = {"id": t["id"], "title": t["title"], "specialty": t["specialty"]}
idx["topics"] = sorted(listed.values(), key=lambda t: -t["id"])
(ROOT / "index.json").write_text(json.dumps(idx, ensure_ascii=False, indent=2) + "\n")
print(f"wrote {len(topics)} topics; index has {len(idx['topics'])}")
