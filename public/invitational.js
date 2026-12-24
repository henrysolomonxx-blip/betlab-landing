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
  // Everyone starts a tournament with the same points (the app sends
  // `start_points`) and picks add or take away, so a score reads as a plain
  // number: 2,640. A board without starting points was scored from zero: +140.
  let startPts = 0;
  const pts = (n) => (startPts ? Math.round(n).toLocaleString('en-US') : signed(n));
  // No settled pick yet: nothing to show, rather than the starting points,
  // which could be the highest number on the board.
  const scoreOf = (r) => (startPts && !r.picks ? '–' : pts(r.score));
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

  // Tournament badges (public/tournament-badges.js): their own set, separate from
  // the Ladder's rank badges. If that file fails to load the page keeps working
  // with initials, as before.
  const TB = window.TournamentBadge || null;
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  function badgeStill(design, size, label) {
    const img = el('img', 'tbadge'); img.src = TB.still(design, Math.round(size * DPR)); img.width = size; img.height = size;
    img.alt = label === '' ? '' : TB.NAMES[design]; img.decoding = 'async';
    return img;
  }
  const TL = window.TournamentLive || null;
  const capperLink = (cls, r) => { if (!TL || !r) return el('span', cls, r?.name); const a = el('a', cls, r.name); a.href = TL.pathOf(r); return a; };
  const ordinal = (n) => { const t = n % 100; return `${n}${t > 10 && t < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`; };

  // The top three, second and third either side of first. It needs three cappers
  // with a settled pick; once certified, only cappers who qualified stand on it.
  let stopPodium = [];
  function podium(data, roster) {
    const box = $('podium');
    for (const stop of stopPodium) stop();
    stopPodium = []; box.textContent = '';
    const final = data.final === true;
    const top = data.standings.filter((r) => r.picks > 0 && (!final || r.qualified)).slice(0, 3);
    box.hidden = !TB || top.length < (final ? 1 : 3);
    $('podium-note').hidden = box.hidden || final;
    if (box.hidden) return;
    // Sharing first place means the same badge at the same size.
    const level = top.length > 1 && top[0].place === top[1].place;
    box.className = `podium n${top.length}${level ? ' level' : ''}`;
    // Read in order (first, second, third); CSS puts first in the middle.
    top.forEach((r, i) => {
      const who = roster[r.user_id] || {};
      const design = TB.designOf(r, final);
      const tied = data.standings.filter((x) => x.place === r.place && x.picks > 0).length > 1;
      const step = el('li', `step p${i + 1}${r.place === 1 ? ' first' : ''}`);
      const canvas = el('canvas', 'tbadge'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', TB.NAMES[design]);
      const size = i === 0 && !level ? 256 : 184;
      step.append(canvas, avatar(r.name, who.photo));
      const text = el('div', 'step-text');
      text.append(el('span', 'step-place', design === 'champion' ? 'Champion' : `${tied ? 'Tied ' : ''}${ordinal(r.place)}`), capperLink('step-name', r));
      const h = handleOf(who.x);
      if (h) { const a = el('a', 'who-handle', `@${h}`); a.href = `https://x.com/${h}`; a.rel = 'noopener nofollow'; a.target = '_blank'; text.append(a); }
      text.append(el('span', `step-pts${r.score < 0 ? ' neg' : ''}`, scoreOf(r)), el('span', 'step-rec', `${r.wins}-${r.losses}`));
      step.append(text); box.append(step);
      stopPodium.push(TB.live(canvas, design, Math.round(size * DPR)));
    });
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
    // Tour Cards are for the real event only. A practice run asks for fewer picks.
    $('tour-card').hidden = Number(league.min_picks) > 0 && Number(league.min_picks) < 40;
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
      const whoBox = el('span', 'c-who'); whoBox.append(TB ? badgeStill(TB.designOf(r, data.final === true), 58) : avatar(r.name, who.photo));
      const text = el('span', 'who-text'); text.append(capperLink('who-name', r));
      const h = handleOf(who.x); if (h) text.append(el('span', 'who-handle', `@${h}`));
      const picksWord = min && !r.qualified ? `${r.picks}/${min}` : `${r.picks} picks`;
      // A late entrant: the rules count their picks from the day they entered.
      const late = r.from_day ? ` · from ${dayWords(r.from_day)}` : '';
      text.append(el('span', 'who-sub', `${r.wins}-${r.losses} · ${picksWord}${late}`));
      whoBox.append(text);
      const form = el('span', 'c-form'); form.setAttribute('aria-label', `Last ${r.form?.length || 0}: ${(r.form || []).join(' ')}`);
      for (const f of (r.form || []).slice(0, 5).reverse()) form.append(el('i', `dot ${f === 'W' ? 'w' : f === 'L' ? 'l' : ''}`));
      const picks = el('span', 'c-picks', String(r.picks)); if (min && !r.qualified) picks.append(el('small', '', `/${min}`));
      li.append(pos, whoBox, form, el('span', 'c-rec', `${r.wins}-${r.losses}`), picks, el('span', `c-pts ${r.score < 0 ? 'neg' : 'pos'}`, scoreOf(r)));
      if (TL) li.append(TL.star(r.user_id, r.name));
      li.dataset.id = r.user_id; rows.append(li);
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
    if (min && !data.final && data.standings.length) { $('board-note').hidden = false; 
      // Qualified cappers rank above the rest, so the first to reach the minimum
      // can pass someone with more points. Say so on the days it can be seen.
      const mixed = data.standings.some((r) => r.qualified) && data.standings.some((r) => !r.qualified && r.picks > 0);
      $('board-note').textContent = `A capper needs ${min} settled picks to place in the final standings.${mixed ? ` Cappers who have reached ${min} rank first.` : ''} Open picks are never shown.`; }
  }

  function cards(data, roster) {
    const box = $('roster');
    box.textContent = '';
    const byId = new Map(data.standings.map((r) => [r.user_id, r]));
    const ids = [...data.standings.map((r) => r.user_id), ...Object.keys(roster).filter((id) => !byId.has(id))];
    for (const id of ids) {
      const who = roster[id] || {}; const r = byId.get(id);
      const name = r?.name || who.name; if (!name) continue;
      const card = el('article', 'card invited');
      const seal = el('div', 'seal'); seal.append(el('span', '', 'Invited capper'), el('span', '', `Field of ${ids.length}`)); card.append(seal);
      const top = el('div', 'card-top'); top.append(who.photo || !TB ? avatar(name, who.photo) : badgeStill('capper', 92));
      const t = el('div', 'who-text'); const h3 = el('h3'); h3.append(r ? capperLink('', r) : name); t.append(h3);
      const h = handleOf(who.x);
      if (h) { const a = el('a', 'who-handle', `@${h}`); a.href = `https://x.com/${h}`; a.rel = 'noopener nofollow'; a.target = '_blank'; t.append(a); }
      top.append(t); card.append(top);
      if (who.bio) card.append(el('p', '', String(who.bio).slice(0, 220)));
      if (Array.isArray(who.sports) && who.sports.length) { const chips = el('div', 'chips'); for (const s of who.sports.slice(0, 5)) chips.append(el('span', 'chip', String(s).slice(0, 16))); card.append(chips); }
      const stats = el('div', 'card-stats');
      const stat = (v, l) => { const d = el('div'); d.append(el('b', '', v), el('span', '', l)); return d; };
      stats.append(stat(r ? `#${r.place}` : '–', 'Place'), stat(r ? scoreOf(r) : '–', 'Points'), stat(r?.tier || '–', 'BetLab rank'));
      card.append(stats);
      const links = el('div', 'card-links');
      if (/^[A-Za-z0-9_-]{6,64}$/.test(id)) { const a = el('a', '', 'BetLab card'); a.href = `/c/${id}`; links.append(a); }
      for (const l of (Array.isArray(who.links) ? who.links : []).slice(0, 3)) {
        const u = httpsUrl(l?.url); if (!u || !l?.label) continue;
        const a = el('a', '', String(l.label).slice(0, 24)); a.href = u; a.rel = 'noopener nofollow'; a.target = '_blank'; links.append(a);
      }
      if (r) {
        const sx = el('a', 'share-link', 'Post on X'); sx.href = xIntent(capperText(r, who, data, ids.length)); sx.target = '_blank'; sx.rel = 'noopener'; links.append(sx);
        const sp = el('button', 'share-link', 'Save card'); sp.type = 'button'; sp.addEventListener('click', () => savePicture(capperPicture(r, who, data, ids.length), `betlab-invitational-${String(name).replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()}.png`, sp)); links.append(sp);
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


  // ---- sharing ------------------------------------------------------------
  // One tap to post the board: a ready-written X post, the whole board as a
  // thread to paste, and a picture drawn here in the browser (nothing is
  // uploaded anywhere). Only what the board already shows is ever shared.
  const PAGE = 'https://betlab.us/invitational';
  const xIntent = (text) => `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
  const tagOf = (r, who) => { const h = handleOf(who && who.x); return h ? `@${h}` : r.name; };
  function stage(data) {
    const l = data.league; const today = etToday();
    if (data.final) return 'Final standings';
    if (today < l.starts_day) return `Starts ${dayWords(l.starts_day)}`;
    if (today > l.ends_day) return 'Last results coming in';
    return `Day ${daysBetween(l.starts_day, today) + 1} of ${daysBetween(l.starts_day, l.ends_day) + 1}`;
  }
  const line = (r, roster) => `${r.place}. ${tagOf(r, roster[r.user_id])} ${scoreOf(r)} (${r.wins}-${r.losses})`;
  function boardText(data, roster) {
    // X counts any link as 23 characters; keep the post inside 280.
    const build = (n) => `The BetLab Founding Invitational\n${stage(data)}\n\n${data.standings.slice(0, n).map((r) => line(r, roster)).join('\n')}\n\nEvery pick scored against the odds, in public.\n${PAGE}`;
    let n = Math.min(5, data.standings.length);
    while (n > 1 && build(n).length - PAGE.length + 23 > 280) n -= 1;
    return build(n);
  }
  function threadText(data, roster) {
    const posts = [boardText(data, roster).replace(`\n${PAGE}`, '\nFull board below.')];
    const rest = data.standings.slice(5);
    for (let i = 0; i < rest.length; i += 8) posts.push(rest.slice(i, i + 8).map((r) => line(r, roster)).join('\n'));
    posts.push(`Invited cappers. Every pick scored against the odds: beat the price and you climb, miss and it costs you. No entry fee, no money on the line.\n\nLive board and rules: ${PAGE}`);
    return posts.map((p, i) => `${i + 1}/${posts.length}\n${p}`).join('\n\n— — —\n\n');
  }
  function capperText(r, who, data, field) {
    return `${tagOf(r, who)} is #${r.place} of ${field} in the BetLab Founding Invitational.\n\n${r.wins}-${r.losses} · ${scoreOf(r)} points · ${stage(data)}\n\nInvite only. Every pick scored against the odds, in public.\n${TL ? `https://betlab.us${TL.pathOf(r)}` : PAGE}`;
  }

  // The pictures: 1200 x 675, the size X shows without cropping.
  const HEAD = "'Barlow Condensed', 'Arial Narrow', sans-serif"; const MONO = "'JetBrains Mono', monospace"; const BODY = "'Barlow', sans-serif";
  function canvasBase(kicker) {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 675; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 1200, 675);
    const glow = g.createRadialGradient(1050, 0, 0, 1050, 0, 760); glow.addColorStop(0, 'rgba(245,166,35,0.26)'); glow.addColorStop(1, 'rgba(245,166,35,0)');
    g.fillStyle = glow; g.fillRect(0, 0, 1200, 675);
    g.strokeStyle = '#5a4212'; g.lineWidth = 2; g.strokeRect(18, 18, 1164, 639);
    g.strokeStyle = '#f5a623'; g.lineWidth = 4; const k = 34;
    for (const [x, y, dx, dy] of [[18, 18, 1, 1], [1182, 18, -1, 1], [18, 657, 1, -1], [1182, 657, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * k, y); g.lineTo(x, y); g.lineTo(x, y + dy * k); g.stroke(); }
    g.textBaseline = 'alphabetic'; g.fillStyle = '#f5b53a'; g.font = `700 26px ${HEAD}`; spaced(g, kicker.toUpperCase(), 56, 76, 4);
    g.fillStyle = '#f2f2f3'; g.font = `700 30px ${HEAD}`; g.textAlign = 'right'; g.fillText('BET', 1104, 76); g.fillStyle = '#f5b53a'; g.textAlign = 'left'; g.fillText('LAB', 1106, 76);
    g.fillStyle = '#a3a3ad'; g.font = `500 20px ${MONO}`; g.fillText('betlab.us/invitational', 56, 628);
    g.textAlign = 'right'; g.fillText('INVITE ONLY · EVERY PICK IN PUBLIC', 1144, 628); g.textAlign = 'left';
    return [c, g];
  }
  function spaced(g, text, x, y, gap) { for (const ch of text) { g.fillText(ch, x, y); x += g.measureText(ch).width + gap; } return x; }
  function fit(g, text, max) { let t = String(text); while (t.length > 1 && g.measureText(t).width > max) t = `${t.slice(0, -2)}…`; return t; }
  function boardPicture(data, roster) {
    const [c, g] = canvasBase('The BetLab Founding Invitational');
    g.fillStyle = '#f2f2f3'; g.font = `700 72px ${HEAD}`; g.fillText(stage(data).toUpperCase(), 56, 156);
    const rows = data.standings.slice(0, 7); const top = 196; const h = 54;
    rows.forEach((r, i) => {
      const y = top + i * h; const lead = i === 0 && r.picks > 0;
      if (lead) { const band = g.createLinearGradient(56, 0, 760, 0); band.addColorStop(0, 'rgba(245,166,35,0.22)'); band.addColorStop(1, 'rgba(245,166,35,0)'); g.fillStyle = band; g.fillRect(56, y, 1088, h - 6); }
      g.fillStyle = '#1c1c20'; g.fillRect(56, y + h - 6, 1088, 1);
      g.fillStyle = lead ? '#f5b53a' : '#f2f2f3'; g.font = `700 38px ${HEAD}`; g.fillText(String(r.place), 72, y + 36);
      g.fillStyle = '#f2f2f3'; g.font = `700 34px ${HEAD}`; g.fillText(fit(g, tagOf(r, roster[r.user_id]).toUpperCase(), 600), 136, y + 35);
      g.textAlign = 'right'; g.fillStyle = '#c9c9d1'; g.font = `500 22px ${MONO}`; g.fillText(`${r.wins}-${r.losses}`, 940, y + 33);
      g.fillStyle = lead ? '#f5b53a' : r.score < 0 ? '#a3a3ad' : '#f2f2f3'; g.font = `700 30px ${MONO}`; g.fillText(scoreOf(r), 1128, y + 35); g.textAlign = 'left';
    });
    if (data.standings.length > rows.length) { g.fillStyle = '#a3a3ad'; g.font = `500 20px ${BODY}`; g.fillText(`and ${data.standings.length - rows.length} more on the full board`, 72, top + rows.length * h + 24); }
    return c;
  }
  function capperPicture(r, who, data, field) {
    const [c, g] = canvasBase('Selected · The BetLab Founding Invitational');
    g.fillStyle = '#a3a3ad'; g.font = `500 22px ${MONO}`; g.fillText(`INVITED CAPPER · FIELD OF ${field}`, 56, 172);
    g.fillStyle = '#f2f2f3'; let size = 150; do { g.font = `700 ${size}px ${HEAD}`; size -= 6; } while (g.measureText(String(r.name).toUpperCase()).width > 1080 && size > 60);
    g.fillText(String(r.name).toUpperCase(), 52, 310);
    const h = handleOf(who && who.x); if (h) { g.fillStyle = '#f5b53a'; g.font = `500 28px ${MONO}`; g.fillText(`@${h}`, 56, 358); }
    const cells = [[`#${r.place}`, 'PLACE'], [scoreOf(r), 'POINTS'], [`${r.wins}-${r.losses}`, 'RECORD'], [stage(data).replace(/^Day /, 'DAY ').toUpperCase(), 'THE INVITATIONAL']];
    cells.forEach(([v, l], i) => {
      const x = 56 + i * 272; g.strokeStyle = '#3a2a0c'; g.lineWidth = 1; g.strokeRect(x, 410, 256, 138);
      g.fillStyle = i === 0 ? '#f5b53a' : '#f2f2f3'; g.font = `700 ${i === 3 ? 40 : 60}px ${HEAD}`; g.fillText(fit(g, v, 224), x + 18, 488);
      g.fillStyle = '#a3a3ad'; g.font = `500 16px ${MONO}`; g.fillText(l, x + 18, 526);
    });
    return c;
  }
  async function savePicture(canvas, filename, button) {
    const said = (t) => { if (!button) return; const was = button.dataset.was || button.textContent; button.dataset.was = was; button.textContent = t; setTimeout(() => { button.textContent = was; }, 2200); };
    try {
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const file = new File([blob], filename, { type: 'image/png' });
      const phone = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      if (phone && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      said('Saved');
    } catch (e) { if (!e || e.name !== 'AbortError') said('Could not save'); }
  }
  const fontsReady = () => (document.fonts && document.fonts.load ? Promise.all([document.fonts.load(`700 40px ${HEAD}`), document.fonts.load(`700 20px ${MONO}`), document.fonts.load(`500 20px ${BODY}`)]).catch(() => {}) : Promise.resolve());
  function shareBar(data, roster) {
    if (!data.standings.length) return;
    fontsReady();
    $('share').hidden = false;
    $('share-x').href = xIntent(boardText(data, roster));
    $('share-thread').onclick = async () => {
      const said = $('share-said');
      try { await navigator.clipboard.writeText(threadText(data, roster)); said.textContent = 'Copied. Paste each part as its own post.'; }
      catch (_) { said.textContent = 'Copying is blocked here. Use Post on X instead.'; }
    };
    $('share-pic').onclick = async () => { await fontsReady(); savePicture(boardPicture(data, roster), 'betlab-invitational-standings.png', $('share-pic')); };
    window.__invShare = { boardText, threadText, capperText, boardPicture, capperPicture, data, roster };
  }

  const getJson = (url) => fetch(url, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));

  // Followed cappers at the top of the board, with what changed since this
  // browser's last visit. With nobody followed: the changes worth knowing.
  let base = null;
  function changeWords(d, leading) {
    const bits = [];
    if (d.up && !leading) bits.push(`${d.up > 0 ? 'up' : 'down'} ${Math.abs(d.up)}`);
    if (d.wins || d.losses) bits.push(`${Math.max(0, d.wins)}-${Math.max(0, d.losses)}`);
    if (d.points) bits.push(`${signed(d.points)} points`);
    return bits.join(' · ');
  }
  function watch(data) {
    const box = $('watch'); box.textContent = '';
    box.hidden = !TL || !data.standings.length; if (box.hidden) return;
    const mine = data.standings.filter((r) => TL.isFollowed(r.user_id));
    const gone = base ? ago(new Date(base.at).toISOString()) : '';
    const lead = TL.newLeader(base, data.standings);
    let rows = mine;
    if (!mine.length && base) {
      const best = data.standings.map((r) => [r, TL.since(base, r)?.points || 0]).sort((a, b) => b[1] - a[1])[0];
      rows = [...new Set([lead, best && best[1] > 0 ? best[0] : null].filter(Boolean))];
    }
    const head = el('div', 'watch-head'); head.append(el('b', '', mine.length ? 'Your cappers' : base ? 'Since your last visit' : 'Follow a capper'));
    if (base) head.append(el('span', '', mine.length ? `Changes since ${gone}` : gone));
    box.append(head);
    if (rows.length) {
      const list = el('ul');
      for (const r of rows) {
        const li = el('li'); const d = TL.since(base, r); const words = d ? changeWords(d, r === lead) : '';
        const text = el('span', 'watch-text'); text.append(capperLink('watch-name', r));
        text.append(el('span', 'watch-change', r === lead ? `New leader${words ? ` · ${words}` : ''}` : words || (d ? 'No change' : `${r.wins}-${r.losses}`)));
        li.append(el('b', 'watch-place', ordinal(r.place)), text, el('span', `watch-pts${r.score < 0 ? ' neg' : ''}`, scoreOf(r)), TL.star(r.user_id, r.name));
        list.append(li);
      }
      box.append(list);
    }
    if (mine.length && lead && !mine.includes(lead)) { const p = el('p', 'watch-note', 'New leader: '); p.append(capperLink('', lead)); box.append(p); }
    if (!mine.length) box.append(el('p', 'watch-note', `${base && !rows.length ? 'Nothing has changed. ' : ''}Tap a star to follow a capper and see what changed each time you come back.`));
  }

  // ---- one capper's page -----------------------------------------------------
  let stopBadge = null;
  function standing(r, data) {
    const min = Number(data.league.min_picks) || 0; const all = data.standings; const i = all.indexOf(r);
    const bits = [];
    if (min && !r.qualified) bits.push(data.final ? `Not qualified: ${r.picks} of ${min} picks settled.` : `${r.picks} of ${min} picks settled. ${min - r.picks} more to qualify.`);
    if (r.picks > 0 && !data.final) {
      const above = all[i - 1]; const below = all.slice(i + 1).find((x) => x.place > r.place && x.picks > 0);
      // Someone qualified can rank above a higher score, so only name a gap that is one.
      if (r.place > 1 && above && above.score > r.score && above.place < r.place) bits.push(`${TL.round1(above.score - r.score)} points behind ${above.name}.`);
      else if (r.place === 1 && below && r.score > below.score && all.filter((x) => x.place === 1).length === 1) bits.push(`${TL.round1(r.score - below.score)} points ahead of ${below.name}.`);
    }
    return bits.join(' ');
  }
  function capperPage(data, roster, days) {
    const key = location.pathname.replace(/\/$/, '').slice(-6);
    const r = data.standings.find((x) => String(x.user_id).slice(-6) === key);
    if (!r) { location.replace('/invitational'); return; }
    const who = roster[r.user_id] || {}; const field = data.standings.length;
    const top = $('capper-top'); if (stopBadge) { stopBadge(); stopBadge = null; } top.textContent = '';
    if (TB) {
      const design = TB.designOf(r, data.final === true);
      const canvas = el('canvas', 'tbadge'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', TB.NAMES[design]);
      top.append(canvas); stopBadge = TB.live(canvas, design, Math.round(300 * DPR));
    }
    const text = el('div', 'capper-text');
    text.append(el('div', 'eyebrow', 'Invited capper'), el('h1', '', r.name));
    const h = handleOf(who.x);
    if (h) { const a = el('a', 'who-handle', `@${h}`); a.href = `https://x.com/${h}`; a.rel = 'noopener nofollow'; a.target = '_blank'; text.append(a); }
    if (who.bio) text.append(el('p', 'soft', String(who.bio).slice(0, 220)));
    const facts = el('div', 'capper-facts');
    const fact = (v, l) => { const d = el('div'); d.append(el('b', '', v), el('span', '', l)); facts.append(d); return d; };
    fact(r.picks > 0 ? ordinal(r.place) : '–', `of ${field}`); fact(scoreOf(r), 'points'); fact(`${r.wins}-${r.losses}`, 'record');
    const form = fact('', 'last 5').firstChild; form.className = 'c-form';
    form.setAttribute('aria-label', (r.form || []).join(' ') || 'No results yet'); form.setAttribute('role', 'img');
    if (!(r.form || []).length) form.textContent = '–';
    for (const f of (r.form || []).slice(0, 5).reverse()) form.append(el('i', `dot ${f === 'W' ? 'w' : f === 'L' ? 'l' : ''}`));
    text.append(facts);
    const say = standing(r, data); if (say) text.append(el('p', 'capper-say', say));
    const d = base && TL.since(base, r); const words = d ? changeWords(d) : '';
    if (words) text.append(el('p', 'capper-since', `Since your last visit: ${words}`));
    const acts = el('div', 'capper-acts');
    acts.append(TL.star(r.user_id, r.name, true));
    const x = el('a', 'btn', 'Post on X'); x.href = xIntent(capperText(r, who, data, field)); x.target = '_blank'; x.rel = 'noopener'; acts.append(x);
    const pic = el('button', 'btn ghost', 'Save card'); pic.type = 'button';
    pic.addEventListener('click', async () => { await fontsReady(); savePicture(capperPicture(r, who, data, field), 'betlab-invitational-capper.png', pic); }); acts.append(pic);
    text.append(acts);
    const card = el('a', 'capper-card', 'See their BetLab card'); card.href = `/c/${r.user_id}`; text.append(card);
    top.append(text); top.hidden = false;
    document.title = `${r.name} · The BetLab Founding Invitational`;
    const bits = data.updated_at ? `${data.final ? 'Final standings, certified' : 'Updated'} ${ago(data.updated_at)}.` : '';
    $('updated').textContent = bits;

    // The saved days, then where they stand now.
    const today = etToday();
    const points = days.filter((x) => x.day < today && Array.isArray(x.rows?.[r.user_id])).map((x) => { const [place, score, w, l] = x.rows[r.user_id]; return { label: dayWords(x.day), place, score, w, l }; });
    if (r.picks > 0) points.push({ label: data.final ? 'Final' : 'Now', place: r.place, score: r.score, w: r.wins, l: r.losses });
    $('days').hidden = !points.length;
    const drawn = points.length > 1; $('chart').hidden = !drawn; $('chart-none').hidden = drawn; $('day-table').hidden = !drawn;
    if (drawn) {
      TL.chart($('chart'), points, field, ordinal, pts);
      const body = $('day-rows'); body.textContent = '';
      for (const p of [...points].reverse()) { const tr = el('tr'); for (const v of [p.label, ordinal(p.place), `${p.w}-${p.l}`, pts(p.score)]) tr.append(el('td', '', v)); body.append(tr); }
    }
    const i = data.standings.indexOf(r); const nav = $('capper-next'); nav.textContent = '';
    for (const [n, label] of [[data.standings[i - 1], 'Above'], [data.standings[i + 1], 'Below']]) {
      if (!n) continue;
      const a = el('a', 'near'); a.href = TL.pathOf(n); a.append(el('span', '', label), el('b', '', n.name), el('span', 'near-pts', scoreOf(n))); nav.append(a);
    }
    nav.hidden = !nav.children.length;
  }

  const onCapper = document.body.dataset.page === 'capper';
  async function start() {
    const info = await getJson('/inv-data/roster.json').catch(() => ({}));
    const roster = info.cappers || {};
    joinLinks(info.launched === true);
    if (!onCapper) { updates(info.updates); if (TL) TL.tryPick($('try')); }
    let data = null; let days = []; let shown = ''; let asked = 0;
    const draw = () => {
      if (TL && data.league.code) base = TL.visit(`${data.league.code}.${startPts}`, data.standings);
      if (onCapper) { capperPage(data, roster, days); return; }
      hero(data.league, Math.max(data.standings.length, Object.keys(roster).length), data.final === true);
      board(data, roster);
      if (shown === JSON.stringify([data.standings, data.final])) return;
      podium(data, roster);
      watch(data);
      cards(data, roster);
      shareBar(data, roster);
    };
    async function load() {
      asked = Date.now();
      const [next, past] = await Promise.all([getJson('/api/invitational'), onCapper ? getJson('/api/invitational/history').catch(() => ({})) : null]);
      if (!next || !next.league || !Array.isArray(next.standings)) throw new Error('shape');
      data = next; startPts = Number(data.league.start_points) || 0; if (past && Array.isArray(past.days)) days = past.days;
      const now = JSON.stringify([data.standings, data.final]);
      if (onCapper && shown === now) return;
      const was = slots(); draw(); if (shown) slide(was); shown = now;
    }
    try { await load(); } catch (_) {
      if (data) throw _;
      if (onCapper) { $('updated').textContent = 'The standings are taking a moment. Check back shortly.'; return; }
      $('updated').textContent = info.starts_day ? 'Standings open when the tournament starts.' : 'The standings are taking a moment. Check back shortly.';
      if (info.starts_day && info.ends_day) hero({ starts_day: info.starts_day, ends_day: info.ends_day }, Object.keys(roster).length, false);
      cards({ standings: [] }, roster);
      return;
    }
    if (TL && !onCapper) TL.onFollow(() => watch(data));
    // An open page keeps itself current: every 5 minutes, and on coming back to it.
    const again = () => { if (!document.hidden && Date.now() - asked > 290000 && !data.final) load().catch(() => {}); };
    setInterval(again, 60000); document.addEventListener('visibilitychange', again);
  }

  // When the board changes while someone is looking, rows slide to their new place.
  const slots = () => new Map([...document.querySelectorAll('#rows .row')].map((n) => [n.dataset.id, n.offsetTop]));
  function slide(was) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const n of document.querySelectorAll('#rows .row')) {
      const from = was.get(n.dataset.id); const by = from == null ? 0 : from - n.offsetTop;
      if (by) n.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }
  start();
})();
