# Thursday rehearsal: the update run of 17 Dec 2026 (week of 14 Dec)

Done on paper on 14 Dec 2026. Nothing was changed, claimed, pulled or deployed. Read in full:
the task prompt (`C:\Users\you\.claude\scheduled-tasks\idea-lab-weekly-set\SKILL.md`, edited 14 Dec 15:22)
and `WEEKLY.md`; then the source of `tools/run.mjs`, `lib/run.mjs`, `lib/record.mjs`, `tools/evidence.mjs`,
`tools/pull-market.mjs`, `tools/pull-search.mjs`, `tools/gather.mjs`, `tools/deploy.mjs`, `tools/week.mjs`,
`lib/set.mjs` (GTA, ViewStats, twenty), `lib/carry.mjs`, `lib/fresh.mjs`, `lib/backed.mjs`, `lib/glance-render.mjs`,
the headers of every other tool named, `D:\Claude\outlier-trends\COLLECT.md` and
`D:\Claude\ssundee-idea-lab\pipeline\daily.ts`.

Commands run (read-only): `node tools/run.mjs`, `npm run week:status`, `node tools/week.mjs check 2026-12-14`,
`npm test`, plus listings. `node tools/radar.mjs --help` was NOT run: the tool has no `--help`, so it would have
run the whole radar and read the web (see item 11).

## What holds today

- `node tools/run.mjs` prints `STOP: the set for the week of 2026-12-14 went online today.` On 17 Dec it will
  print UPDATE (online on 2026-12-14, not today; no claim file; the record's hash matches the set).
- `npm run week:status`: 30 Nov, 7 Dec and 14 Dec are all online and confirmed.
- `node tools/week.mjs check 2026-12-14`: SSundee 20, SSundee Plus 20, All Out games 20, no "short of twenty"
  warnings, `No problems.`, exit 0. First picks: SSundee 1 (mc-trap-tomb-raid), Plus 0, games 2.
- `npm test`: 367 pass, 0 fail.
- Task list: `idea-lab-weekly-set` enabled, next run 2026-12-17T15:19Z (09:19 local). The old
  `idea-lab-thursday-update` and the trend report are disabled, so only one run fires.
- Newest sweep: `outlier-trends\data\2026-12-14-ssundee` (rows, groups, `ssundee` rules, crawlState done), so on
  Thursday it is 3 days old and no new sweep is due: no ViewStats sign-in, no collector paste.
- No STOP files (`data/players-log/STOP` absent, `data/api` absent). The player log task ran today (130 games).
- `pull-market.mjs --new` starts from the newest earlier `market-found.json` (14 Dec, the 900-channel panel),
  so the panel is kept. `pull-search.mjs --new` skips questions answered in the last three pull folders, which on
  17 Dec still include 14 Dec.
- Every path WEEKLY.md names that I checked exists (research_notes folders, test/carried.test.mjs,
  config/passed-games.json, config/watchlist.json, .netlify/state.json, every tool in tools/).
  `config.json` site switches: locked false, summary true, summary_first true.

## The run, step by step, and where it can go wrong

1. `npm run week:start -- --by "the scheduled run"`: UPDATE, claim written.
2. Scan in ssundee-idea-lab (`npm run scan`, about ten minutes) with `npm run daily` beside it. `daily` calls the
   YouTube Data API when a key is saved (`pipeline/daily.ts`, step "youtube"), while WEEKLY lists the scan among
   tools that must never run beside another YouTube reader. Contradiction on paper (item 6).
3. ViewStats: newest sweep is 3 days old, so none is collected. Fine.
4. Update step 1: `week:status`, "read the newest ViewStats sweep and the scan", then `week:radar`,
   `week:risers`, `week:idea-lab`. No tool prints the newest sweep for an update. The only brief is
   `data/briefs/2026-12-14.json`, written 09:24 on Monday, before the 14 Dec sweep existed: its concepts and
   "strong unused outliers" come from the 2 Dec run and lead with GTA 6 (item 1).
5. Candidates are confirmed on their own pages and screened (`node tools/screen.mjs`).
6. Draft edits: add 0 to 5 games with `added`, read the direction of every idea already in the set and take out
   any whose wave has turned. Nothing fresh exists to read that direction from at this point (item 2). A take-out
   leaves a section at 19 and the check then warns "short of twenty", while the prompt's FULL text and the top of
   WEEKLY say "keep going until twenty" with no update exemption (item 3).
7. Evidence, the four commands in order, then `pull-wiki`. `pull-allout` is not among them (item 8).
8. `node tools/week.mjs check 2026-12-14` until `No problems.`; publish; preview; deploy; `week:done`; push line;
   closing message.
9. Preview check (full-run step 9): it looks for "New this week". An added idea says "New Thursday"
   (`lib/fresh.mjs`), and with only 4 games open on the summary (`GAMES_OPEN`), added games usually sit inside
   "More game ideas" (item 5).
10. Deploy: its only content check is that the front page shows "Week of 14 Dec", which Monday's live version
    already shows, so it cannot tell whether the update itself went up (item 5).
11. If the deploy stops after `week:publish` wrote a new `sets/2026-12-14.json`, the record no longer matches, and
    any later `week:start` that week says FULL (item 4).

Rules that do not bite on Thursday: the one-report carry-over (only Monday's `week:carry` applies it; Thursday
additions carry once to 21 Dec, which `lib/carry.mjs` handles), the GTA rule (lanes stay untouched unless
something is wrong; the check refuses GTA outside Plus), the games-readability rule (no new visible fields).

## Findings, most important first, with replacement text

### 1. The update has no fresh read of the sweep (stale brief)

Monday's brief was gathered before the 14 Dec sweep (brief 09:24, run start 09:19; its freshness lines say the
sweep was 12 days old) so its concepts are the 2 Dec ones. The update cannot "read the newest sweep" from it, and
running `week:gather` would refit and overwrite the brief, which the update does not allow for.

