# Making the daily report

This is the procedure for a daily report. A report is made when the owner asks for one in a session.
There is no schedule. The design is `docs/superpowers/specs/2026-12-14-daily-report-design.md`; this
file is how to carry it out. Work through the steps in order. `<day>` is today's local (Houston) date,
as `YYYY-MM-DD`. The pull tools name their folders by the UTC date, so an evening pull can land in
`data/pulls/<day + 1>`; the check reads folders dated `<day>` or the day after, so leave them there.

The code fills every number and enforces every gate. Your job is to pick the subjects, choose the
proof videos, and write the words. If a check says no, fix the draft or cut the item. Never edit a
number by hand and never weaken a gate to get an item through.

## 1. Two fresh sweeps

Both run in the Claude desktop app's built-in browser, where the owner is signed in to ViewStats. The Browser pane must stay on screen the whole time (the session open in a window): ViewStats loads results only in a visible page, and the crawl waits while it is hidden.
Follow `D:\Claude\outlier-trends\COLLECT.md` step by step. If ViewStats is signed out, stop and ask
the owner to sign in. Never sign in yourself. Each sweep takes about 15 to 30 minutes.

Each sweep needs its own localStorage `key`, new each day: the collector resumes whatever is saved
under a key it has seen, so a reused key hands back an earlier run's rows. Use `d<yyyymmdd>l` for the
long sweep and `d<yyyymmdd>s` for the Shorts sweep (on 15 Dec 2026: `d20261215l` and `d20261215s`).
`extract-rows.mjs` refuses a dump that holds searches from another range or Shorts setting, or whose
key names another day than the day the dump was taken.

Long videos, saved as `D:\Claude\outlier-trends\data\<day>-daily`:

```js
window.__otcfg = { key: 'd<yyyymmdd>l', range: '7d', s0: 2, v0: 20000, u0: 0, cats: [20], all: false, queries: ['roblox', 'minecraft', 'fortnite', 'gta 6'] };
```

Stop the keyword searches (`window.__crawl.state = 'stopped'`) once the Gaming sweep is done, as
COLLECT.md says. Then, in `D:\Claude\outlier-trends`:
`node tools/extract-rows.mjs <dump file> data/<day>-daily`.

Shorts, saved as `D:\Claude\outlier-trends\data\<day>-shorts`:

```js
window.__otcfg = { key: 'd<yyyymmdd>s', short: true, range: '7d', s0: 2, v0: 100000, u0: 1000, d0: 0, cats: [20], all: false, queries: ['roblox'] };
```

Then, in `D:\Claude\outlier-trends`: `node tools/extract-rows.mjs <dump file> data/<day>-shorts`.

Shorts cards show their length as bare seconds ("11"); the collector reads that since 14 Dec 2026 (the first live run read it as the title and shifted every field, and was not used). The Shorts sweep covers Gaming plus the roblox keyword only: every niche took over half an hour and was mostly not gaming. Still, before trusting a run, open five rows of
`data/<day>-shorts/rows.json` and compare each with its card on the ViewStats page: id, title,
channel, multiple, age and length. A Short's card may show no length, so an empty `durationSec` is
fine; any other field that does not match means the run is not used.

The rows are not grouped for the report, so check each run by name, in `D:\Claude\outlier-trends`:

```
node tools/check.mjs data/<day>-daily --no-groups
node tools/check.mjs data/<day>-shorts --no-groups
```

Both must print `OK`.

Whether an item is rising is judged only on today's sweeps. Older sweeps may still be cited where
they help: as proof videos (proof ids resolve against any sweep of the last 14 days), for the format
bank, for when a wave started, and for how a game or format did before. An item whose only beating
videos come from older sweeps is not rising today and drops.

## 2. Pulls

In `D:\Claude\idea-lab-site`:

```
node tools/pull-roblox-charts.mjs
node tools/pull-allout.mjs
node tools/pull-channel.mjs ssundee
node tools/pull-channel.mjs allout
```

