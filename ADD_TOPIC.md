# Adding a topic

One Google Doc = one topic = one reel. It takes 3 files to change: a new
`topics/<number>.json`, one line in `index.json`, and an entry in `CORRECTIONS.md`.

## Steps

1. Pick the doc in Drive ("Master of Surgery – Daily Study Notes", e.g. `189 – …`).
   No Drive access? Export it to `./source/` (git-ignored, never committed).
2. Write `topics/189.json` (schema below). Copy an existing topic as a template.
3. Add a line to the **top** of `topics` in `index.json` (newest first):
   `{ "id": 189, "title": "…", "specialty": "hpb" }`
4. Fact-check, fix errors, flag uncertainty with `"flag"`, and log it in `CORRECTIONS.md`.
5. Run the checker — it must say `0 errors`:
   ```bash
   python3 scripts/check.py
   ```
6. Commit and push. GitHub Pages redeploys in about a minute. The app picks up new topics
   on its next online launch and caches them for offline use.

## Schema

```json
{
  "id": 189,
  "title": "Short topic name",
  "subtitle": "optional — 3–5 keywords",
  "specialty": "colorectal | hpb | breast-endo | paeds | neuro | vascular | thoracic | trauma | upper-gi | urology | plastics | general",
  "source_doc": "exact Google Doc title",
  "cards": [
    { "type": "hook", "emoji": "🩸", "title": "…", "body": "one striking line with **one** bold word" },
    { "type": "classification", "title": "…", "body": "I | first row\nII | second row" },
    { "type": "numbers", "title": "Key numbers", "body": "30% | label\n<2 wk | label" },
    { "type": "quiz", "title": "Quick quiz", "body": "question", "reveal": "**answer** + one-line why" },
    { "type": "pathophys", "title": "…", "body": "one line\n💡 optional analogy (only if hard)" },
    { "type": "mnemonic", "title": "Mnemonic: XYZ", "body": "X — …\nY — …" },
    { "type": "trap", "title": "Examiners love to ask…", "body": "“question”\n✗ common wrong answer\n✓ right answer" },
    { "type": "management", "title": "Management", "body": "step 1\nstep 2\n… (≤5)" }
  ],
  "references": ["Author. Title. Journal Year;vol:pages. PMID n."]
}
```

Any card may add `"flag": "reason"` to show a ⚠️ badge.

Rendering: lines split on `\n`. In `classification` and `numbers`, `|` separates the two
columns. `**word**` is bolded in the specialty colour.

## Rules (scripts/check.py enforces those marked *)

- 6–10 cards*, first is the hook*, a quiz at least every 4 cards*.
- ≤30 words per body and per reveal*, ≤4 bullets*, ≤5 management steps*.
- Exactly one **bold** (the most testable word) per card*.
- Skip card types that don't apply. Add a mnemonic only if a real, widely used one exists.
- 80% standard clinical terms. Use an analogy only for genuinely hard concepts.
- Never invent facts. Check trial numbers against PubMed.

## Prompt to give Claude Code

> In ~/Documents/surg-reels, add the next 10 docs from the Drive folder "Master of
> Surgery – Daily Study Notes" (the 10 highest numbers not yet in index.json). Follow
> ADD_TOPIC.md exactly. Fact-check every claim against standard sources (Bailey & Love,
> NICE/ASCRS/ESMO guidelines, recent reviews; trial results against PubMed abstracts). Fix
> errors, flag anything uncertain with ⚠️ and a short reason, never invent facts. Log every
> correction in CORRECTIONS.md. Run `python3 scripts/check.py` until it reports 0 errors,
> check a few cards in the browser at iPhone size, then commit and push.
