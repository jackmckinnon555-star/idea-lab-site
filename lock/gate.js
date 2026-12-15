// The lock on the whole site. Every request passes through here before any page or file is served.
//
// The password is the SITE_PIN environment variable on the Netlify site (set by tools/deploy.mjs from
// the local .site-pin file; it is never written into the site itself). A correct password sets a
// cookie that lasts 30 days. The cookie is a keyed hash of the password, so changing the password
// signs every device out.
const COOKIE = 'il_s';
const DAYS = 30;
const enc = new TextEncoder();

async function mac(key, text) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text)));
  return [...sig].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const cookieOf = (request) => {
  for (const part of (request.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return '';
};
/** Only ever send someone back to a page on this site. */
const safeNext = (next) => (typeof next === 'string' && /^\/(?!\/)[^\\]*$/.test(next) ? next : '/');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function form(next, wrong, status) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Idea Lab</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f7f9;color:#14171c;font:15px/1.5 system-ui,sans-serif}form{background:#fff;border:1px solid #e2e6ec;border-radius:14px;padding:28px;width:min(340px,calc(100vw - 32px));box-sizing:border-box}h1{font-size:20px;margin:0 0 4px}p{margin:0 0 16px;color:#5b6573}input{width:100%;box-sizing:border-box;font:inherit;padding:10px 12px;border:1px solid #c9d0da;border-radius:8px}button{margin-top:12px;width:100%;font:600 15px system-ui,sans-serif;padding:10px;border:0;border-radius:8px;background:#2f5bff;color:#fff;cursor:pointer}.no{color:#b3261e;margin:10px 0 0}</style></head>
<body><form method="post" action="/_unlock"><h1>Idea Lab</h1><p>This site is private. Enter the password to open it.</p>
<input type="hidden" name="next" value="${esc(next)}"><label for="pin" style="display:block;font-weight:600;margin-bottom:6px">Password</label>
<input id="pin" name="pin" type="password" autocomplete="current-password" autofocus required>
<button type="submit">Open</button>${wrong ? '<p class="no">That password is not right.</p>' : ''}</form></body></html>`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
}

export default async function gate(request) {
  const pin = globalThis.Netlify?.env?.get('SITE_PIN') || '';
  // No password set means a broken setup, and a broken lock stays shut.
  if (pin.length < 8) return new Response('This site is not set up yet.', { status: 503, headers: { 'cache-control': 'no-store' } });
  const url = new URL(request.url);
  const session = await mac(pin, 'idea-lab session v1');

  if (url.pathname === '/_unlock') {
    if (request.method !== 'POST') return Response.redirect(new URL('/', url), 303);
    const data = await request.formData().catch(() => null);
    const tried = String(data?.get('pin') || '');
    const next = safeNext(data?.get('next'));
    // Compare keyed hashes, so the time taken says nothing about how close a guess was.
    if (!same(await mac(pin, `try ${tried}`), await mac(pin, `try ${pin}`))) return form(next, true, 401);
    return new Response(null, { status: 303, headers: { location: next, 'cache-control': 'no-store', 'set-cookie': `${COOKIE}=${session}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
  }
  if (same(cookieOf(request), session)) return undefined; // signed in: serve the page as normal
  return form(safeNext(url.pathname + url.search), false, 401);
}

export const config = { path: '/*' };