SKILL.md, AN UPDATE RUN, step 1, replace "Read the newest ViewStats sweep and the scan first." with:
"Read the newest ViewStats sweep and the scan first. Read the sweep in its own folder, the newest
D:\Claude\outlier-trends\data\<day>-ssundee: its groups.json (the ssundee view first) and rows.json. Do not
rely on this Monday's brief for it, which may have been gathered before the sweep, and do not run week:gather
on an update."

WEEKLY.md, The Thursday update, step 0, replace with:
"0. Read the newest ViewStats sweep and this run's channel scan first. Read the sweep in its own folder
(`D:\Claude\outlier-trends\data\<day>-ssundee`, `groups.json` with the `ssundee` view first, then `rows.json`),
not from Monday's brief, which may predate it. Collect a new sweep only when the newest is more than a week old
("ViewStats first")."

### 2. "Has its wave turned down since Monday" has nothing fresh to be read from

`pull-search.mjs --new` skips every question answered on 14 Dec, so existing ideas get no new views data;
`pull-players.mjs` is the only fresh read of existing ideas, and the procedure runs it after the take-out
decision. The run will either judge on Monday's numbers or improvise searches.

SKILL.md, AN UPDATE RUN, step 1, add at the end:
"Then run `node tools/pull-players.mjs <this Monday>` so every idea's player count is read today, before any
idea is judged."
SKILL.md, step 3, first bullet, replace "Read the direction of every idea already in the set: take out any whose
topic has clearly gone or whose wave has turned down since Monday" with:
"Read the direction of every idea already in the set from what is fresh today: its players (today's read against
Monday's), the scan, and the radar. Views on its videos were read on Monday and are not read again on an update.
Take out an idea only when that fresh read clearly shows its topic has gone or its wave has turned down since
Monday"
WEEKLY.md, The Thursday update, step 2, replace "Then read the direction of every idea already in the set: one
whose proof has gone or whose wave has turned down since Monday is "now wrong" and comes out" with:
"Then read the direction of every idea already in the set from what is fresh today (its players read today
against Monday, the scan, the radar; the views were read on Monday and are not asked again): one whose proof has
gone or whose wave has clearly turned down since Monday is "now wrong" and comes out"
And in step 3, move `node tools/pull-players.mjs <monday>` to step 1 (after `npm run week:status`), and keep
the other three commands in order.

