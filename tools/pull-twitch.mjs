// What is being watched live: Twitch's most-watched games right now. Needs the saved Twitch app id and secret.
//
//   node tools/pull-twitch.mjs
//
// Two requests: one to get a short-lived app token (the id and secret go in the request body, never in
// an address), one for the top 50 games. The token is used once and never saved.
// Save the two values with: tools\set-key.cmd twitch-id   and   tools\set-key.cmd twitch-secret
// With either missing this says so and does nothing.
// A refusal (400, 401, 403 or 429) writes data/api/STOP-twitch.txt and later runs do nothing until it is removed.
// Output: data/pulls/<today>/twitch.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { readSecret, scrub } from '../lib/secret.mjs';

const today = new Date().toISOString().slice(0, 10);
const apiDir = join(ROOT, 'data', 'api');
const stop = join(apiDir, 'STOP-twitch.txt');
if (existsSync(stop)) { console.log(`A STOP file is in data/api (${readFileSync(stop, 'utf8').trim()}). Nothing was asked.`); process.exit(0); }
const id = readSecret('twitch-id');
const secret = readSecret('twitch-secret');
if (!id || !secret) { console.log('No Twitch app id and secret are saved, so nothing was asked. To add them: tools\\set-key.cmd twitch-id   then   tools\\set-key.cmd twitch-secret'); process.exit(0); }

const UA = 'idea-lab-site/0.1 (research tool)';
const refuse = (what) => {
  mkdirSync(apiDir, { recursive: true });
  writeFileSync(stop, `${new Date().toISOString()} ${what}.\n`);
  console.error(`${what}: wrote data/api/STOP-twitch.txt. Later runs do nothing until it is removed.`);
  process.exit(3);
};
const ask = async (what, url, opts) => {
  let res;
  try { res = await fetch(url, opts); } catch (e) { throw new Error(`Twitch did not answer (${scrub(e.message)})`); }
  if ([400, 401, 403, 429].includes(res.status)) refuse(`Twitch answered ${res.status} on ${what}`);
  if (res.status !== 200) throw new Error(`Twitch ${what} answered ${res.status}`);
  return res.json();
};

const grant = await ask('the app token', 'https://id.twitch.tv/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA }, body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials' }) });
const top = await ask('the top games', 'https://api.twitch.tv/helix/games/top?first=50', { headers: { 'client-id': id, authorization: `Bearer ${grant.access_token}`, 'user-agent': UA } });
const games = (top.data || []).map((g, k) => ({ rank: k + 1, id: g.id, name: g.name, url: `https://www.twitch.tv/directory/category/${encodeURIComponent(String(g.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}` }));

const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'twitch.json'), JSON.stringify({ what: "Twitch's most-watched games at the time of the read, in order", read_at: today, at: new Date().toISOString(), source: 'https://www.twitch.tv/directory', games }, null, 1));
console.log(`Saved the top ${games.length} games on Twitch to data/pulls/${today}/twitch.json`);
console.log(`  ${games.slice(0, 10).map((g) => g.name).join(' · ')}`);
