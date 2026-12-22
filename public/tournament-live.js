// Following a tournament: which cappers this browser follows, what changed since
// its last visit, the place-by-day chart and the try-a-pick calculator.
//
// Nothing here is tied to one event: everything is keyed by the tournament's
// code and takes the standings the board already shows. Follows and the last
// visit are kept in this browser only (localStorage); nothing is sent anywhere.
(() => {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const round1 = (x) => Math.round((Number(x) || 0) * 10) / 10;
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; } },
  };

  // ---- following ----------------------------------------------------------
  const FOLLOW = 'betlab.follow';
  let follows = new Set((Array.isArray(store.get(FOLLOW)) ? store.get(FOLLOW) : []).filter((x) => typeof x === 'string'));
  const listeners = [];
  const isFollowed = (id) => follows.has(id);
  function paintStar(b) {
    const on = isFollowed(b.dataset.follow);
    b.setAttribute('aria-pressed', String(on));
    if (b.dataset.words) b.querySelector('.star-word').textContent = on ? 'Following' : 'Follow';
  }
  function changed() {
    for (const b of document.querySelectorAll('[data-follow]')) paintStar(b);
    for (const fn of listeners) fn();
  }
  function toggle(id) {
    if (follows.has(id)) follows.delete(id); else follows.add(id);
    store.set(FOLLOW, [...follows].slice(-200));
    changed();
  }
  // Another tab changed the list.
  window.addEventListener('storage', (e) => {
    if (e.key !== FOLLOW) return;
    const list = store.get(FOLLOW); follows = new Set(Array.isArray(list) ? list : []);
    changed();
  });
  // `words` adds the word Follow beside the star.
  function star(id, name, words) {
    const b = el('button', words ? 'btn ghost star-btn' : 'star'); b.type = 'button'; b.dataset.follow = id;
    b.setAttribute('aria-label', `Follow ${name}`);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', 'M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z');
    svg.append(p); b.append(svg);
    if (words) { b.dataset.words = '1'; b.append(el('span', 'star-word')); }
    b.addEventListener('click', () => toggle(id));
    paintStar(b);
    return b;
  }

  // ---- since the last visit -------------------------------------------------
  // `now` is what this visit has seen, `base` what the visit before it saw.
  // Coming back within half an hour is the same visit, so a refresh doesn't
  // wipe the changes someone was reading.
  const SAME_VISIT_MS = 30 * 60000;
  let baseline;
  function visit(code, rows) {
    const key = `betlab.seen.${code}`;
    const seen = store.get(key) || {};
    if (baseline === undefined) {
      const back = seen.now && !(Date.now() - seen.now.at < SAME_VISIT_MS);
      baseline = (back ? seen.now : seen.base) || null;
    }
    const now = { at: Date.now(), rows: Object.fromEntries(rows.map((r) => [r.user_id, [r.place, r.score, r.wins, r.losses]])) };
    store.set(key, { now, base: baseline });
    return baseline;
  }
  // What changed for one capper since `base`, or null with nothing to compare.
  function since(base, r) {
    const was = base?.rows?.[r.user_id];
    if (!Array.isArray(was)) return null;
    return { up: was[0] - r.place, points: round1(r.score - was[1]), wins: r.wins - was[2], losses: r.losses - was[3] };
  }
  const leaders = (rows) => rows.filter((r) => r.place === 1 && r.picks > 0);
  // Someone new in first place, on their own.
  function newLeader(base, rows) {
    const top = leaders(rows);
    if (!base || top.length !== 1) return null;
    const was = base.rows?.[top[0].user_id];
    return Array.isArray(was) && was[0] !== 1 ? top[0] : null;
  }

  // ---- place by day ---------------------------------------------------------
  // points: [{ label, place, score }], oldest first. One line, first place on
  // top. Hover, touch or the arrow keys read out a day.
  function chart(box, points, field, words) {
    const ns = 'http://www.w3.org/2000/svg';
    const s = (tag, attrs, text) => { const n = document.createElementNS(ns, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; };
    let at = -1;
    function draw() {
      const W = Math.max(260, box.clientWidth); const H = 230; const L = 44; const R = 52; const T = 18; const B = 32;
      const low = Math.min(Math.max(field, 2), Math.max(5, ...points.map((p) => p.place + 1)));
      const x = (i) => L + (points.length === 1 ? 0.5 : i / (points.length - 1)) * (W - L - R);
      const y = (place) => T + ((place - 1) / (low - 1)) * (H - T - B);
      box.textContent = '';
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', tabindex: '0' });
      svg.setAttribute('aria-label', `Place by day. ${points.map((p) => `${p.label}: ${words(p.place)}`).join(', ')}.`);
      for (const t of [...new Set([1, Math.round((1 + low) / 2), low])]) {
        svg.append(s('line', { x1: L, x2: W - R, y1: y(t), y2: y(t), class: 'ch-grid' }), s('text', { x: L - 10, y: y(t) + 4, 'text-anchor': 'end', class: 'ch-text' }, words(t)));
      }
      const last = points.length - 1;
      svg.append(s('text', { x: x(0), y: H - 8, 'text-anchor': 'start', class: 'ch-text' }, points[0].label), s('text', { x: x(last), y: H - 8, 'text-anchor': 'end', class: 'ch-text' }, points[last].label));
      const cross = s('line', { y1: T, y2: H - B, class: 'ch-cross', visibility: 'hidden' });
      svg.append(cross, s('polyline', { points: points.map((p, i) => `${x(i)},${y(p.place)}`).join(' '), class: 'ch-line' }));
      svg.append(s('circle', { cx: x(last), cy: y(points[last].place), r: 5, class: 'ch-dot' }), s('text', { x: x(last) + 12, y: y(points[last].place) + 5, class: 'ch-end' }, words(points[last].place)));
      const dot = s('circle', { r: 5, class: 'ch-dot', visibility: 'hidden' }); svg.append(dot);
      const tip = el('div', 'ch-tip'); tip.hidden = true;
      const show = (i) => {
        at = i; const on = i >= 0; tip.hidden = !on;
        for (const n of [cross, dot]) n.setAttribute('visibility', on ? 'visible' : 'hidden');
        if (!on) return;
        const p = points[i]; cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(p.place));
        tip.textContent = ''; tip.append(el('b', '', words(p.place)), el('span', '', `${p.label} · ${p.score > 0 ? '+' : p.score < 0 ? '−' : ''}${Math.abs(p.score)} points`));
        tip.style.left = `${Math.min(Math.max(x(i) - tip.offsetWidth / 2, 0), W - tip.offsetWidth)}px`;
        tip.style.top = `${y(p.place) > H / 2 ? 0 : H - B - tip.offsetHeight}px`;
      };
      const near = (e) => { const px = e.clientX - svg.getBoundingClientRect().left; show(Math.max(0, Math.min(last, Math.round(((px - L) / (W - L - R)) * last)))); };
      svg.addEventListener('pointermove', near); svg.addEventListener('pointerdown', near);
      svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(-1); });
      svg.addEventListener('focus', () => { if (at < 0) show(last); }); svg.addEventListener('blur', () => show(-1));
      svg.addEventListener('keydown', (e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return;
        e.preventDefault(); show(Math.max(0, Math.min(last, (at < 0 ? last : at) + step)));
      });
      box.append(svg, tip);
    }
    draw();
    let width = box.clientWidth;
    new ResizeObserver(() => { if (box.clientWidth !== width) { width = box.clientWidth; at = -1; draw(); } }).observe(box);
  }

  // ---- try a pick -------------------------------------------------------------
  // The tournament's own formula (betlab-v1 shared/duels.js duelPoints): 100 x
  // (result - chance), with anything longer than +900 scored as +900.
  const ODDS = [-400, -300, -250, -200, -175, -150, -130, -110, 100, 110, 120, 130, 150, 175, 200, 250, 300, 400, 500, 600, 900, 1500];
  function pickPoints(odds) {
    const raw = odds < 0 ? -odds / (-odds + 100) : 100 / (odds + 100);
    const chance = Math.max(raw, 0.1);
    return { chance: raw, win: round1(100 * (1 - chance)), loss: round1(-100 * chance), capped: raw < 0.1 };
  }
  function tryPick(box) {
    const slider = box.querySelector('input'); const q = (c) => box.querySelector(c);
    slider.max = String(ODDS.length - 1);
    const paint = () => {
      const odds = ODDS[Number(slider.value)]; const p = pickPoints(odds); const pct = Math.round(p.chance * 100);
      const name = odds > 0 ? `+${odds}` : `−${-odds}`;
      q('.try-odds').textContent = name; slider.setAttribute('aria-valuetext', `Odds ${name}`);
      q('.try-win').textContent = `+${p.win}`; q('.try-loss').textContent = `−${-p.loss}`;
      q('.try-note').textContent = p.capped ? 'Anything longer than +900 scores as +900.' : `The odds give it a ${pct}% chance. Win more than ${pct} in 100 picks like this and you climb.`;
      slider.style.setProperty('--at', `${(Number(slider.value) / (ODDS.length - 1)) * 100}%`);
    };
    slider.addEventListener('input', paint); paint(); box.hidden = false;
  }

  // A capper's own page. The last six characters of their id find them, so the
  // link keeps working if they change their name.
  const pathOf = (r) => { const slug = String(r.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30); return `/invitational/${slug ? `${slug}-` : ''}${String(r.user_id).slice(-6)}`; };

  window.TournamentLive = { star, isFollowed, onFollow: (fn) => listeners.push(fn), visit, since, newLeader, chart, pickPoints, tryPick, pathOf, round1 };
})();