`roblox-charts.json` gives each Roblox game's creation date (the newness gate) and its place id.
A game missing from the charts still has a place id: it is the number in its roblox.com address
(`https://www.roblox.com/games/<place id>/...`).
`allout-games.json` lists the games already on All Out. The check only confirms that a game named in
`onAllOut` is in it; whether nothing on All Out does the idea is for you to read (step 4).
`ssundee-uploads.json` and `allout-uploads.json` are the two channels' newest uploads. The check
reads them from every pull of the last 60 days, together with SSundee's full dated upload history
(`D:\Claude\ssundee-idea-lab\research\ssundee-channel\index.jsonl`, read only), and flags an item
whose subject is named in an upload of the last 60 days (see `made` below). When no All Out uploads
pull exists in that window, `day:check` prints a warning: run `pull-channel.mjs allout` again.
The players pull comes after the draft (step 4b), because it reads the draft's games.

## 3. Candidates

```
npm run day:candidates -- <day>
```

It prints what the exclusion filter left out (trailers, announcements, codes, tutorials and guides,
mods, reviews, news, publisher channels), then the music rows on their own under "Kept for trends
only" (music counts for a trends card and for nothing else), then today's other kept rows grouped
by a shared title word, most channels beating their normal first. A title counts as a guide when
"guide" is used as one ("full guide", "guide to", "... (Guide)"); a tour guide, a guide NPC or a
"worst guide" challenge is gameplay and stays. Read them all. Look for a game,
meme or character that several channels each beat their normal on, and for Short formats that repeat
("I turned every X in Y into Z").

## 3b. Seed the format bank

Every pitch names a format from `data/formats.json`, and a format needs 2 or more proof videos. Before
the draft, add the formats today's pitches will need, from three places:

- Shorts formats that repeat in today's Shorts sweep (`data/<day>-shorts`), two or more channels at
  2x or more.
- SSundee's own outliers: his uploads that beat his own normal, with the multiple taken from the
  catalogue's own figures for him.
- The All Out channel's own uploads that did well (the Snipe a Dino videos), from its uploads pull.

Copy each `multiple` from the source row it came from, never from memory, and give each proof its
`source` url and `sweep` (the run folder, or the pull it came from). A format with one proof video is
not added. See "The format bank" below for the shape.

## 4. The draft

Write `reports/drafts/<day>.json`: `{ "day": "<day>", "items": [ ... ] }`. Each item:

| field | what |
|---|---|
| `id` | short slug; keep the same id every day the item stays, so its found date carries |
| `section` | `roblox`, `shorts`, `trends` or `games` |
| `subject` | the game, meme or format, plainly. Every word of it must appear in a title for a search result to count, so word a Shorts format as the words its titles share ("turned every", not "I turned every X into Y") |
| `headline`, `verdict` | the face; `verdict` says why it is for us in one line ("Build it: nothing like it on All Out yet") |
| `why` | one line for the tap view: why now |
| `action` | `play`, `build` or `channel` |
| `proof` | video ids from the sweeps; every one must beat its normal and none may be excluded |
| `game` | Roblox items: `{ "name", "roblox": <place id from roblox-charts.json, or from the game's roblox.com address> }`. Outside games: `{ "name", "steam": <app id> }` where one exists. `firstSeen` (the day of the earliest sweep whose rows name it) only when the pulls hold no Steam release date and no Roblox creation date for it; the gate ignores it when they do |
| `search` | one to three YouTube search queries for the subject (they source "N channels have posted on it") |
| `pitches` | `[{ "audience", "title", "line", "format" }]`; `audience` is `ssundee`, `plus`, `allout-game` or `allout-channel`; `format` is an id in the format bank |
| `onAllOut` | needed with an `allout-game` pitch: `"none"`, or the name of the All Out game that already does it (the verdict must then name it) |
| `onAllOutChecked` | `true`, needed with `onAllOut: "none"`: your word that you read `allout-games.json` and searched Roblox for the idea (below) |
| `outside` | trends only: `[{ "url", "date", "text" }]` for a rise seen off ViewStats; the card is flagged |
| `corroboration` | games only, for a single 5x video: `{ "pull": "steam players", "url", "before": { "date", "value" }, "after": { "date", "value" } }`, a rise read from a Steam or Twitch pull (step 4b) |
| `made` | `true` once SSundee or the All Out channel has posted on it: it moves to "Already made" |
| `madeChecked` | when the check names an upload that mentions the subject but is not the same thing: one line saying why |
| `keepReason` | past day 14 only: one line saying why it stays |

