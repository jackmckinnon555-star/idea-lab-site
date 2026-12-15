# Daily Report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the Idea Lab site's front page into a short, curated daily report (four "taking off" sections, each card carrying its pitch), with past reports listed by day, built from fresh ViewStats sweeps (long and Shorts) and a hand-written draft whose every number and gate the code fills and enforces.

**Architecture:** Same pattern as the weekly sets: Claude writes `reports/drafts/<day>.json` (subjects, proof video ids, verdict and pitch lines); `lib/daily/*` compiles it against the sweeps and pulls, enforces every rule in the design, and writes `reports/<day>.json`; the build renders the newest report as the front page and at `/summary/`, with `/reports/` listing them all. All new code lives under `lib/daily/`, `tools/daily.mjs` and `site/daily.css`, apart from small, named hooks in `tools/build.mjs`, `tools/deploy.mjs`, `lib/glance-build.mjs` and the Outlier Trends collector.

**Tech Stack:** Node 24 ES modules, `node --test`, no new dependencies. Static HTML, Netlify (deploy only through `npm run deploy`).

**Spec:** `docs/superpowers/specs/2026-12-14-daily-report-design.md` (read it first; this plan argues from it).

## Global Constraints

- Neither project is a git repository: where a step says "Gate", run the full suite (`npm test` in `D:\Claude\idea-lab-site`, `node --test` in `D:\Claude\outlier-trends`) and expect 0 failures. No commits.
- Never change `site.locked`, `site.summary` or `site.summary_first` in `config.json`. Never run a `netlify` command directly; never run `tools/deploy.mjs` with anything but `--prod` (or no flag for a preview).
- No new npm dependencies. Source files ASCII only (write non-ASCII with `String.fromCharCode`; the Write tool decodes backslash-u escapes).
- Copy rules on every page: plain voice, no "!", no em dashes, no AI slogans. Nothing satanic or hellish in any SSundee pitch. No name of a team member, and no quote of team feedback, anywhere in code, data, docs or pages.
- Badge wording, exactly: `<N.N>x their normal`. Legend, exactly: `3.2x their normal = 3.2 times that channel's usual views.`
- Empty section, exactly: `Nothing new worth chasing today.`
- Flag text, exactly: `Not aligned with evidence from ViewStats: ` (tap view only); face tag: `Outside ViewStats`.
- Pinned values: BEAT = 2 (outlier score counted as beating their normal); MIN_CHANNELS = { roblox: 3, shorts: 2, trends: 2, games: 2 }; BIG_SINGLE = 5; RISING_DAYS = { long: 5, short: 3 }; NEW_DAYS = 90; CARRY_NORMAL = 10; CARRY_MAX = 14; FACE_WORDS = 25; TAP_LINE_WORDS = 30; PITCHES_PER_AUDIENCE = 3; TAP_PROOF_MAX = 6.
- Section ids, in page order: `roblox` (Roblox games taking off), `shorts` (Roblox Short concepts), `trends` (Trends to build around), `games` (Other games taking off). Audiences: `ssundee`, `plus`, `allout-game`, `allout-channel`.
- House rules still enforced: no GTA in `ssundee` or `allout-game` pitches; at most one `plus` GTA pitch per report, with 3+ proof outliers. Every number links to its source.

## Review Focus

1. A sweep row with an unparseable age ("Streamed 2 days ago", "just now", empty): `postedDay` must return null and the row must not count as "rising", never throw. (Task 1 test.)
2. A proof id that is not in any sweep (typo, or a video from a sweep older than the window): the check names the id and the item, and the report is not written. (Task 4 test.)
3. The same channel appearing several times in one item's proof: it counts once toward MIN_CHANNELS. (Task 3 test.)
4. A report day with no previous report (first run) and a previous report whose item was dropped and now returns: found date restarts on return, never resurrects the old date. (Task 5 test.)
5. A report where every section is empty: the page still builds, shows the four empty lines, and the deploy's front-page check still passes. (Task 7 and Task 9 tests.)