### 3. The twenty rule has no update exemption

Top of WEEKLY ("Keep researching until each section has twenty") and SKILL FULL step 5 ("Keep going until each
has twenty") read as standing rules. On Thursday a take-out leaves 19 and the check warns "short of twenty",
which invites a refill search across the lanes the update is told to leave alone; adding games makes 21 to 25,
which nothing says is fine.

SKILL.md, AN UPDATE RUN, add after step 3:
"The twenty in each section is the full run's target, not the update's. An update never researches to refill a
section: when it takes an idea out, the section may stand under twenty, and the check's "short of twenty" warning
is then expected and said in the closing message. Added games may take the games section past twenty. Never take
a sound idea out to stay at twenty."
WEEKLY.md, the bold sentence near the top, replace "Keep researching until each section has twenty:" with
"On a full run, keep researching until each section has twenty (the Thursday update does not refill; see its
step 2):"
WEEKLY.md, The Thursday update, step 2, add at the end:
"The update never researches to reach twenty: a section left under twenty by a take-out stays there until Monday,
and added games may take the games section past twenty."

### 4. A failed or half-done update turns the next start into a FULL run of the same week

`lib/run.mjs` treats the week as not online whenever `sets/<monday>.json` no longer matches the hash that went
online. After `week:publish` and a failed deploy (or anyone publishing locally mid-week), `week:start` says FULL,
and the FULL path runs `week:carry` (draft exists), `week:gather`, a plain `week:evidence` and "write twenty".

Code fix (for a normal session, not the run): in `tools/run.mjs`, pass `online` as `entry.online.on` whenever
`entry.online` exists, and add an `online_changed` note so `whichRun` answers
"UPDATE: an earlier version of the set for the week of <week> went online on <day>; the set has changed since and
is not online as it now stands. Do the update, then publish and deploy."
Doc fallback, SKILL.md under FULL, add:
"If FULL is printed but `npm run week:status` shows this week was online on an earlier day (a later version was
written and not put online), do the update instead, by "The Thursday update", and deploy it."

### 5. The update's own look and the deploy check do not see the update

SKILL.md FULL step 9 asks for a tile saying "New this week"; an added idea says "New Thursday", and with four
games open most added games sit inside "More game ideas". The deploy only checks that the page shows "Week of
14 Dec", which the old version passes too.

SKILL.md, AN UPDATE RUN, step 5, replace "Then do steps 8 to 11 of a full run" with:
"Then do steps 8 to 11 of a full run. In step 9 on an update, check instead that each added game's card says
"New Thursday" (open "More game ideas" if it is not among the first four) and that anything taken out is gone.
After step 10, open https://the-idealab.netlify.app/summary and confirm the same "New Thursday" card is live: the
deploy's own check only sees the week's date, which Monday's version already shows."

### 6. `npm run daily` reads YouTube beside the scan

`daily` calls the YouTube Data API with the saved key; WEEKLY says no two YouTube readers at once and names the
scan as one. The scan reads ViewStats channel pages.

SKILL.md, THE SCAN, replace "Never run any other YouTube-reading tool while the scan is running." with:
"`npm run daily` is the one tool allowed beside the scan (it uses the YouTube Data API key, not public pages).
Never run any other YouTube-reading tool while the scan is running."
WEEKLY.md, step 0, replace "Nothing else reads YouTube or ViewStats while the scan runs." with:
"Apart from `npm run daily` (the YouTube Data API, with the key), nothing else reads YouTube or ViewStats while
the scan runs."

