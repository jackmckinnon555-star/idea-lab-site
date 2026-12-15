# All Out First, Topic Readings and Better Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the SSundee page lead with viral topics that can be built as All Out games, each graded on measured proof, and give every recommendation harder data behind it.

**Architecture:** The existing `games` section becomes the home of topic-led ideas: each idea gains a `topic` block (the viral thing) that `compileSet` turns into a reading and a grade from saved pulls. The SSundee lane page renders those ideas first as video cards and keeps the other-game videos underneath. New pull tools (YouTube Data API behind an owner-entered key, Wikipedia page views, Roblox charts, a daily player log) write dated JSON under `data/`; nothing reads the network at compile or build time.

**Tech Stack:** Plain Node 24 ESM, `node --test`, one dependency (`marked`). PowerShell 5.1 for the key prompt (DPAPI). No new npm packages. No git in this project: where a task would say "commit", run `node --test` and `node tools/week.mjs check <week>` instead.

**Spec:** the section "What was asked and decided" below (owner's answers, 2 Dec 2026). `WEEKLY.md` is the standing guide and is updated in Task 11.

## What was asked and decided

1. **All Out first.** The SSundee page opens with ideas where a trending or viral thing can be latched onto an original All Out game that he then plays. One column. Videos on other people's games stay, all of them, underneath.
2. **The viral thing leads the card**, whether or not anyone owns it. When it is owned, the description offers original takes. We only ever design original games: a mechanic or a theme, never another game's name, characters, art or levels.
3. **Sources:** kids' YouTube waves, Roblox trend games, films/shows/toys, memes and Shorts. Pop culture counts, politics does not. Audience: the same people who watch SSundee. Mild horror is fine; no blood or gore. **Nothing satanic or hellish, anywhere** (title, game, thumbnail, topic).
4. **Unicorns stay in:** a viral thing with no videos yet is listed, with whatever proof exists. Show the thumbnails already winning on a topic when there are any.
5. **Show everything, graded.** No cut-off bar. Aim for 15 to 20 All Out ideas; fewer when the week is thin. Quality over quantity. Ideas are independent options, not a queue.
6. **Builds take under a week**, so fast topics are fair game. Each topic is labelled "Rising now" or "Keeps coming back".
7. **Twice a week:** full set Monday, lighter update Thursday.
8. **Shorts and long videos both count**, shown as two lines. His estimate leans on long videos.
9. **Big number unchanged:** the chance it beats his normal.
10. **Lost-its-players rule:** fall and size together. Under a quarter of its best level is dropped, unless the game is still very large (100,000 or more playing), which gets a "past its peak" warning and is never a first pick. The 30-day direction is always stated.
11. **Game age:** measure on his history and on other channels; apply to the estimate only if the effect is real; otherwise show it.
12. **Scorecard** of past picks on the Past weeks page.
13. **Data:** no YouTube Studio access, no All Out first-party stats. Yes: YouTube Data API key (owner types it at a hidden prompt), TMDB, Twitch, Google Trends API (owner applies), plus any free keyless source that helps. Daily Roblox player log on this PC plus public tracker pages. ViewStats collection weekly: remind the owner, who starts it. Kid-channel watchlist: drafted from data, edited by the owner.

## Global Constraints

- Numbers are computed, never typed. Every figure on a page links to where it was read.
- No AI calls anywhere in the app or its scheduled jobs.
- Secrets: a key is typed by the owner at a hidden prompt, stored DPAPI-encrypted under `secrets/` (current Windows user only), read in-process, sent only in a request header, never in a URL, a log line, an error message, a file under `data/` or `dist/`.
- Outside requests carry no personal details. User-Agent is `idea-lab-site/0.1 (research tool)`.
- A 403 or 429 from any scheduled pull writes a `STOP` file beside its data and every later run refuses until the owner removes it.
- `robots.txt` is read before any page of a site is fetched by a tool; a disallowed path is never fetched.
- Inputs outside this project (Idea Lab, Outlier Trends, allout-genres) are read-only.
- Deploy only through `npm run deploy`. `npm run week:confirm` only on the owner's word. Never add a note about who can open the site.
- House rule on content: no hell, demons, devils or occult themes in any idea. State the rule only.
- Reuse the existing card look (`ideaCard`, `gameCard`, chips, `details`). No new page types.

## Review Focus

1. **No key, or the day's quota is spent:** every tool that wants the YouTube key falls back to the scraped reads and says so in its output; a set still compiles. (Task 5, Task 7)
2. **A topic with no videos at all:** compiles to grade `unicorn`, renders without a thumbnail strip, and no ratio divides by zero. (Task 3, Task 4)
3. **An owned topic with no original take offered:** the check refuses it. (Task 3)
4. **Theme gate false alarms:** "hello", "shell" and "Michelle" pass; "Tower of Hell" and "demon slayer" are refused. (Task 1)
5. **A very large game far below its peak:** warned, never first, not dropped; a small one is dropped; a game with one reading shows direction "not known yet", not "fine". (Task 2)
6. **Key leakage:** a key-shaped string in any built page fails the build. (Task 5)
7. **Player log refused by Roblox:** writes `STOP`, exits non-zero, and the next run does nothing. (Task 6)

---

### Task 1: House-rule theme gate

**Files:** Create `lib/themes.mjs`, `test/themes.test.mjs`. Modify `lib/set.mjs` (`checkIdea`).

**Interfaces:** Produces `bannedTheme(text: string): string | null` (the matched word, lower case) and `ideaTexts(idea): string[]` (title, video_title, alt_titles, game, pitch, thumbnail, beats, topic.name, topic.alternatives).

- [ ] Test `bannedTheme`: `'Tower of Hell'` → `'hell'`; `'Demon Slayer obby'` → `'demon'`; `'Devil fruit'` → `'devil'`; `'hello shell Michelle'` → `null`; `'Seek and Figure in DOORS'` → `null`.
- [ ] Implement with one word-boundary regex over: hell, hellish, satan\*, demon\*, devil\*, lucifer, occult, pentagram, 666, exorcis\*.
- [ ] Test and implement in `checkIdea`: any hit adds the problem `"<where>: uses a theme we do not build on (<word>)"`.
- [ ] `node --test` passes.

### Task 2: Lost-its-players rule with size and direction

**Files:** Modify `lib/popularity.mjs`, `lib/set.mjs`, `lib/render.mjs` (`popularityBlock`), `test/popularity.test.mjs`.

**Interfaces:** `popularityFor` additionally returns `big: boolean` (players now ≥ `BIG_PLAYERS = 100000`), `past_peak: boolean` (share under `FADED` and `big`), `direction: { players: number|null, audience: number|null, source: string|null }` (fraction change over 30 days) and `baseline: 'best-month' | 'his-window' | 'peak' | null`. `faded` is now true only when share is under `FADED` and not `big`. Draft `players` may carry `trend30: { change, source }` and `reads[].kind: 'peak' | 'month'`.

- [ ] Tests: 400,000 playing against a 14.3M one-day peak with `trend30.change = -0.42` → `faded false`, `past_peak true`, `cooling true`, `direction.players = -0.42`; 3,000 against a 300,000 best month → `faded true`; one reading only → `direction.players null`, `baseline null`.
- [ ] `playersShare`: prefer the best month's average (`monthly`, `reads[].kind === 'month'`, or the best 30-day mean of the daily log from Task 6); fall back to a peak read, marking `baseline: 'peak'`.
- [ ] Audience direction: month 0 against month 1 of `audienceByMonth`.
- [ ] `checkIdea`: `past_peak` is treated as cooling (never first in a lane).
- [ ] `popularityBlock`: one chip for the level ("Past its peak, still big", "Cooling", "Holding") and one for direction ("Falling: players down 42% in 30 days", "Steady", "Rising", "Direction not known yet"), each linked to its source.
- [ ] Add the tracker's peak and 30-day figure to Steal An Egg's `players` in the draft; check passes with it under "more".

### Task 3: Topics on game ideas, with a reading and a grade

**Files:** Create `lib/topics.mjs`, `test/topics.test.mjs`. Modify `lib/set.mjs`, `lib/compile.mjs`.

**Interfaces:**
- Draft: a `games` idea may carry `topic: { name, kind: 'creature'|'character'|'game-trend'|'film-show-toy'|'meme', source: 'kids-youtube'|'roblox'|'films-shows-toys'|'memes-shorts', owned_by: string|null, alternatives: string[], search: string[], wiki: string|null, roblox: number[]|null, date: { on, what, source }|null, seen: [{ text, source }] }` and `added: 'YYYY-MM-DD'`.
- `topicReading(topic, pulls, { today }): { long: { videos, channels, above, views30, views_prev30 }, shorts: { videos, channels, views30 }, old_share, wiki: { last30, prev30, ratio }|null, staying: 'rising'|'recurring'|'both'|'unknown', thumbs: string[] (up to 3 video ids), sources: [{ label, url }] }`. Shorts are videos of 180 seconds or less.
- `gradeTopic(reading, topic): { grade: 'strong'|'some'|'thin'|'unicorn', why: string }` with `STRONG_CHANNELS = 5`, `SOME_CHANNELS = 2`. `unicorn` = no videos and at least one `seen` entry or a wiki ratio of 2 or more.
- Compiled idea gains `topic.reading`, `topic.grade`.

- [ ] Tests for `gradeTopic`: 6 channels above normal → strong; 2 → some; 1 video → thin; none with a `seen` → unicorn; none and nothing seen → the check refuses the idea.
- [ ] Tests for `topicReading`: long/short split at 180 s; `old_share` from results older than 12 months; `staying` is `recurring` when `old_share ≥ 0.4`, `rising` when `views30 > views_prev30 × 1.5`, `both` when both hold.
- [ ] `checkIdea` (games, with `topic`): requires `topic.name`, `topic.kind`, `topic.source`, `pitch`, `video_title`, `build.size`; `owned_by` set requires at least one `alternatives`; the full game case (`case`, `holds`, `outside`, `risk`) is required only when `priority === 'first'`.
- [ ] `compileSet`: fill `topic.reading` and `topic.grade`; sort games ideas by priority, then grade (strong, some, unicorn, thin), then estimate.

### Task 4: SSundee page, All Out block first

**Files:** Modify `lib/render.mjs`, `site/style.css`. Create `test/render-latch.test.mjs`.

**Interfaces:** `latchCard(idea, gamesSection, set, { compact }): string`; `sectionPage` for the lane with id `ssundee` prepends `<h2>Build it on All Out, then play it</h2>` + cards, then `<h2>Videos on other people's games</h2>` before the existing "Do these first".

- [ ] Card order of content: topic line (`Trending: <name>`, grade chip, "Rising now" / "Keeps coming back" chip, "New Thursday" when `added` is after the set's Monday) → thumbnail strip (0 to 3) → `video_title` → big number → `pitch` with build size → for owned topics "Owned by <owner>. Original takes: …" → `details` with reading lines (long, Shorts, page views, date), sources, and a link to the game case on the games tab.
- [ ] First picks and the next five render full; the rest render `compact`.
- [ ] Tests: the block precedes "Videos on other people's games"; the topic name appears before the video title in each card; a unicorn renders with no `<img>`; an owned topic shows its alternatives; no reading renders "NaN" or "undefined".
- [ ] Preview at desktop and 375 px: no horizontal scroll, no console errors.

### Task 5: Owner-entered keys and the YouTube client

**Files:** Create `tools/set-key.cmd`, `tools/set-key.ps1`, `lib/secret.mjs`, `lib/youtube.mjs`, `test/youtube.test.mjs`. Modify `tools/build.mjs` (leak gate), `test/gate.test.mjs`.

**Interfaces:**
- `tools\set-key.cmd <name>` prompts with `Read-Host -AsSecureString`, writes `secrets/<name>.dpapi`. Names: `youtube`, `tmdb`, `twitch-id`, `twitch-secret`. It prints only "Saved." or "Nothing entered."
- `readSecret(name): string | null`, `hasSecret(name): boolean`.
- `ytClient({ key, fetchImpl = fetch, budgetDir = 'data/api', cap = 9000, now }): { videos(ids), search(q, { publishedAfter, order, duration, max }), uploads(channelId, { max }), channels(ids), mostPopular({ region, category }), spent() }`. Costs: search 100, everything else 1 per call. Throws `BudgetError` before a call that would pass the cap. The key goes in `X-Goog-Api-Key`.

- [ ] Tests with a fake `fetchImpl`: the key is in the header and absent from every URL; `videos` batches ids in fifties; a search at 8,950 spent throws `BudgetError` and makes no request; a 403 response throws an error whose message does not contain the key.
- [ ] Leak gate test: a page containing a string matching `AIza[0-9A-Za-z_-]{35}` fails the build; `secrets/` is never copied.
- [ ] Owner step (cannot be done for them): create the key in Google Cloud, restrict it to "YouTube Data API v3", run `tools\set-key.cmd youtube`.

### Task 6: Keyless pulls and the daily player log

**Files:** Create `tools/pull-wiki.mjs`, `tools/pull-roblox-charts.mjs`, `tools/log-players.mjs`, `lib/playerlog.mjs`, `test/playerlog.test.mjs`. Modify `lib/popularity.mjs` (`playerSeries` reads the log), `tools/evidence.mjs`.

**Interfaces:**
- `pull-wiki.mjs <week>` → `data/pulls/<day>/wiki.json`: `{ articles: { <title>: { daily: [[day, views]], source } }, top: [{ article, views, rank }] }` from the Wikimedia page-views REST API.
- `pull-roblox-charts.mjs` → `data/pulls/<day>/roblox-charts.json`: `{ sorts: [{ id, name, games: [{ universe, place, name, playing }] }] }`.
- `log-players.mjs` appends `{ day, key, name, players }` rows to `data/players-log/<YYYY-MM>.jsonl` for every Roblox and Steam id in any draft (ideas and dropped) plus the top 100 of the newest charts pull. `bestMonth(rows, key): { players, from, to } | null`, `change30(rows, key, today): number | null` in `lib/playerlog.mjs`.

- [ ] Tests: `bestMonth` over 70 days of rows picks the highest 30-day mean; `change30` needs readings at least 25 days apart, else `null`; a 403 writes `data/players-log/STOP.txt` and a second run exits without a request.
- [ ] Register the Windows task `IdeaLab-PlayerLog`, daily at 12:10, running `node tools/log-players.mjs`.
- [ ] Tracker pages: read each tracker's `robots.txt`; automate only allowed paths; otherwise the figure stays a hand-saved fact in `facts.json` with its link.

### Task 7: Topic pulls with exact dates, and his All Out record

**Files:** Create `tools/pull-topics.mjs`, `tools/pull-his-allout.mjs`. Modify `lib/topics.mjs`, `tools/evidence.mjs`, `tools/fit-model.mjs`.

**Interfaces:**
- `pull-topics.mjs <week>` → `data/pulls/<day>/topics.json`: per query, `{ query, long: [video], shorts: [video], top_all_time: [video] }` where `video = { video_id, title, channel_id, channel, views, published, duration_sec, made_for_kids }`. Budget per topic: three searches (300 units); stops cleanly at the cap and records which topics were not read.
- `pull-his-allout.mjs` → `data/pulls/<day>/his-allout.json`: `[{ video_id, title, published, views, game_id }]`, found by an `allout.game/play?gameId=` link in the description.
- `topicReading` prefers `topics.json` and falls back to `searches.json`, setting `rough: true`.

- [ ] Tests (fixtures, no network): fallback sets `rough`; `made_for_kids` share is reported; a topic skipped for budget compiles with `reading.partial = true`.
- [ ] `fit-model.mjs`: an ingredient "His All Out game videos" built from `his-allout.json`, tested like any other.

### Task 8: Game-age study

**Files:** Modify `tools/fit-model.mjs`, `lib/score.mjs` (`ideaEstimate`), `lib/render.mjs` (`estimateWorkings`). Create `test/sequence.test.mjs`.

**Interfaces:** `sequenceStudy(rows, patterns): { per_doubling, lo, hi, p, games, videos }` (effect on his view multiple each time his count of videos on a game doubles, game fixed effects, bootstrap range). Saved as `model.sequence`. `ideaEstimate` applies `per_doubling ** log2(k)` (k = his videos on the game + 1) only when `hi < 1` or `lo > 1`, and widens the range by the study's own range.

- [ ] Tests: synthetic rows with a built-in 10% drop per doubling recover 0.9 within the range; pure noise returns a range spanning 1 and the estimate is unchanged.
- [ ] Workings line: "His later videos on a game have run N% lower each time the count doubles (range), from G games" or "No clear age effect in his history (range)".

### Task 9: Scorecard on Past weeks

**Files:** Modify `lib/followup.mjs`, `lib/render.mjs` (`weeksPage`), `test/followup.test.mjs`.

**Interfaces:** `scorecard(sets, uploads, { today }): { rows: [{ week, idea_id, title, predicted, lo, hi, actual, days, hit }], hit_rate, n }`. A row needs a matched upload at least 14 days old; `hit` is `actual ≥ 1` when the predicted chance was 50% or more, else `actual < 1`.

- [ ] Tests: a 10-day-old upload is not scored; hit rate over three rows.
- [ ] `weeksPage`: a small table under the weeks list, or the sentence "No pick is old enough to score yet."

### Task 10: Radar and watchlist

**Files:** Create `tools/radar.mjs`, `config/watchlist.json`, `tools/pull-tmdb.mjs`, `tools/pull-twitch.mjs`, `test/radar.test.mjs`.

**Interfaces:** `radar.mjs` → `data/radar/<day>.json` and a printed list: `{ candidates: [{ name, source, signals: [{ what, value, url }] }] }` from watchlist uploads beating their channel's normal, YouTube most-popular in Gaming, Roblox chart newcomers against the previous charts pull, Wikipedia top-article movers, and (with keys) TMDB family and animation releases in the next 60 days and Twitch top games. `config/watchlist.json`: `{ edited_by_owner: false, channels: [{ id, name, why }] }`.

- [ ] Tests: a game new to the charts since the last pull is a candidate; one already on last week's set is not repeated; each source missing its key is skipped with a line saying so.
- [ ] Draft the watchlist from the ledger (channels whose topics later appear on other channels) and hand it to the owner to edit.
- [ ] Owner steps: TMDB key, Twitch app id and secret, Google Trends API application. The radar runs without them.

### Task 11: Twice a week, and the guide

**Files:** Modify `WEEKLY.md`, `README.md`. Scheduled tasks: update `idea-lab-weekly-set`; create `idea-lab-thursday-update`.

- [ ] `WEEKLY.md`: the All Out block comes first and how to write a topic idea; the grade and what it rests on; house rule on themes; the size-and-direction rule; the Thursday update (add newly risen topics with `added`, re-check, publish, ask the owner to view it); remind the owner to start a ViewStats collection before each Monday set; the key tool.
- [ ] Thursday task: Thursdays about 09:15, follows the Thursday section.

### Task 12: This week's All Out block

- [ ] Research candidates from all four sources, each with a link to where it was seen.
- [ ] Write up to 20 topic ideas (fewer if the week is thin), each on an original game; run `npm run week:evidence`; read each grade; cut what the data does not support.
- [ ] Check, publish locally, preview, deploy, ask the owner to view and confirm.
