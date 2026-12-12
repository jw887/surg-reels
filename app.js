/* Surg Reels — plain JS, no build step. */
(() => {
  'use strict';

  const STORE_KEY = 'surgreels:v1';
  const KICKER = {
    classification: 'Classification', numbers: 'Key numbers', pathophys: 'Pathophysiology',
    mnemonic: 'Mnemonic', trap: 'Exam trap', management: 'Management', quiz: 'Quiz'
  };

  const $ = (s, el = document) => el.querySelector(s);
  const feedEl = $('#feed');
  const state = {
    index: null, topics: new Map(), feed: 'all', spec: null, order: [],
    store: loadStore(), activeReel: null
  };

  /* ---------------- storage ---------------- */
  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY)) || {};
      return { saved: s.saved || [], completed: s.completed || [], seen: s.seen || {}, streak: s.streak || { count: 0, last: null } };
    } catch { return { saved: [], completed: [], seen: {}, streak: { count: 0, last: null } }; }
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.store)); } catch { /* private mode */ }
  }
  const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const yesterdayKey = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };

  function markSeen(id) {
    const today = dayKey();
    const st = state.store;
    // keep only the last 60 days of "seen" history
    for (const k of Object.keys(st.seen)) if (k < dayKey(new Date(Date.now() - 60 * 864e5))) delete st.seen[k];
    st.seen[today] = st.seen[today] || [];
    if (!st.seen[today].includes(id)) st.seen[today].push(id);
    if (st.streak.last !== today) {
      st.streak.count = st.streak.last === yesterdayKey() ? st.streak.count + 1 : 1;
      st.streak.last = today;
    }
    saveStore(); renderStats();
  }
  function renderStats() {
    const st = state.store, today = dayKey();
    const live = st.streak.last === today || st.streak.last === yesterdayKey();
    $('#streak').textContent = `🔥 ${live ? st.streak.count : 0}`;
    $('#today').textContent = `👀 ${(st.seen[today] || []).length}`;
    $('#streak').title = `Daily streak: ${live ? st.streak.count : 0} day(s)`;
    $('#today').title = `Topics seen today: ${(st.seen[today] || []).length}`;
  }

  /* ---------------- text helpers ---------------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const lines = s => String(s || '').split('\n').map(l => l.trim()).filter(Boolean);
  const split2 = l => { const i = l.indexOf('|'); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; };

  /* ---------------- card renderers ---------------- */
  function cardBody(c, topic) {
    const L = lines(c.body);
    switch (c.type) {
      case 'hook':
        return `<div class="emoji">${esc(c.emoji || '🩺')}</div>
          <h2>${esc(c.title || topic.title)}</h2>
          ${topic.subtitle ? `<div class="sub">${esc(topic.subtitle)}</div>` : ''}
          <p>${md(c.body)}</p>
          <div class="hint">Swipe ← for cards · ↑ for next topic</div>`;
      case 'classification':
        return `<h2>${esc(c.title)}</h2><table class="tbl">${L.map(l => {
          const [a, b] = split2(l); return `<tr><td>${md(a)}</td><td>${md(b)}</td></tr>`;
        }).join('')}</table>`;
      case 'numbers':
        return `<h2>${esc(c.title)}</h2><div class="nums">${L.map(l => {
          const [a, b] = split2(l); return `<div class="num"><b>${esc(a)}</b><span>${md(b)}</span></div>`;
        }).join('')}</div>`;
      case 'management':
        return `<h2>${esc(c.title)}</h2><ol class="steps">${L.map(l => `<li>${md(l)}</li>`).join('')}</ol>`;
      case 'mnemonic':
        return `<h2>${esc(c.title)}</h2><ul class="mn">${L.map(l => {
          const m = l.match(/^(\S+)\s+[—-]\s+(.*)$/);
          return m ? `<li><span style="color:var(--spec);font-weight:900">${esc(m[1])}</span> — ${md(m[2])}</li>` : `<li>${md(l)}</li>`;
        }).join('')}</ul>`;
      case 'trap':
        return `<h2>${esc(c.title)}</h2>${L.map(l => {
          if (l.startsWith('✗')) return `<p class="bad">${md(l)}</p>`;
          if (l.startsWith('✓')) return `<p class="good">${md(l)}</p>`;
          return `<p class="q">${md(l)}</p>`;
        }).join('')}`;
      case 'quiz':
        return `<h2>${esc(c.title || 'Quick quiz')}</h2>
          <div class="qbox">${md(c.body)}</div>
          <button class="reveal-btn" data-reveal>Tap to reveal</button>
          <div class="answer" hidden>${md(c.reveal || '')}</div>`;
      default: { // pathophys and anything else
        const main = L.filter(l => !l.startsWith('💡'));
        const an = L.filter(l => l.startsWith('💡'));
        const list = main.length > 1 ? `<ul>${main.map(l => `<li>${md(l)}</li>`).join('')}</ul>` : `<p>${md(main[0] || '')}</p>`;
        return `<h2>${esc(c.title)}</h2>${list}${an.map(a => `<p class="analogy">${md(a)}</p>`).join('')}`;
      }
    }
  }

  function renderCard(c, i, topic) {
    const kicker = c.type !== 'hook' ? `<div class="kicker">${esc(KICKER[c.type] || c.type)}</div>` : '';
    const flag = c.flag ? `<button class="flag" data-flag="${i}">⚠️ Check note</button>` : '';
    return `<section class="card ${esc(c.type)}" data-i="${i}" aria-label="Card ${i + 1} of ${topic.cards.length}">
      <div class="card-inner">${kicker}${cardBody(c, topic)}${flag}</div></section>`;
  }

  function specOf(t) {
    const s = state.index.specialties[t.specialty] || { label: t.specialty, color: '#94a3b8' };
    return s;
  }

  function renderReel(t) {
    const spec = specOf(t);
    const saved = state.store.saved.includes(t.id);
    const done = state.store.completed.includes(t.id);
    const el = document.createElement('article');
    el.className = 'reel';
    el.dataset.id = t.id;
    el.style.setProperty('--spec', spec.color);
    el.innerHTML = `
      <div class="track">${t.cards.map((c, i) => renderCard(c, i, t)).join('')}</div>
      <div class="actions">
        <button class="act" data-save aria-pressed="${saved}" aria-label="Save for review">${saved ? '❤️' : '🤍'}</button>
        <button class="act" data-info aria-label="Sources and notes">ⓘ</button>
      </div>
      <div class="foot">
        <div class="meta"><span class="tag">${esc(spec.label)}</span>
          <span>#${t.id}${done ? ' · <span class="done-badge">✓ done</span>' : ''}</span></div>
        <div class="dots">${t.cards.map((c, i) => `<span class="dot${c.type === 'quiz' ? ' quizdot' : ''}${i === 0 ? ' on' : ''}"></span>`).join('')}</div>
        <div class="bar"><i></i></div>
      </div>`;
    el._topic = t;
    el._max = 0;
    wireReel(el);
    return el;
  }

  /* ---------------- reel behaviour ---------------- */
  function wireReel(el) {
    const t = el._topic, track = $('.track', el), dots = el.querySelectorAll('.dot'), bar = $('.bar i', el);
    const n = t.cards.length;
    const update = () => {
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      el._max = Math.max(el._max, i);
      bar.style.width = `${n > 1 ? (el._max / (n - 1)) * 100 : 100}%`;
      if (i === n - 1) completeTopic(el);
    };
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });

    el.addEventListener('click', e => {
      const r = e.target.closest('[data-reveal]');
      if (r) { r.hidden = true; r.nextElementSibling.hidden = false; return; }
      const f = e.target.closest('[data-flag]');
      if (f) { const c = t.cards[+f.dataset.flag]; openSheet(`<h3>⚠️ Fact-check note</h3><p>${esc(c.flag)}</p>`); return; }
      if (e.target.closest('[data-save]')) { toggleSave(el); return; }
      if (e.target.closest('[data-info]')) { openInfo(t); }
    });
    // double-tap anywhere on a card to like, like Reels
    let lastTap = 0;
    track.addEventListener('pointerup', e => {
      if (e.target.closest('button')) return;
      const now = Date.now();
      if (now - lastTap < 300 && !state.store.saved.includes(t.id)) toggleSave(el);
      lastTap = now;
    });
  }

  function completeTopic(el) {
    const id = el._topic.id;
    if (el._celebrated) return;
    el._celebrated = true;
    if (!state.store.completed.includes(id)) { state.store.completed.push(id); saveStore(); }
    const meta = $('.meta span:last-child', el);
    if (!meta.querySelector('.done-badge')) meta.insertAdjacentHTML('beforeend', ' · <span class="done-badge">✓ done</span>');
    confetti(getComputedStyle(el).getPropertyValue('--spec').trim());
    toast('Topic complete 🎉');
  }

  function toggleSave(el) {
    const id = el._topic.id, s = state.store.saved, btn = $('[data-save]', el);
    const i = s.indexOf(id);
    if (i >= 0) s.splice(i, 1); else s.push(id);
    saveStore();
    const on = i < 0;
    btn.setAttribute('aria-pressed', on); btn.textContent = on ? '❤️' : '🤍';
    btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse');
    toast(on ? 'Saved to Review' : 'Removed from Review');
  }

  function openInfo(t) {
    const flags = t.cards.filter(c => c.flag);
    openSheet(`<h3>${esc(t.title)}</h3>
      <p style="color:var(--muted)">Source note: ${esc(t.source_doc)}</p>
      ${flags.length ? `<h3>⚠️ Fact-check notes</h3><ul>${flags.map(c => `<li>${esc(c.flag)}</li>`).join('')}</ul>` : ''}
      <h3>References</h3><ol>${(t.references || []).map(r => `<li>${esc(r)}</li>`).join('')}</ol>`);
  }
  function openSheet(html) {
    const d = $('#sheet'); $('#sheet-body').innerHTML = html;
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') e.target.close(); });

  // Reset counters: streak, seen-today history and completed topics. Saved (❤️) topics are kept.
  $('#reset').addEventListener('click', () => {
    if (!confirm('Reset your streak, today\'s count and completed topics?\nSaved ❤️ topics are kept.')) return;
    Object.assign(state.store, { completed: [], seen: {}, streak: { count: 0, last: null } });
    saveStore(); renderStats();
    if (state.feed === 'foryou') renderFeed();
    else document.querySelectorAll('.done-badge').forEach(b => {
      const prev = b.previousSibling;
      if (prev && prev.nodeType === 3) prev.textContent = prev.textContent.replace(/ · $/, '');
      b.remove();
    });
    toast('Counters reset');
  });

  let toastT;
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1600);
  }

  /* ---------------- feed building ---------------- */
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function buildOrder() {
    let ids = state.index.topics.map(t => t.id).filter(id => state.topics.has(id));
    if (state.spec) ids = ids.filter(id => state.topics.get(id).specialty === state.spec);
    if (state.feed === 'review') ids = ids.filter(id => state.store.saved.includes(id));
    if (state.feed === 'foryou') {
      // unfinished topics first, each group shuffled
      const done = new Set(state.store.completed);
      ids = [...shuffle(ids.filter(i => !done.has(i))), ...shuffle(ids.filter(i => done.has(i)))];
    }
    return ids;
  }

  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting && e.intersectionRatio >= 0.6) {
        state.activeReel = e.target;
        markSeen(e.target._topic.id);
      }
    }
  }, { root: feedEl, threshold: [0.6] });

  function renderFeed() {
    io.disconnect();
    feedEl.innerHTML = '';
    state.order = buildOrder();
    const empty = $('#empty');
    if (!state.order.length) {
      empty.hidden = false;
      empty.textContent = state.feed === 'review'
        ? 'No saved topics yet. Tap 🤍 (or double-tap a card) to save one for review.'
        : 'No topics in this specialty yet.';
      return;
    }
    empty.hidden = true;
    const frag = document.createDocumentFragment();
    for (const id of state.order) frag.appendChild(renderReel(state.topics.get(id)));
    feedEl.appendChild(frag);
    feedEl.scrollTop = 0;
    feedEl.querySelectorAll('.reel').forEach(r => io.observe(r));
  }

  function renderChips() {
    const used = new Set([...state.topics.values()].map(t => t.specialty));
    const specs = Object.entries(state.index.specialties).filter(([k]) => used.has(k));
    $('#chips').innerHTML = `<button class="chip" data-spec="" aria-pressed="${!state.spec}" style="--c:#e5e7eb">All</button>` +
      specs.map(([k, s]) => `<button class="chip" data-spec="${esc(k)}" aria-pressed="${state.spec === k}" style="--c:${esc(s.color)}">${esc(s.label)}</button>`).join('');
  }

  $('#chips').addEventListener('click', e => {
    const b = e.target.closest('[data-spec]'); if (!b) return;
    state.spec = b.dataset.spec || null; renderChips(); renderFeed();
  });
  document.querySelector('.tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-feed]'); if (!b) return;
    state.feed = b.dataset.feed;
    document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
    renderFeed();
  });

  /* keyboard (desktop) */
  document.addEventListener('keydown', e => {
    if ($('#sheet').open) return;
    const h = feedEl.clientHeight;
    if (e.key === 'ArrowDown' || e.key === 'j') { feedEl.scrollBy({ top: h, behavior: 'smooth' }); e.preventDefault(); }
    if (e.key === 'ArrowUp' || e.key === 'k') { feedEl.scrollBy({ top: -h, behavior: 'smooth' }); e.preventDefault(); }
    const tr = state.activeReel && $('.track', state.activeReel);
    if (tr && e.key === 'ArrowRight') { tr.scrollBy({ left: tr.clientWidth, behavior: 'smooth' }); e.preventDefault(); }
    if (tr && e.key === 'ArrowLeft') { tr.scrollBy({ left: -tr.clientWidth, behavior: 'smooth' }); e.preventDefault(); }
    if (tr && (e.key === ' ' || e.key === 'Enter')) {
      const i = Math.round(tr.scrollLeft / tr.clientWidth);
      const btn = tr.children[i] && tr.children[i].querySelector('[data-reveal]:not([hidden])');
      if (btn) { btn.click(); e.preventDefault(); }
    }
  });

  /* ---------------- confetti ---------------- */
  function confetti(color) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('#confetti'), ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    const cols = [color || '#22d3ee', '#f5f7fb', '#facc15', '#f43f5e', '#4ade80'];
    const P = Array.from({ length: 140 }, () => ({
      x: innerWidth / 2, y: innerHeight * 0.45, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
      r: Math.random() * 6 + 4, c: cols[(Math.random() * cols.length) | 0], a: Math.random() * 6, va: (Math.random() - .5) * .4
    }));
    const t0 = performance.now();
    (function frame(now) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of P) {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
        ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
      }
      if (now - t0 < 2600) requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  /* ---------------- boot ---------------- */
  async function boot() {
    renderStats();
    try {
      state.index = await (await fetch('index.json', { cache: 'no-cache' })).json();
    } catch {
      $('#empty').hidden = false; $('#empty').textContent = 'Could not load topics. Connect once to download them.'; return;
    }
    const results = await Promise.allSettled(state.index.topics.map(t => fetch(`topics/${t.id}.json`).then(r => {
      if (!r.ok) throw new Error(r.status); return r.json();
    })));
    results.forEach(r => { if (r.status === 'fulfilled') state.topics.set(r.value.id, r.value); });
    renderChips();
    renderFeed();
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  boot();
})();