### 7. The brief tells a full run to check the paused trend-report task (affects Monday 21 Dec)

Today's brief has `! Daily trend report: 7 days old. The weekday Idea Lab task writes it; check that task ran.`
That task is paused by the owner, and SKILL says a `!` line is done first while also forbidding touching any
other scheduled task.

Code fix in `tools/gather.mjs`, the "Daily trend report" freshness line: drop it, or change its fix text to
"The weekday trend report is paused (owner, 7 Dec 2026); nothing to do."
SKILL.md, FULL step 1, after "If a line starts with `!`, do what it says first.", add:
"Except: a line about the daily trend report is expected while that task is paused; never resume or run it."

### 8. The update does not refresh the All Out game list

The "already on All Out" gate and every `{ao:ID}` use Monday's `allout-games.json`; `evidence.mjs --no-pull`
skips `pull-allout.mjs`, which reads no network.

SKILL.md step 3 and WEEKLY Thursday step 3, change the list to five commands:
"`node tools/pull-search.mjs <this Monday> --new`, `node tools/pull-market.mjs <this Monday> --new`,
`node tools/pull-players.mjs <this Monday>` (if not already run in step 1), `node tools/pull-allout.mjs` (no
network: it copies today's All Out list, so the "already on All Out" check and {ao:...} use today's games), then
`node tools/evidence.mjs <this Monday> --no-pull`."

### 9. Can an added idea be a first pick?

Nothing says. A first pick needs the full game case and "two or three" per section.
SKILL.md step 3, first bullet, add: "An added idea is `more`, never `first`: the first picks stay Monday's
unless one of them comes out, and then none replaces it until Monday."

### 10. The 10-day age test on Monday's sweep rows

A sweep row's age is counted from the day it was collected ("4 days ago" on 14 Dec is 7 days old on 17 Dec).
WEEKLY "Still rising", first bullet, replace "(the sweep row's age)" with
"(the sweep row's age plus the days since that sweep was collected)".

### 11. `node tools/radar.mjs --help` is not a help command

The radar reads only a week date and `--draft-watchlist`; anything else is ignored and the full radar runs
(watchlist feeds, Wikipedia, keyed sources). Not a doc error, but worth knowing before treating it as read-only.

### 12. Smaller points

- Monday's scheduled run started 09:19 and wrote the brief at 09:24, so it did not scan and collect the sweep
  before gathering; the scan-first prompt text is dated 15:22 today. Thursday is the first run of this prompt.
- WEEKLY Thursday step 1 lists `week:radar` and `week:risers` but not `week:idea-lab`; SKILL lists all three.
  Replace WEEKLY step 1's first sentence with: "`npm run week:status`, then `npm run week:radar`,
  `npm run week:risers` and `npm run week:idea-lab`, and read what is new since Monday."
- WEEKLY Thursday steps 4 and 5 both run `week:done` on the nothing-changed path. Replace step 5's start with:
  "5. If it was put online, `npm run week:done`."
- `gtaProblems` reads title, video_title, game, topic name and format only, not `tags` or `history` (a Plus idea
  tagged "GTA 6" with a plain title would pass). Code fix: add `idea.tags` and `idea.history?.key` to the fields
  it tests.
- The `idea-lab-site` preview entry lives in `D:\Claude\.claude\launch.json`, not in the project folder; whether
  a session started in `D:\Claude\idea-lab-site` finds it was not tested. Step 9 is skippable, so this cannot
  stall the run.
- When a sweep is due (Monday 21 Dec), COLLECT asks for the browser pane to be shown and kept in front for up to
  45 minutes, unattended, while the owner may be at the PC. Not due Thursday.
- The 8-hour claim: Monday's run went online about six hours after it started. A slower full run would let its
  claim lapse; only matters if a second run starts that day.