---

### Task 1: Shorts sweeps in the Outlier Trends collector

**Files:**
- Modify: `D:\Claude\outlier-trends\tools\collect.js`
- Modify: `D:\Claude\outlier-trends\tools\extract-rows.mjs`
- Modify: `D:\Claude\outlier-trends\tools\check.mjs`
- Modify: `D:\Claude\outlier-trends\COLLECT.md`
- Test: `D:\Claude\outlier-trends\test\extract.test.mjs`

**Interfaces:**
- Produces: `window.__otcfg.short = true` runs a Shorts sweep (`isShort=true`, no duration ladder). `extract-rows.mjs` writes `rows.json` rows with a new boolean `short`, and `slices.json` `filter.short`. Run folders for Shorts are named `<day>-shorts`.

- [ ] **Step 1: Write the failing tests** in `test/extract.test.mjs`: `a shorts dump keeps short: true on every row and in the filter` (feed a minimal dump whose cfg has `short: true`; assert `rows.every(r => r.short === true)` and `slices.filter.short === true`), and `a long dump marks short: false` (existing fixture; assert `rows.every(r => r.short === false)`).
- [ ] **Step 2: Run** `node --test test/extract.test.mjs` from `D:\Claude\outlier-trends`. Expected: the two new tests FAIL.
- [ ] **Step 3: Implement.** In `collect.js`: add `short: false` to the CFG defaults; in `url()` set `isShort` to `String(CFG.short)`; when `CFG.short` the `d` ladder is `[0]` (one rung, never split, no duration params). In `extract-rows.mjs`: carry `cfg.short` onto each row and into `filter`. In `check.mjs`: skip the duration floor check when `filter.short`. In `COLLECT.md`: a "Shorts sweep" section with the settings `{ key: 'ots', short: true, range: '7d', s0: 2, v0: 100000, u0: 1000, d0: 0, queries: ['roblox'] }` and the folder name `<day>-shorts`.
- [ ] **Step 4: Run** `node --test test/extract.test.mjs`. Expected: PASS.
- [ ] **Step 5: Gate** (`node --test` in `D:\Claude\outlier-trends`).

### Task 2: Sweep loading, posted dates and the exclusion filter

**Files:**
- Create: `lib/daily/sweeps.mjs`, `lib/daily/exclude.mjs`, `lib/daily/rules.mjs`
- Test: `test/daily-sweeps.test.mjs`, `test/daily-exclude.test.mjs`

**Interfaces:**
- Produces (`lib/daily/rules.mjs`): every pinned value from Global Constraints as named exports (`BEAT`, `MIN_CHANNELS`, `BIG_SINGLE`, `RISING_DAYS`, `NEW_DAYS`, `CARRY_NORMAL`, `CARRY_MAX`, `FACE_WORDS`, `TAP_LINE_WORDS`, `PITCHES_PER_AUDIENCE`, `TAP_PROOF_MAX`, `SECTIONS` (ordered `[{ id, title }]`), `AUDIENCES`, and the exact copy strings `LEGEND`, `EMPTY`, `FLAG`, `FLAG_TAG`).
- Produces (`lib/daily/sweeps.mjs`):
  - `postedDay(ageText: string, sweepDay: 'YYYY-MM-DD') -> 'YYYY-MM-DD' | null` ("3 days ago", "1 week ago" = 7 days, "2 weeks ago", "5 hours ago" = same day, "1 month ago" = 30 days; anything else null).
  - `sweepsFor(day, { maxAgeDays = 0 } = {}) -> { long: Row[], short: Row[], runs: string[] }`: rows from Outlier Trends runs dated `day` (or up to `maxAgeDays` earlier for history), each row gaining `run`, `posted`.
  - `rowIndex(runsRows: Row[]) -> Map<id, Row>`: newest run wins.