The rules the check enforces (`lib/daily/rules.mjs` holds the numbers):

- Beating their normal means 2x or more.
- Roblox games: 3 or more channels beating their normal. Shorts: 2 channels, or one Short at 5x.
  Trends: 2 outlier videos, or a dated outside source. Other games: 2 channels, or one video at 5x
  backed by a Steam or Twitch pull.
- Rising: a beating video posted in the last 5 days (Shorts: 3 days), in today's sweeps.
- New (Roblox and other games): created, released or first seen in the last 90 days, upcoming on
  Steam, or players at least doubled over 30 days of our reads, and not on the not-new list.
- At most 25 words on a card's face, 30 in any tap line, 3 pitches per audience in a report.
- Every pitch names a proven format (2 or more proof videos) and is not the source title with one word swapped.
- "N channels have posted on it" counts only search results whose title names the subject (every
  word of it). A count of 0, or below the channels beating their normal in the proof, is a problem:
  fix the search queries or the subject.
- An item named in an SSundee or All Out upload of the last 60 days needs `made: true` or `madeChecked`.

For every `allout-game` pitch, before setting `onAllOut`: read today's
`data/pulls/<day>/allout-games.json` for a game that already does the idea, and search Roblox for it
(roblox.com search, in the built-in browser, with the idea's plain words) to see how many games
already do it there. If an All Out game does it, name it in `onAllOut` and the verdict. If none does,
set `"onAllOut": "none"` and `"onAllOutChecked": true`. A verdict may say nothing like it is on All
Out; it never says nothing like it exists anywhere when the Roblox search found copies.

## 4b. Players

Once the draft exists, read every game it names:

```
node tools/pull-players.mjs --daily <day>
npm run day:check -- <day>
```

It reads each item's `game.steam` and `game.roblox`, plus every game in the newest earlier
`players.json`, so each game's record of player counts keeps growing day by day (the 30-day doubling
test needs it). For a Steam game it records the live count, the release date from the store, or
`upcoming` when the game is not out yet (an upcoming game, such as a demo taking off, counts as new),
and steamcharts.com's monthly record where there is one. Re-run `day:check` after it.
If a Steam entry in today's `players.json` shows no `released` date and no `upcoming`, run the
players pull again: a refused store call leaves the date empty.

The corroboration for a single 5x outside game is a rise with a before and an after, each a dated
value: two monthly figures from steamcharts.com's record in `players.json` (its `monthly` list, dated
`YYYY-MM`; copy the month as it is, and the tap view shows it as "Nov 2026"), or two of our own
players reads of the game on different days (dated `YYYY-MM-DD`). `"corroboration": { "pull": "steam players", "url": <the
steamcharts.com page, or the store page for two of our own reads>, "before": { "date", "value" },
"after": { "date", "value" } }`. The after must be later and higher. The tap view shows both with the
link in its "why now" line. Copy every value and date from the file, never type them from memory.
A game with only one read has no corroboration yet.

## 5. Searches

```
npm run day:searches -- <day>
node tools/pull-search.mjs --only daily --extra reports/drafts/<day>.search.json
```

A search answer counts only when it was read within 3 days of the report day. When the check says
"search answers are older than 3 days, re-run the daily searches", run these two again.

## 6. Check and publish

```
npm run day:check -- <day>
npm run day:publish -- <day>
```

`day:check` lists every problem, or says `No problems.` Fix each one in the draft, or cut the item.
`day:publish` refuses while any problem is left; when clean it writes `reports/<day>.json` and
`research_notes/Daily <day>/excluded.json` (what the filter removed, kept for review), then builds.

An empty section is fine. It reads "Nothing new worth chasing today." and is better than a weak card.

## 7. The cold read

