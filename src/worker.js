// The site's Worker. Static files in public/ are served by Cloudflare before
// this runs; this only handles POST /api/subscribe, which saves an
// early-access email in the D1 database bound as `DB`. The table is created on first use, so there is no SQL to run by
// hand. Only the email, which form it came from and the time are stored.

const CREATE = `CREATE TABLE IF NOT EXISTS signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  source TEXT,
  created_at TEXT NOT NULL
)`;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function reply(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function subscribe(request, env) {
  // Only accept posts from this site's own pages.
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return reply({ ok: false, error: 'forbidden' }, 403);
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return reply({ ok: false, error: 'bad_request' }, 400);
  }
  if (!body || typeof body !== 'object') {
    return reply({ ok: false, error: 'bad_request' }, 400);
  }

  // Hidden field real people never fill in. Bots get a quiet "ok".
  if (body.company) {
    return reply({ ok: true });
  }

  const email = String(body.email || '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) {
    return reply({ ok: false, error: 'invalid_email' }, 400);
  }
  const source = String(body.source || '').slice(0, 40);

  if (!env.DB) {
    return reply({ ok: false, error: 'not_configured' }, 503);
  }

  try {
    await env.DB.batch([
      env.DB.prepare(CREATE),
      env.DB.prepare(
        'INSERT INTO signups (email, source, created_at) VALUES (?1, ?2, ?3) ON CONFLICT(email) DO NOTHING'
      ).bind(email, source, new Date().toISOString()),
    ]);
  } catch (e) {
    return reply({ ok: false, error: 'server_error' }, 500);
  }

  // Same answer whether the address is new or already on the list.
  return reply({ ok: true });
}


// Shared BetLab Card links: betlab.us/c/<player id> (Chef, 12 Dec 2026).
// Chats (iMessage, WhatsApp, X, Discord) read this page's tags to draw the
// link's preview: the player's own card picture, which the app makes and
// saves when they tap Share. People are sent straight on to the card in the
// app. If the app can't be asked, or the player has no picture yet, the
// preview is the BetLab picture.
const APP = 'https://app.betlab.us';
const CARD_ID = /^\/c\/([A-Za-z0-9_-]{6,64})\/?$/;

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function cardPreview(id, env) {
  if (!env.BASE44_APP_ID) return null;
  try {
    const res = await fetch(`${APP}/api/apps/${env.BASE44_APP_ID}/functions/sharePreview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: id }),
      cf: { cacheTtl: 300, cacheEverything: true },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const image = typeof data?.image === 'string' && /^https:\/\/[^\s"'<>]+$/.test(data.image) ? data.image : null;
    const name = typeof data?.name === 'string' ? data.name.slice(0, 64) : '';
    return { name, image };
  } catch (e) {
    return null;
  }
}

// The Founding Invitational's standings (betlab.us/invitational). The BetLab
// app works them out and publishes a snapshot (its friendLeagues function,
// action 'public'); this asks for the latest one and keeps the answer for 5
// minutes, so however many people watch, the app is asked about 12 times an
// hour. With INVITATIONAL_CODE (wrangler.jsonc) empty, the app is asked for the
// public tournament running now (else the next one, else the last), so making
// a tournament public in Admin is all it takes; a code pins the page to one
// tournament. While the app has no public tournament the page says the
// standings aren't open yet. If the app can't be reached, the last good answer
// is served for up to a day.
const INVITATIONAL_TTL = 300;
async function invitational(request, env, ctx) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=60, s-maxage=${INVITATIONAL_TTL}` };
  if (!env.BASE44_APP_ID) return new Response(JSON.stringify({ error: 'not_open' }), { status: 404, headers });
  const cache = caches.default;
  const code = env.INVITATIONAL_CODE || '';
  const freshKey = new Request('https://betlab.us/__inv/fresh/' + (code || '_current'));
  const lastKey = new Request('https://betlab.us/__inv/last/' + (code || '_current'));
  const hit = await cache.match(freshKey);
  if (hit) return hit;
  try {
    const res = await fetch(`${APP}/api/apps/${env.BASE44_APP_ID}/functions/friendLeagues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(code ? { action: 'public', code } : { action: 'public' }),
    });
    // No public tournament: not an outage, so don't fall back to an old answer.
    if (res.status === 404) return new Response(JSON.stringify({ error: 'not_open' }), { status: 404, headers });
    if (!res.ok) throw new Error('app answered ' + res.status);
    const data = await res.json();
    if (!data || !data.league || !Array.isArray(data.standings)) throw new Error('unexpected answer');
    const body = JSON.stringify(data);
    const save = Promise.all([
      cache.put(freshKey, new Response(body, { headers })),
      cache.put(lastKey, new Response(body, { headers: { ...headers, 'Cache-Control': 'public, max-age=86400' } })),
    ]);
    if (ctx && ctx.waitUntil) ctx.waitUntil(save); else await save;
    return new Response(body, { headers });
  } catch (e) {
    const last = await cache.match(lastKey);
    if (last) return new Response(last.body, { headers: { ...headers, 'Cache-Control': 'public, max-age=60' } });
    return new Response(JSON.stringify({ error: 'unavailable' }), { status: 503, headers: { ...headers, 'Cache-Control': 'no-store' } });
  }
}

async function cardPage(id, env) {
  const card = await cardPreview(id, env);
  const to = `${APP}/card/${id}`;
  const title = card?.name ? `${card.name}'s BetLab Card` : 'BetLab Card';
  const description = 'Can you out-pick them? Free picks on real games. No money, ever.';
  const image = card?.image || 'https://betlab.us/og.jpg';
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BetLab">
<meta property="og:url" content="https://betlab.us/c/${esc(id)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0; url=${esc(to)}">
<link rel="canonical" href="${esc(to)}">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#000;color:#f2f2f3;font:16px/1.5 system-ui,sans-serif}a{color:#f5b53a}</style>
</head>
<body><p><a href="${esc(to)}">Open the BetLab Card</a></p></body>
</html>`;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300' },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/invitational') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return reply({ ok: false, error: 'method_not_allowed' }, 405);
      return invitational(request, env, ctx);
    }
    if (url.pathname === '/api/subscribe') {
      if (request.method !== 'POST') {
        return reply({ ok: false, error: 'method_not_allowed' }, 405);
      }
      return subscribe(request, env);
    }
    // Once betlab.us points here, the app lives at app.betlab.us. Send www to
    // the bare domain, and send old app links (anything that is not a file of
    // this site) on to the app so shared links keep working.
    const card = CARD_ID.exec(url.pathname);
    if (card && (request.method === 'GET' || request.method === 'HEAD')) {
      return cardPage(card[1], env);
    }
    if (url.hostname === 'www.betlab.us') {
      return Response.redirect('https://betlab.us' + url.pathname + url.search, 301);
    }
    const page = await env.ASSETS.fetch(request);
    if (page.status === 404 && url.hostname === 'betlab.us') {
      return Response.redirect('https://app.betlab.us' + url.pathname + url.search, 302);
    }
    return page;
  },
};