- Produces (`lib/daily/exclude.mjs`): `excluded(row: Row, { section } = {}) -> null | string` (the reason). Reasons: `trailer`, `announcement`, `publisher`, `mod`, `tutorial`, `codes`, `news`, `review`, `music` (music is excluded unless `section === 'trends'`). `excludedList(rows) -> [{ id, title, channel, why }]`.

- [ ] **Step 1: Write the failing tests.**
  - `postedDay`: `postedDay('3 days ago','2026-12-14') === '2026-12-11'`; `'1 week ago'` gives `'2026-12-07'`; `'5 hours ago'` gives `'2026-12-14'`; `'Streamed 2 days ago'`, `''` and `'just now'` give `null` (Review Focus 1).
  - `excluded`: `{ title: 'Mario Kart World - Knockout Tour Trailer', channel: 'Nintendo Nederland' }` gives `'trailer'`; `{ title: 'ALL NEW Steal an Egg CODES (Christmas update)' }` gives `'codes'`; `{ title: 'How to rob the bank in GTA 6 (guide)' }` gives `'tutorial'`; `{ title: 'Huss Huss Huss (Official Music Video)' }` gives `'music'`, but `null` with `{ section: 'trends' }`; `{ title: 'Last One On The Walls WINS (DONT SLIP)' }` gives `null`.
- [ ] **Step 2: Run** `node --test test/daily-sweeps.test.mjs test/daily-exclude.test.mjs`. Expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the three modules. `sweepsFor` reads runs through `outlierRuns()` in `lib/ledger.mjs`; a run is Shorts when its rows carry `short: true` or its name ends `-shorts`. `excluded` is word lists over the lowercased title, plus a `publisher` check from `config/publishers.json` (create it, seeded with `Nintendo`, `Nintendo Nederland`, `PlayStation`, `Xbox`, `Roblox`, `Epic Games`, `Rockstar Games`, `Ninja Kiwi`, `Onett`).
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Gate.**

### Task 3: The gates

**Files:**
- Create: `lib/daily/gates.mjs`, `config/not-for-us.json`, `config/not-new.json`
- Test: `test/daily-gates.test.mjs`

