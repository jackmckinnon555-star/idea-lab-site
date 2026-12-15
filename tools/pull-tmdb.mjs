// Films and shows on the way that this audience will know about: needs the saved TMDB token.
//
//   node tools/pull-tmdb.mjs [--days 60]
//
// Reads TMDB's "discover" lists for family and animation films opening in the next 60 days and for
// kids' and animation series starting in that time, most popular first. Two requests.
// The token is TMDB's "API Read Access Token" (the long one), saved with: tools\set-key.cmd tmdb
// It is sent in a request header only. With no token saved this says so and does nothing.
// A refusal (401, 403 or 429) writes data/api/STOP-tmdb.txt and later runs do nothing until it is removed.
// Output: data/pulls/<today>/tmdb.json. This tool uses the TMDB API but is not endorsed or certified by TMDB.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { readSecret, scrub } from '../lib/secret.mjs';

const args = process.argv.slice(2);
const days = args.includes('--days') && Number(args[args.indexOf('--days') + 1]) > 0 ? Number(args[args.indexOf('--days') + 1]) : 60;
const today = new Date().toISOString().slice(0, 10);
const until = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
const apiDir = join(ROOT, 'data', 'api');
const stop = join(apiDir, 'STOP-tmdb.txt');
if (existsSync(stop)) { console.log(`A STOP file is in data/api (${readFileSync(stop, 'utf8').trim()}). Nothing was asked.`); process.exit(0); }
const token = readSecret('tmdb');
if (!token) { console.log('No TMDB token is saved, so nothing was asked. To add one: tools\\set-key.cmd tmdb'); process.exit(0); }

const UA = 'idea-lab-site/0.1 (research tool)';
const get = async (path, params) => {
  const url = `https://api.themoviedb.org/3/${path}?${new URLSearchParams(params)}`;
  let res;
  try { res = await fetch(url, { headers: { authorization: `Bearer ${token}`, accept: 'application/json', 'user-agent': UA } }); } catch (e) { throw new Error(`TMDB did not answer (${scrub(e.message)})`); }
  if ([401, 403, 429].includes(res.status)) {
    mkdirSync(apiDir, { recursive: true });
    writeFileSync(stop, `${new Date().toISOString()} TMDB answered ${res.status} on ${path}.\n`);
    console.error(`TMDB answered ${res.status}: wrote data/api/STOP-tmdb.txt. Later runs do nothing until it is removed.`);
    process.exit(3);
  }
  if (res.status !== 200) throw new Error(`TMDB ${path} answered ${res.status}`);
  return res.json();
};

// Genres: 16 animation, 10751 family, 10762 kids (series). "|" means either.
const films = (await get('discover/movie', { include_adult: 'false', language: 'en-US', region: 'US', sort_by: 'popularity.desc', with_genres: '16|10751', 'primary_release_date.gte': today, 'primary_release_date.lte': until })).results || [];
const shows = (await get('discover/tv', { include_adult: 'false', language: 'en-US', sort_by: 'popularity.desc', with_genres: '16|10762', 'first_air_date.gte': today, 'first_air_date.lte': until })).results || [];
const rows = [
  ...films.slice(0, 25).map((f) => ({ kind: 'film', id: f.id, title: f.title, date: f.release_date, popularity: f.popularity, url: `https://www.themoviedb.org/movie/${f.id}` })),
  ...shows.slice(0, 15).map((s) => ({ kind: 'series', id: s.id, title: s.name, date: s.first_air_date, popularity: s.popularity, url: `https://www.themoviedb.org/tv/${s.id}` })),
].filter((r) => r.title && r.date);

const dir = join(ROOT, 'data', 'pulls', today);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'tmdb.json'), JSON.stringify({ what: `Family and animation films opening, and kids' and animation series starting, between ${today} and ${until}, most popular first. From the TMDB API; not endorsed or certified by TMDB.`, read_at: today, source: 'https://www.themoviedb.org/', until, releases: rows }, null, 1));
console.log(`Saved ${rows.length} releases up to ${until} to data/pulls/${today}/tmdb.json`);
for (const r of rows.slice(0, 8)) console.log(`  ${r.date}  ${r.title} (${r.kind})`);
