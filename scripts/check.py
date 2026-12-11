"""Validate topic JSON against the Surg Reels rules. Run: python3 scripts/check.py
Exits non-zero on any error, so it can gate commits."""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TYPES = {"hook", "classification", "numbers", "pathophys", "mnemonic", "trap", "management", "quiz"}
errors, warnings = [], []

def words(s):
    s = re.sub(r"\*\*|[|✗✓→↓💡“”—–]", " ", s or "")
    return len([w for w in s.split() if re.search(r"\w", w)])

index = json.loads((ROOT / "index.json").read_text())
listed = [t["id"] for t in index["topics"]]
specs = set(index["specialties"])
files = sorted(int(p.stem) for p in (ROOT / "topics").glob("*.json"))
for f in files:
    if f not in listed: errors.append(f"topics/{f}.json is not listed in index.json")

for entry in index["topics"]:
    tid = entry["id"]
    p = ROOT / "topics" / f"{tid}.json"
    if not p.exists(): errors.append(f"{tid}: listed in index.json but topics/{tid}.json missing"); continue
    t = json.loads(p.read_text())
    where = f"{tid}"
    for k in ("id", "title", "specialty", "source_doc", "cards", "references"):
        if k not in t: errors.append(f"{where}: missing '{k}'")
    if t.get("id") != tid: errors.append(f"{where}: id mismatch")
    if t.get("specialty") not in specs: errors.append(f"{where}: unknown specialty {t.get('specialty')}")
    if entry.get("specialty") != t.get("specialty"): errors.append(f"{where}: specialty differs from index.json")
    cards = t.get("cards", [])
    if not 6 <= len(cards) <= 10: errors.append(f"{where}: {len(cards)} cards (need 6–10)")
    if cards and cards[0]["type"] != "hook": errors.append(f"{where}: first card must be hook")
    gap = 0
    for i, c in enumerate(cards):
        w = f"{where} card {i+1} ({c.get('type')})"
        if c.get("type") not in TYPES: errors.append(f"{w}: unknown type")
        for field in ("body", "reveal"):
            n = words(c.get(field, ""))
            if n > 30: errors.append(f"{w}: {field} has {n} words (max 30)")
        bolds = len(re.findall(r"\*\*.+?\*\*", c.get("body", "") + c.get("reveal", "")))
        if bolds != 1: errors.append(f"{w}: {bolds} bold terms (need exactly 1)")
        if c["type"] in ("pathophys", "trap") and len(c["body"].split("\n")) > 4:
            errors.append(f"{w}: more than 4 bullets")
        if c["type"] == "management" and len(c["body"].split("\n")) > 5:
            errors.append(f"{w}: more than 5 steps")
        if c["type"] == "quiz" and not c.get("reveal"): errors.append(f"{w}: quiz without reveal")
        if c["type"] == "hook" and not c.get("emoji"): warnings.append(f"{w}: hook without emoji")
        gap = 0 if c["type"] == "quiz" else gap + 1
        if gap > 4: errors.append(f"{w}: more than 4 cards without a quiz")
    if not any(c["type"] == "quiz" for c in cards): errors.append(f"{where}: no quiz card")

for w in warnings: print("warn:", w)
for e in errors: print("ERROR:", e)
print(f"{len(listed)} topics checked, {len(errors)} errors")
sys.exit(1 if errors else 0)