**Interfaces:**
- Consumes: `rules.mjs`; `Row` (with `posted`) from Task 2.
- Produces:
  - `proofOf(ids: string[], index: Map) -> { rows, channels: number, beat: Row[], missing: string[] }`. `channels` counts distinct channels among rows with `multipleNum >= BEAT` (Review Focus 3).
  - `rising(rows: Row[], day, kind: 'long'|'short') -> boolean`: any beating row posted within `RISING_DAYS[kind]` days of `day`.
  - `isNew(game: { roblox?: number, steam?: number, firstSeen?: string }, ctx: { charts, players, day, notNew: string[] }) -> { ok: boolean, why: string }`: true when created or released within `NEW_DAYS`, or first seen in our sweeps within `NEW_DAYS`, or players at least doubled over 30 days of our own reads; false when the game's name is in `config/not-new.json`.
  - `notForUs(item, list) -> string | null` (a matching entry's label).
  - `gateItem(item, ctx) -> string[]` (problems, in words): proof minimums per section (with the `BIG_SINGLE` paths for `shorts` and `games`, where `games` also needs `item.corroboration` naming a Steam or Twitch pull), newness for `roblox` and `games`, rising, excluded proof rows, not-for-us, ViewStats-only for every section but `trends`, GTA rules, `item.action` present (one of `play`, `build`, `channel`: the design's actionability check), and for every `allout-game` pitch an `item.onAllOut` that is `"none"` or the name of a game present in the newest `allout-games.json` pull (when it names one, the verdict must contain that name).

- [ ] **Step 1: Write the failing tests** with small in-memory rows:
  - `three channels at 2x or more pass roblox; two do not`
  - `the same channel three times counts once` (Review Focus 3)
  - `a 5.1x Short alone passes shorts; a 4.9x Short alone does not`
  - `a 6x games video passes only with a corroboration entry`
  - `nothing beating posted in the last 5 days fails rising (long) and 3 days (short)`
  - `Bee Swarm Simulator fails isNew` (it is in `config/not-new.json`)
  - `a Roblox game created 40 days ago passes isNew`
  - `a games-section item with any non-ViewStats source fails; a trends item with one passes and is flagged`
  - `a GTA ssundee pitch fails; a second plus GTA pitch fails`
  - `an item matching not-for-us "mobile-ad puzzle games" fails`
  - `an item with no action fails`
  - `an allout-game pitch without onAllOut fails; onAllOut naming a game not in the pull fails`
- [ ] **Step 2: Run** `node --test test/daily-gates.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `gates.mjs`. Seed `config/not-new.json` with `["Mario Kart World", "Bee Swarm Simulator", "Bloons TD 6"]`, and `config/not-for-us.json` with `[{ "label": "mobile-ad puzzle games", "words": ["mobile ad", "pull the pin", "save the dog"] }, { "label": "publisher trailers", "words": ["trailer", "announcement"] }, { "label": "established game update", "words": ["update", "patch notes"] }]`. `isNew` reads Roblox creation dates from the newest `data/pulls/*/roblox-charts.json` and `players.json`, and Steam release dates from `players.json` where present.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Gate.**

### Task 4: The format bank and pitch checks

**Files:**
- Create: `lib/daily/formats.mjs`, `data/formats.json`
- Test: `test/daily-formats.test.mjs`

**Interfaces:**
- Produces:
  - `data/formats.json`: `[{ id, pattern, kind: 'video'|'game'|'short', proof: [{ id, channel, multiple, source }] }]`.
  - `loadFormats() -> Format[]`.
  - `checkPitch(pitch: { audience, title, line, format }, ctx: { formats, sourceTitles: string[] }) -> string[]`: the format must exist with at least one proof video; the audience must be one of `AUDIENCES`; `title` and `line` within `TAP_LINE_WORDS`; the title must not be a one-word swap of any source title (word sets differ by 1 or fewer gives a problem); no banned theme words (reuse `lib/themes.mjs`).
- [ ] **Step 1: Write the failing tests:** `a pitch whose format is not in the bank fails`; `"I Turned Every Brainrot Into Candy" against source "I Turned Every Animal Into Candy" fails as a one-word swap`; `a pitch for audience "allout-game" titled after an existing game's name fails` (title contains a not-new name); `a valid pitch passes`.
- [ ] **Step 2: Run** `node --test test/daily-formats.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `formats.mjs`. Seed `data/formats.json` with the formats the existing weekly sets already proved: at least "last one standing on [hazard] wins" (game), "every [X] into [Y]" (short), and the All Out channel's Snipe a Dino format, each with proof video ids taken from `sets/2026-12-14.json` and `data/pulls/2026-12-14/ssundee-uploads.json`. No made-up multiples: copy them from the source rows, and leave out any format without one.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Gate.**

### Task 5: Carry-over between reports

**Files:**
- Create: `lib/daily/carry.mjs`
- Test: `test/daily-carry.test.mjs`

**Interfaces:**
- Consumes: `rules.mjs`, `rising` from Task 3.
- Produces: `carryReport(prev: Report | null, draft: Draft, day, ctx) -> { items: Item[] (each with found, age), dropped: [{ id, why }], problems: string[] }`. Rules (the limits count from the first report that held the item, never from video post dates): `found` comes from `prev` when the same `id` was in the previous report, else `day` (Review Focus 4: an id absent from the previous report restarts). `age = days(found, day) + 1`. Age over `CARRY_NORMAL` needs `rising`; age over `CARRY_MAX` also needs `item.keepReason` (a one-line string) and 2+ channels beating in the rising window, else a problem. An item marked `made: true` (SSundee or the All Out channel posted on it) moves to `alreadyMade`.
- [ ] **Step 1: Write the failing tests:** `first report: every item is found today, age 1`; `found date carries from the previous report`; `an item missing yesterday and back today restarts its found date`; `day 11 without rising is a problem`; `day 15 without keepReason is a problem`; `made items move to alreadyMade`.
- [ ] **Step 2: Run** `node --test test/daily-carry.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `carry.mjs`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Gate.**

### Task 6: Compile, check and publish a report

**Files:**
- Create: `lib/daily/compile.mjs`, `tools/daily.mjs`
- Modify: `package.json` (scripts), `config.json` (add the All Out channel under `channels`: `"allout": { "name": "All Out", "handle": "@playallout", "url": "https://www.youtube.com/@playallout" }`)
- Test: `test/daily-compile.test.mjs`

**Interfaces:**
- Consumes: Tasks 2 to 5.
- Draft shape (`reports/drafts/<day>.json`): `{ day, items: [{ id, section, subject, headline, verdict, why, action, onAllOut?, search: [query], proof: [videoId], game?: { roblox?, steam?, name }, outside?: [{ text, url }], corroboration?: { pull, value, url }, keepReason?, made?, pitches: [{ audience, title, line, format }] }] }`.
- Produces:
  - `compileReport(draft, ctx) -> { report, problems: string[] }`. `report` is `{ day, title, legend, sections: [{ id, title, items, empty }], alreadyMade, excluded, headline }`. Each item gains `proofRows` (with badge text `"<multiple>x their normal"`, url, thumbnail url `https://i.ytimg.com/vi_webp/<id>/sddefault.webp`, posted), `channelsSoFar` (from the newest `searches.json` answer for the item's `search` queries, else the proof's distinct channels with the label "in the sweep"), `found`, `age`, and `flagged` (trends with `outside`). The `headline` is the first item's headline, or `Nothing new worth chasing today.` A missing proof id is a problem that names the item and the id (Review Focus 2).
  - `faceWords(item) -> number`: the words on the face (headline + verdict + pitch titles); over `FACE_WORDS` is a problem.
  - `dayTitle(day) -> 'Wed 16 Dec 2026'` from a UTC date, so the weekday is always right.
  - `tools/daily.mjs` commands: `candidates <day>` (prints excluded counts, then the non-excluded rows grouped by channel count, to help write the draft); `check <day>` (prints problems or `No problems.`); `publish <day>` (refuses on problems, writes `reports/<day>.json` and `research_notes/Daily <day>/excluded.json`, runs the build); `replay` (Task 10).
  - `package.json` scripts: `"day:candidates": "node tools/daily.mjs candidates"`, `"day:check": "node tools/daily.mjs check"`, `"day:publish": "node tools/daily.mjs publish"`, `"day:replay": "node tools/daily.mjs replay"`.
- [ ] **Step 1: Write the failing tests:** `dayTitle('2026-12-16') === 'Wed 16 Dec 2026'`; `a draft with an unknown proof id gives a problem naming it`; `an item over 25 face words gives a problem`; `four pitches for one audience give a problem`; `a draft with no items compiles to four empty sections with the EMPTY line` (Review Focus 5); `badge text reads "3.2x their normal"`.
- [ ] **Step 2: Run** `node --test test/daily-compile.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `compile.mjs` and `tools/daily.mjs`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Gate.**

### Task 7: The report pages

**Files:**
- Create: `lib/daily/render.mjs`, `site/daily.css`
- Test: `test/daily-render.test.mjs`

**Interfaces:**
- Consumes: `report` from Task 6; `esc` and `page` from `lib/render.mjs`.
- Produces:
  - `reportPage(report, { reports }) -> html`: header (brand, `dayTitle`, "Past reports" link to `/reports/`), the `LEGEND` line, the four sections in `SECTIONS` order, each card a `<details>` whose `<summary>` is the face (section label, headline, `Found <d Mon> · day <age>` (from the item's `found`, the first report that held it, never a post date) or `New today`, `<n> channels have posted on it`, proof strip of up to 4 badges, verdict, pitch lines each tagged with its audience), and whose body is the five fixed tap parts (proof videos up to `TAP_PROOF_MAX`, why now, the format with its proof links, the pitches with their lines, the carry history line; plus `FLAG` + text when flagged). Then the "Already made" line. No other element types. `<main>` carries the attribute `data-daily-report` (Task 9 reads it).
  - `pastReportsPage(reports) -> html`: newest first, each `dayTitle` plus `headline`, linking `/reports/<day>/`.
- [ ] **Step 1: Write the failing tests:** `the face holds no number except badges and the channel count` (strip badges and the count; assert no `/\d/` remains in the summary text other than the dates); `every badge reads "x their normal"`; `the legend appears once`; `an empty section shows exactly "Nothing new worth chasing today."`; `no "!" and no em dash anywhere in the page`; `past reports list newest first`; `a flagged trends card shows "Outside ViewStats" on the face and the full flag line only inside`.
- [ ] **Step 2: Run** `node --test test/daily-render.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `render.mjs` and `daily.css` (cards in the summary's visual style: reuse the colours and font from `glance/style.css`, one column on phones).
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Gate.**

### Task 8: The build serves the report

**Files:**
- Modify: `tools/build.mjs`, `lib/render.mjs` (the navigation helpers only), `lib/glance-render.mjs` (the navigation only)
- Test: `test/daily-build.test.mjs`

**Interfaces:**
- Consumes: `reportPage`, `pastReportsPage` from Task 7.
- Produces: when `reports/*.json` exist, the build writes the newest report to `index.html` and `summary/index.html` (after `writeSummary`, overwriting both), each report to `reports/<day>/index.html`, and `reports/index.html`. The weekly pages keep their addresses. The "Past weeks" button, the Research link and the one-off tabs are removed from every page's navigation; the weekly pages' own switch between Summary and In-Depth stays. `weeks/index.html` stays (unlinked). With no reports, the build is unchanged.
- [ ] **Step 1: Write the failing test** `daily-build.test.mjs`: builds into a temp copy with one fixture report, then asserts `index.html` and `summary/index.html` contain the report's `dayTitle`; `reports/index.html` exists; `week/2026-12-14/ssundee/index.html` still exists; no built page contains `href="/weeks/"` or `href="/research/"`. (Follow the temp-build pattern of the existing build tests in `test/`.)
- [ ] **Step 2: Run** `node --test test/daily-build.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** the build hook, and drop the links from the navigation helpers.
- [ ] **Step 4: Run.** Expected: PASS. Also run `node tools/build.mjs`: it prints the built page count without errors.
- [ ] **Step 5: Gate.**

### Task 9: The deploy checks a report front page

**Files:**
- Modify: `lib/glance-build.mjs` (`builtShape`, `sendProblem`), `tools/deploy.mjs` (front-page expectation and the pair check)
- Test: `test/daily-deploy.test.mjs`

**Interfaces:**
- Produces: `builtShape(dist)` also returns `daily: boolean` (the front page carries `data-daily-report`; Task 7's `reportPage` sets that attribute on `<main>`). `sendProblem` returns no problem for a daily front page whatever `summary_first` says (the switch still governs a build with no reports). `deploy.mjs`: when `shape.daily`, `expected` is the newest report's `dayTitle`, and `pairProblems` is skipped for the front page. Everything else in deploy is unchanged.
- [ ] **Step 1: Write the failing tests:** `builtShape sees a daily front page`; `sendPlan does not refuse a daily build while summary_first is true`; `sendPlan still refuses a weekly full-first build while summary_first is true` (the existing rule holds); `an all-empty report's front page carries its day title` (Review Focus 5).
- [ ] **Step 2: Run** `node --test test/daily-deploy.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Gate**, then a preview only: `npm run deploy` (no `--prod`). Expected: `Preview is up and passed its checks`. Do not publish.

### Task 10: Replay acceptance and the procedure

**Files:**
- Create: `test/daily-replay.test.mjs`, `DAILY.md`
- Modify: `tools/daily.mjs` (the `replay` command), `README.md` (one paragraph pointing to `DAILY.md`), `WEEKLY.md` (top line: retired, see `DAILY.md`)

**Interfaces:**
- Consumes: everything above.
- Produces: `replay` runs the gates over the real sweeps `2026-12-02`, `2026-12-02-ssundee`, `2026-12-14-ssundee`, `2026-12-14-month`, `2026-12-14-topics`, with candidate items built automatically for the named subjects (`DONT SLIP`, `Jupiter Incident`, `Untangle the Internet`, `Meccha Chameleon`, `Mario Kart World`, `Bee Swarm Simulator`, `Bloons TD 6`, `mobile ad puzzle`), each from the sweep rows whose titles name it. It prints one line per subject: section, channels at 2x or more, rising or not, verdict (passes / fails: reason).
- [ ] **Step 1: Write the failing test** `daily-replay.test.mjs` (skipped when the Outlier Trends data folder is missing): `Mario Kart World, Bee Swarm Simulator, Bloons TD 6 and mobile ad puzzle all fail`; `every named subject gets a printed verdict`; `no excluded row (trailer, codes, tutorial) is counted toward any subject`.
- [ ] **Step 2: Run** `node --test test/daily-replay.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `replay`. Write `DAILY.md`: the procedure from the spec's "Making a report" (sweeps long and Shorts with their exact settings, `day:candidates`, writing the draft, `day:check`, `day:publish`, a cold read by a fresh subagent briefed as a skeptical reader with the four rejected card kinds, fixes, `npm run deploy -- --prod` with up to three tries on Netlify's "Error while running build", then tell the owner plainly that it is live). Include the copy rules, the not-for-us and not-new lists, and that older sweeps may be cited where relevant but "rising" is judged on today's.
- [ ] **Step 4: Run** `node --test test/daily-replay.test.mjs`, then `npm run day:replay`. Expected: PASS; the printed verdicts. Paste them into the final report to the owner.
- [ ] **Step 5: Gate.**

### Task 11: The first real report

**Files:**
- Create: `reports/drafts/<today>.json`, `reports/<today>.json` (by `day:publish`)

- [ ] **Step 1:** Run a fresh long sweep and a fresh Shorts sweep in the signed-in browser pane (`COLLECT.md` settings), extract both, `node tools/check.mjs` passes for each (in `D:\Claude\outlier-trends`).
- [ ] **Step 2:** Run the pulls the gates read: `node tools/pull-roblox-charts.mjs`, `node tools/pull-players.mjs`, `node tools/pull-allout.mjs`, `node tools/pull-channel.mjs ssundee`, `node tools/pull-channel.mjs allout`. After the draft names its items (Step 3), `npm run day:searches <today>` then `node tools/pull-search.mjs --only audience --extra reports/drafts/<today>.search.json` (no date argument) with every item's `search` queries, so "N channels have posted on it" counts real uploads; then `day:check` again.
- [ ] **Step 3:** `npm run day:candidates <today>`, write the draft (every Roblox item carries `game.roblox`, every outside game `game.steam` where it has one, so the newness gate can read real dates), `npm run day:check <today>` until `No problems.`
- [ ] **Step 4:** `npm run day:publish <today>`, preview with `preview_start` (`idea-lab-site`), screenshot the front page.
- [ ] **Step 5:** Cold read by a fresh subagent (skeptical reader, shown the four rejected card kinds); fix or cut each finding; `day:check` and the Gate again.
- [ ] **Step 6:** `npm run deploy -- --prod`. Expected: `Published and checked` and `The live front page shows: <dayTitle>`. Tell the owner plainly it is live.
