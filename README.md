# Surg Reels

Reels-style study cards for the Malaysian Master of Surgery Part 2 / MRCS.

**Live:** https://jw887.github.io/surg-reels/

- Swipe **up/down** to change topic and **left/right** for the cards within a topic.
- ❤️ (or double-tap) saves a topic to **Review**. **For You** shuffles, unfinished topics first.
  Chips filter by specialty.
- 🔥 is your daily streak and 👀 counts topics seen today. Both are stored on this device only.
- Works offline after one visit. On iPhone, add it to the Home Screen with Share → Add to
  Home Screen.
- Desktop: ↑/↓ change topic, ←/→ change card, Space reveals a quiz.

Plain HTML/CSS/JS with no build step. Content lives in `topics/*.json` and is listed in
`index.json`. See [ADD_TOPIC.md](ADD_TOPIC.md) for how to add a topic and
[CORRECTIONS.md](CORRECTIONS.md) for fact-check changes to the source notes.

Local preview: `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000.

Study aid only. It is not clinical guidance.
