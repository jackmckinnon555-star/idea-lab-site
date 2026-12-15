// Which of his videos were played on an All Out game, read from the videos themselves: needs the saved YouTube key.
//
//   node tools/pull-his-allout.mjs [--max 400]
//
// A video made on an All Out game links to it in its description (allout.game/play?gameId=...). This
// reads his newest uploads through the YouTube Data API (about 10 units for 400 videos) and keeps the
// ones that carry such a link, with the game id, so "how do his All Out videos do against his other
// videos" can be counted instead of guessed.
// With no key saved it says so and does nothing. Output: data/pulls/<today>/his-allout.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../lib/ledger.mjs';
import { readSecret } from '../lib/secret.mjs';
import { BudgetError, RefusedError, ytClient } from '../lib/youtube.mjs';

const args = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const max = args.includes('--max') ? Number(args[args.indexOf('--max') + 1]) || 400 : 400;
const CHANNELS = [{ name: 'SSundee', id: 'UCke6I9N4KfC968-yRcd5YRg' }];
const key = readSecret('youtube');
if (!key) { console.log('No YouTube key is saved, so nothing was asked. To add one: tools\\set-key.cmd youtube'); process.exit(0); }

const yt = ytClient({ key, budgetDir: join(ROOT, 'data', 'api') });
const LINK = /allout\.game\/play\?gameId=([0-9a-f]{24})/i;
const channels = [];
try {
  for (const c of CHANNELS) {
    const videos = await yt.videos(await yt.uploads(c.id, { max }));
    const rows = videos.filter((v) => v.duration_sec > 61).map((v) => ({ video_id: v.video_id, title: v.title, views: v.views, published: v.published?.slice(0, 10) || null, duration_sec: v.duration_sec, all_out_game: (LINK.exec(v.description) || [])[1] || null }));
    channels.push({ ...c, url: `https://www.youtube.com/channel/${c.id}/videos`, read: rows.length, on_all_out: rows.filter((r) => r.all_out_game).length, videos: rows });
    console.log(`  ${c.name}: ${rows.length} long videos read, ${rows.filter((r) => r.all_out_game).length} link to an All Out game`);
  }
} catch (e) {
  if (e instanceof BudgetError || e instanceof RefusedError) console.error(`${e.message}. Stopping here.`);
  else throw e;
}
if (channels.length) {
  const dir = join(ROOT, 'data', 'pulls', today);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'his-allout.json'), JSON.stringify({ what: 'His newest long videos, each marked with the All Out game its description links to, from the YouTube Data API', read_at: today, channels }, null, 1));
  console.log(`Saved to data/pulls/${today}/his-allout.json. Units used today: ${yt.spent()}.`);
}