Start a fresh subagent that has seen none of this work. Brief it as a skeptical reader who skims,
decides in a minute and dismisses anything weak. Start the local server in the built-in browser
(`preview_start` with the name `idea-lab-site`, port 5195) and give it that address, not
`dist/index.html` as a file, plus these four kinds of card that have already been rejected:

1. Mario Kart World update cards: an established game riding an update, shown as taking off.
2. Bee Swarm Simulator or Bloons TD 6 style cards: a long-running game, not a new one.
3. Mobile-ad puzzle games (pull the pin, save the dog).
4. Any card whose score needs explaining before it makes sense.

Ask it to list everything it would pick at: weak proof, things we cannot act on today, anything
faded or already made, wordy or AI-sounding lines, a pitch that is the source title with a word
swapped. Fix or cut every finding, then run `day:check` and `day:publish` again.

## 8. Deploy

```
npm run deploy -- --prod
```

It runs the tests, sends a preview, checks it, then publishes and checks the live address, putting
the previous version back by itself if the live check fails. If it stops with Netlify's "Error while
running build", run it again, up to three tries in all. If it still fails, tell the owner what it said.
Never run a `netlify` command directly.

Then tell the owner plainly that it is live, with the address, and ask them to look:

```bash
explorer.exe "https://the-idealab.netlify.app"
```

## Carry-over

- The day count runs from the first report that held the item, never from when its videos were posted.
  Keep the same `id` and it carries by itself. An item that leaves and comes back starts again at day 1.
- It drops on the first day it is not rising. Up to day 10 is normal. Days 11 to 14 only while rising.
- Past day 14 it needs new beating videos in today's rising window from 2 or more channels, and a
  `keepReason`. Proof ids older than the last 14 days of sweeps no longer resolve, so an item past day
  14 must replace stale proof ids with fresh ones from today's sweeps.
- When SSundee or the All Out channel posts on it, set `made: true`: it moves to "Already made".
- If the source item drops, its pitches drop with it.

## The lists in `config/`

- `config/not-for-us.json`: kinds of card that are never shown, as `{ "label", "words" }`. A card whose
  subject, headline or verdict holds one of the words fails. It holds established-game updates,
  publisher trailers and mobile-ad puzzle games. Add an entry when the owner rejects a kind of card,
  in the owner's terms, never quoting anyone.
- `config/not-new.json`: game names that are never new, for long-running games the newness test
  misses (Mario Kart World, Bee Swarm Simulator, Bloons TD 6). Add a name when a long-running game
  gets through the newness gate on an update bump.
- `config/publishers.json` and `config/niche-games.json`: publisher channels and niche games whose
  mod videos the exclusion filter removes.

## The format bank

`data/formats.json` holds formats that have worked: `{ "id", "pattern", "kind", "proof": [{ "id",
"channel", "multiple", "source", "sweep" }] }`, with the pattern written with slots ("Survive [a hazard]
in [game]"). Every pitch names one, and a format needs 2 or more proof videos. To add a proven format
(step 3b), take its proof videos from sweep rows (or SSundee's or the All Out channel's own outlier
uploads), and copy each `multiple` exactly from the source row it came from. Never round, estimate or write one from memory. A pitch with no proven
format is not made.

## Copy rules

- Plain voice, the way a person would say it. No slogans, no filler, no AI tells.
- No "!" and no em dashes anywhere.
- Badges read exactly `3.2x their normal`; the code writes them.
- Never name a team member or quote team feedback, on the page, in the draft or in any file.

## House rules

- No GTA in an `ssundee` or `allout-game` pitch.
- At most one `plus` GTA pitch in a report, and only with 3 or more proof outliers.
- Nothing satanic or hellish in any pitch.
- Every item must be something we can act on today: SSundee can play it, we can build an original
  game on All Out, or the All Out channel can make it. Never pitch someone else's game as an All Out game.

## Checking the gates against history

`npm run day:replay` runs the gates over the sweeps of 2 and 14 Dec 2026 and prints one line per
named subject: section, channels at 2x or more, rising or not, and whether it passes and why not.
Run it after changing a gate or a list; DONT SLIP and the Jupiter Incident should pass, and Mario
Kart World, Bee Swarm Simulator, Bloons TD 6 and the mobile-ad puzzle games should fail.
