// betlab.us/invitational: the Founding Invitational's public page.
//
// Standings come from /api/invitational (src/worker.js), which asks the BetLab
// app for its latest PUBLISHED snapshot and keeps the answer for 5 minutes.
// Who the cappers are (bio, X handle, links, photo) comes from
// /inv-data/roster.json, a file in this repo that Chef approves line by line:
// nothing about a capper is shown unless it is written there, apart from the
// display name and the numbers in the standings.
(() => {
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  // A creator's link carries ?ref=<code>; keep it for the sign-up and app links.
  const REF = /^[a-z0-9_-]{2,32}$/i;
  let ref = params.get('ref');
  try {
    if (ref && REF.test(ref)) localStorage.setItem('betlab.ref', ref);
    else ref = localStorage.getItem('betlab.ref');
  } catch (_) { /* private mode */ }
  if (!ref || !REF.test(ref)) ref = null;

  const httpsUrl = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch (_) { return null; } };
  const handleOf = (h) => { const s = String(h || '').replace(/^@/, ''); return /^[A-Za-z0-9_]{1,15}$/.test(s) ? s : null; };
  const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayWords = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(d || '') ? `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8))}` : '');
  const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
  const etToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  const ago = (iso) => {
    const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (!Number.isFinite(mins)) return '';
    if (mins < 2) return 'just now';
    if (mins < 60) return `${mins} minutes ago`;
    const h = Math.round(mins / 60);
    return h < 24 ? `${h} hour${h === 1 ? '' : 's'} ago` : `${Math.round(h / 24)} days ago`;
  };

  function avatar(name, photo) {
    const wrap = el('span', 'avatar');
    const src = photo && (/^\/inv-data\/photos\/[A-Za-z0-9._-]+$/.test(photo) ? photo : httpsUrl(photo));
    if (src) { const img = el('img'); img.src = src; img.alt = ''; img.loading = 'lazy'; wrap.append(img); }
    else wrap.append(el('span', '', String(name || '?').trim().slice(0, 1).toUpperCase()));
    return wrap;
  }

  function joinLinks(launched) {
    for (const a of document.querySelectorAll('[data-join]')) {
      const base = launched ? 'https://app.betlab.us/' : '/#join';
      a.href = ref ? (launched ? `${base}?ref=${encodeURIComponent(ref)}` : `/?ref=${encodeURIComponent(ref)}#join`) : base;
      a.textContent = launched ? 'Play free' : 'Get early access';
    }
  }

  function hero(league, count, final) {
    const today = etToday();
    const total = daysBetween(league.starts_day, league.ends_day) + 1;
    let big = ''; let small = '';
    if (final) { big = 'Final'; small = 'standings are official'; }
    else if (today < league.starts_day) { const n = daysBetween(today, league.starts_day); big = n === 1 ? '1 day' : `${n} days`; small = 'until the first pick'; }
    else if (today > league.ends_day) { big = 'Closed'; small = 'last results coming in'; }
    else { big = `Day ${daysBetween(league.starts_day, today) + 1}`; small = `of ${total}`; }
    $('f-status').textContent = big; $('f-status-label').textContent = small;
    // Before the field is announced there is nobody to count: say how you get in.
    $('f-cappers').textContent = count > 0 ? String(count) : 'Invite';
    $('f-cappers-label').textContent = count > 0 ? (count === 1 ? 'capper' : 'cappers') : 'only';
    $('f-dates').textContent = `${dayWords(league.starts_day)} – ${dayWords(league.ends_day)}`;
    if (league.min_picks) $('r-min').textContent = String(league.min_picks);
  }

  function board(data, roster) {
    const rows = $('rows');
    rows.textContent = '';
    const min = Number(data.league?.min_picks) || 0;
    for (const r of data.standings) {
      const who = roster[r.user_id] || {};
      const li = el('li', `row${r.place === 1 && r.picks > 0 ? ' lead' : ''}${data.final && !r.qualified ? ' out' : ''}`);
      const pos = el('span', 'c-pos'); pos.append(el('b', '', String(r.place)));
      if (typeof r.move === 'number') pos.append(el('span', `move ${r.move > 0 ? 'up' : r.move < 0 ? 'down' : 'flat'}`, r.move > 0 ? `▲${r.move}` : r.move < 0 ? `▼${-r.move}` : '–'));
      const whoBox = el('span', 'c-who'); whoBox.append(avatar(r.name, who.photo));
      const text = el('span', 'who-text'); text.append(el('span', 'who-name', r.name));
      const h = handleOf(who.x); if (h) text.append(el('span', 'who-handle', `@${h}`));
      const picksWord = min && !r.qualified ? `${r.picks}/${min} picks` : `${r.picks} picks`;
      // A late entrant: the rules count their picks from the day they entered.
      const late = r.from_day ? ` · from ${dayWords(r.from_day)}` : '';
      text.append(el('span', 'who-sub', `${r.wins}-${r.losses} · ${picksWord}${late}`));
      whoBox.append(text);
      const form = el('span', 'c-form'); form.setAttribute('aria-label', `Last ${r.form?.length || 0}: ${(r.form || []).join(' ')}`);
      for (const f of (r.form || []).slice(0, 5).reverse()) form.append(el('i', `dot ${f === 'W' ? 'w' : f === 'L' ? 'l' : ''}`));
      const picks = el('span', 'c-picks', String(r.picks)); if (min && !r.qualified) picks.append(el('small', '', `/${min}`));
      li.append(pos, whoBox, form, el('span', 'c-rec', `${r.wins}-${r.losses}`), picks, el('span', `c-pts ${r.score < 0 ? 'neg' : 'pos'}`, signed(r.score)));
      rows.append(li);
    }
    $('board').hidden = data.standings.length === 0;
    const bits = [];
    if (data.updated_at) bits.push(`${data.final ? 'Final standings, certified' : 'Updated'} ${ago(data.updated_at)}`);
    if (data.counted_through && !data.final) bits.push(`results through ${dayWords(data.counted_through)}`);
    $('updated').textContent = bits.length ? `${bits.join(' · ')}.` : 'Standings appear when the first picks settle.';
    // The organiser's rulings, each with its reason (rules: a pick made at an
    // obvious price error can be left out, and the reason is listed here).
    const list = $('rulings');
    list.textContent = '';
    for (const x of Array.isArray(data.rulings) ? data.rulings : []) {
      list.append(el('li', '', `${x.name}: "${x.pick}"${x.day ? ` (${dayWords(x.day)})` : ''} was left out. ${x.reason}`));
    }
    $('rulings-box').hidden = list.children.length === 0;
    if (min && !data.final && data.standings.length) { $('board-note').hidden = false; $('board-note').textContent = `A capper needs ${min} settled picks to place in the final standings. Open picks are never shown.`; }
  }

  function cards(data, roster) {
    const box = $('roster');
    box.textContent = '';
    const byId = new Map(data.standings.map((r) => [r.user_id, r]));
    const ids = [...data.standings.map((r) => r.user_id), ...Object.keys(roster).filter((id) => !byId.has(id))];
    for (const id of ids) {
      const who = roster[id] || {}; const r = byId.get(id);
      const name = r?.name || who.name; if (!name) continue;
      const card = el('article', 'card');
      const top = el('div', 'card-top'); top.append(avatar(name, who.photo));
      const t = el('div', 'who-text'); t.append(el('h3', '', name));
      const h = handleOf(who.x);
      if (h) { const a = el('a', 'who-handle', `@${h}`); a.href = `https://x.com/${h}`; a.rel = 'noopener nofollow'; a.target = '_blank'; t.append(a); }
      top.append(t); card.append(top);
      if (who.bio) card.append(el('p', '', String(who.bio).slice(0, 220)));
      if (Array.isArray(who.sports) && who.sports.length) { const chips = el('div', 'chips'); for (const s of who.sports.slice(0, 5)) chips.append(el('span', 'chip', String(s).slice(0, 16))); card.append(chips); }
      const stats = el('div', 'card-stats');
      const stat = (v, l) => { const d = el('div'); d.append(el('b', '', v), el('span', '', l)); return d; };
      stats.append(stat(r ? `#${r.place}` : '–', 'Place'), stat(r ? signed(r.score) : '–', 'Points'), stat(r?.tier || '–', 'BetLab rank'));
      card.append(stats);
      const links = el('div', 'card-links');
      if (/^[A-Za-z0-9_-]{6,64}$/.test(id)) { const a = el('a', '', 'BetLab card'); a.href = `/c/${id}`; links.append(a); }
      for (const l of (Array.isArray(who.links) ? who.links : []).slice(0, 3)) {
        const u = httpsUrl(l?.url); if (!u || !l?.label) continue;
        const a = el('a', '', String(l.label).slice(0, 24)); a.href = u; a.rel = 'noopener nofollow'; a.target = '_blank'; links.append(a);
      }
      if (links.children.length) card.append(links);
      box.append(card);
    }
  }

  function updates(list) {
    if (!Array.isArray(list) || !list.length) return;
    const box = $('update-list');
    for (const u of list.slice(0, 12)) {
      const a = el('article', 'update');
      a.append(el('time', '', dayWords(u.date)), el('h3', '', String(u.title || '')), el('p', '', String(u.text || '')));
      const link = httpsUrl(u.url);
      if (link) { const p = el('p'); const l = el('a', '', u.link_label || 'Read more'); l.href = link; l.rel = 'noopener'; l.target = '_blank'; p.append(l); a.append(p); }
      box.append(a);
    }
    $('updates').hidden = false;
  }

  const getJson = (url) => fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));

  async function start() {
    const info = await getJson('/inv-data/roster.json').catch(() => ({}));
    const roster = info.cappers || {};
    joinLinks(info.launched === true);
    updates(info.updates);
    try {
      const data = await getJson('/api/invitational');
      if (!data || !data.league || !Array.isArray(data.standings)) throw new Error('shape');
      hero(data.league, Math.max(data.standings.length, Object.keys(roster).length), data.final === true);
      board(data, roster);
      cards(data, roster);
    } catch (_) {
      $('updated').textContent = info.starts_day ? 'Standings open when the tournament starts.' : 'The standings are taking a moment. Check back shortly.';
      if (info.starts_day && info.ends_day) hero({ starts_day: info.starts_day, ends_day: info.ends_day }, Object.keys(roster).length, false);
      cards({ standings: [] }, roster);
    }
  }
  start();
})();
