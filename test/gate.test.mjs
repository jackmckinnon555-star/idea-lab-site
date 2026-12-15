// The lock is plain web-standard code, so it can be run here exactly as Netlify runs it.
// The site is open at the moment (config.json "locked": false), so the lock is not deployed; these
// tests keep it working for the day it is switched back on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import gate from '../lock/gate.js';

const PIN = 'test-only-pin-0000';
const withPin = (pin) => { globalThis.Netlify = { env: { get: (k) => (k === 'SITE_PIN' ? pin : undefined) } }; };
const post = (fields) => new Request('https://example.test/_unlock', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields).toString() });

test('with no password set, nothing is served', async () => {
  withPin('');
  assert.equal((await gate(new Request('https://example.test/'))).status, 503);
});

test('a visitor without the cookie gets the form, not the page', async () => {
  withPin(PIN);
  for (const path of ['/', '/research/files/daily-2026-12-02/report.json', '/week/2026-11-30/ssundee/?x=1']) {
    const res = await gate(new Request(`https://example.test${path}`));
    assert.equal(res.status, 401);
    const html = await res.text();
    assert.match(html, /name="pin"/);
    assert.ok(!html.includes(PIN));
  }
});

test('a wrong password is refused and sets no cookie', async () => {
  withPin(PIN);
  const res = await gate(post({ pin: 'nope', next: '/' }));
  assert.equal(res.status, 401);
  assert.equal(res.headers.get('set-cookie'), null);
});

test('the right password signs in, and the cookie then opens every page', async () => {
  withPin(PIN);
  const res = await gate(post({ pin: PIN, next: '/research/' }));
  assert.equal(res.status, 303);
  assert.equal(res.headers.get('location'), '/research/');
  const cookie = res.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly; Secure; SameSite=Lax/);
  assert.ok(!cookie.includes(PIN));
  const session = cookie.split(';')[0];
  assert.equal(await gate(new Request('https://example.test/research/', { headers: { cookie: `other=1; ${session}` } })), undefined);
});

test('a cookie made with an old password stops working when the password changes', async () => {
  withPin(PIN);
  const session = (await gate(post({ pin: PIN, next: '/' }))).headers.get('set-cookie').split(';')[0];
  withPin('a-different-pin-1111');
  assert.equal((await gate(new Request('https://example.test/', { headers: { cookie: session } }))).status, 401);
});

test('signing in never sends anyone to another site', async () => {
  withPin(PIN);
  for (const next of ['https://evil.example/', '//evil.example/', '/\\evil.example', 'javascript:alert(1)']) {
    assert.equal((await gate(post({ pin: PIN, next }))).headers.get('location'), '/');
  }
});
