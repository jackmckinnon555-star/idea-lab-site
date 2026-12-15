# Procedure audit, 14 Dec 2026

Read in full: `WEEKLY.md`, `README.md`, the scheduled task's `SKILL.md`, `outlier-trends/COLLECT.md`,
the memory notes `feedback_idea_lab_viewstats_first.md` and `project_idea_lab_site.md`. Also read, to
check claims: `lib/set.mjs` (`viewstatsProblems`, `shortSections`), `tools/gather.mjs`, `lib/carry.mjs`,
and the `slices.json` and `groups.json` of the three 14 Dec sweeps in `outlier-trends/data`.
Nothing was edited. Most important first.

Two facts from the code that change several findings:
- `week:check` already enforces decisions 2 and 3 (`viewstatsProblems` in `lib/set.mjs`): an idea in a
  lane or the games section that cites fewer than two different sweep videos as `{m:ID}` (in
  `why_now`, `case` or `outside`) fails unless its caution starts with `Not aligned with evidence from
  ViewStats: `, and one that cites two or more fails if it carries that caution. It counts only
  sweep rows (`from === 'outliers'`), not channel-scan videos, and it cannot tell whether the two are
  on the idea's own game.
- The twenty is a warning (`shortSections`), and it counts every idea in the section, including the
  ones that will fold under "Not backed yet".

---

## 1. WEEKLY.md, lines 78 to 81 ("How", the sweep settings): the loose keyword is still in the recipe

**Problem.** `queries: ['roblox', 'minecraft', 'fortnite', 'gta 6']`. On 14 Dec the `gta 6` keyword set
aside 1,932 unrelated videos (`2026-12-14-ssundee/slices.json`) for 4 kept ones. A loose keyword keeps
splitting, so the next unattended run will burn its 45 minutes on it and may then throw the sweep
away. The settings also leave `range` to the default, give the output folder as a relative path that
reads as inside idea-lab-site, and send the run to COLLECT step 9, which starts a server.

**Replace the "How" bullet with:**

> - **How.** `D:\Claude\outlier-trends\COLLECT.md`, steps 1 to 8, then `node tools/check.mjs` in that
>   folder (skip step 9: a run starts no server). One search at a time, with
>   `window.__otcfg = { key: 'ots<MMDD>', range: '7d', s0: 2, v0: 20000, u0: 0, cats: [20], all: false,
>   queries: ['roblox', 'minecraft', 'fortnite'] }`, a key no earlier run used, into
>   `D:\Claude\outlier-trends\data\<YYYY-MM-DD>-ssundee`. Never add a loose keyword: a game name that is
>   also an ordinary phrase, or a release everybody talks about (on 14 Dec 2026 `gta 6` brought back
>   1,932 unrelated videos, sport and news among them, for 4 that counted). The three above end on
>   their own in a 7-day sweep. Write the `ssundee` view in `groups.rules.mjs` (COLLECT, "The SSundee
>   fit view"): the brief reads its concept groups first. Show the browser pane first: collection
>   stops while the window is hidden.

## 2. WEEKLY.md, lines 51 to 56, and SKILL.md line 30: the one-outlier escape hatch contradicts the rule and the check

**Problem.** WEEKLY opens with "Every idea cites its ViewStats outlier score", which leaves no room for
the ideas decision 3 allows, and closes with "A game with only one is not led by ViewStats: pick
another, or say plainly that ViewStats shows a single video on it". An idea that "says plainly" without
the exact caution fails `week:check`. It also calls channel-scan videos possible leads, but the check
counts only sweep videos. SKILL line 30 says an idea cites "its ViewStats outlier score" (one).

**Replace WEEKLY lines 50 to 56 ("Where a sweep or scan video fits..." to "...a single video on it.") with:**

> Where a sweep video fits an idea, it is the `lead`. **Two outliers or none** (owner, 14 Dec 2026): an
> idea is backed by ViewStats only when its `why_now` cites at least two different sweep videos on its
> own game or format, each as `{v:ID}, {m:ID} its channel's normal on ViewStats`, and those are its
> `lead` and `proof`. One alone never counts. A channel-scan video may be cited as well, but it is not
> one of the two: the check counts only videos from an Outliers sweep. An idea with fewer than two is
> written as "ViewStats is the most credible source, not the only one" says below, with the caution
> that starts `Not aligned with evidence from ViewStats: `. The check counts the sweep videos cited
> (in `why_now`, `case` or `outside`) and refuses either case written the wrong way; it cannot see
> whether the two are on the idea's own game, so that part is yours.

**Replace SKILL.md line 30's second sentence ("Every idea cites its ViewStats outlier score ({v:ID}, {m:ID} on a sweep video), as WEEKLY.md says.") with:**

> Every idea cites two or more different ViewStats sweep videos on its own game or format, each as
> {v:ID}, {m:ID}, never one alone. An idea that cannot is allowed only on the other sources WEEKLY.md
> lists, and its caution starts exactly "Not aligned with evidence from ViewStats: ". Check every
> idea's direction as "Still rising, not just big" in WEEKLY.md says: no wave already on the downswing.

## 3. WEEKLY.md, lines 58 to 63, and the rules that let a falling wave stay (lines 266 to 276, 353 to 354, 909 to 910)

**Problem.** Decision 4 is "no wave already on the downswing". WEEKLY says "A wave that is falling is
never a first pick", which still lets it in as a "more" idea; only "clearly past its peak" is left out.
Lines 266 to 276 keep "Past its peak, still big" and "cooling" games under "more" with no direction
test, and line 909 lets "Numbers lean against" stay under "more". The check itself is vague ("outliers
in the last 7 to 10 days") and says nothing of where each reading comes from, the age effect on new
videos, or a 30-day sweep.

**Replace WEEKLY lines 58 to 63 with:**

> **Still rising, not just big** (owner, 14 Dec 2026: "Be very careful about flagging a 7 day trend like
> Jupiter 2011 that is already on the downswing"). A month of outliers can make a wave look alive after
> it has peaked. Before any idea goes in, read its direction now, and write it in `why_now` in plain
> words:
> - at least one of its cited sweep videos is 10 days old or less on the day of the run (the sweep
>   row's age);
> - the views on its uploads of the last 30 days are at least level with the 30 before (the reach
>   line the check prints for the topic, or the dated searches by upload age);
> - its players are level or rising where they are logged, compared Monday with Monday (a weekend lifts
>   every Roblox game) from `data/players-log/` and a live read.
> Videos from the last 7 days always look smaller than older ones, because they have had less time:
> count a fall only when it is large or something else backs it (players dropping, a creator's own
> follow-up doing worse). A wave that is falling is left out, not kept lower down: name it in the
> section's `left_out` (games) or its `intro` (lanes) with one line of why. A **30-day sweep** is
> collected only as an extra, never in place of the 7-day one, and nothing from it leads an idea until
> this check has been done; a video there may be four weeks old and the wave already gone.

**Add at the end of WEEKLY line 269 ("...never a first pick.") and line 276 ("...not on the trend's audience."):**

> Either way it stays only while its 30-day direction is level or rising ("Still rising, not just
> big"); a falling one is left out.

**Replace WEEKLY lines 909 to 910 with:**

> "No clear read yet" is normal for a new game. "Numbers lean against" is a warning to keep, not hide:
> such an idea folds under "Not backed yet" with its reason, and it never counts toward the twenty.

## 4. WEEKLY.md, steps 1 and 2 (lines 145 to 215), and SKILL.md steps 1 and 2 (lines 28 to 30): ViewStats is read after the radar

**Problem.** "ViewStats first" says the sweep's concept groups are read before anything else, but in
both files step 1 runs the radar, both riser lists, the wide sweep and the screen, and only step 2 reads
the brief where the concept groups and unused outliers are printed. A run that follows the numbers
builds its candidate list before it has looked at ViewStats.

**Replace WEEKLY step 2's heading line and move step 2 directly after `npm run week:gather` in step 1, so step 1 reads:**

> 1. **Gather, then read ViewStats.** `npm run week:gather` reads both channels' public feeds, copies
>    new research into the archive, refits the models and writes `data/briefs/<monday>.json`. Read the
>    brief before running anything else: how fresh each input is, what he has posted since the last
>    set, which earlier ideas he went on to post, the title words beating normal, the newest sweep's
>    concept groups and the strongest outliers no earlier set was built on. If a line starts with `!`,
>    do what it says first, or say it in the set's `summary`. Write the first list of candidates from
>    the sweep and the scan, with the sweep videos each one would cite.
> 2. **Then the other lists, to fill gaps.** `npm run week:radar`, `npm run week:risers`,
>    `npm run week:idea-lab`, the wider sweep and the screen, as below.

(The radar, riser, wide-sweep and screen paragraphs then follow under step 2 unchanged.)

**In SKILL.md, swap steps 1 and 2:** step 1 becomes `npm run week:gather` plus "read the brief's sweep
concepts and strongest unused outliers, then the channel scan, and list candidates from them first";
step 2 becomes the radar, risers, idea-lab, wide sweep and screen.

## 5. WEEKLY.md, "The Thursday update" (lines 610 to 636): none of the 14 Dec rules are in it

**Problem.** The section never mentions ViewStats (reading Monday's sweep, or collecting one when the
newest is over a week old), the two-outlier rule, the caution, or the direction check; its gates are
only "screened, a contest with a winner, and not a game All Out already has". It does not say that a
lane idea now on the downswing counts as "now wrong", and it has no exit for "nothing changed" and no
`week:done` (SKILL has both; a by-hand run reading WEEKLY would miss them). The ban on a plain
`week:evidence` is right and stays.

**Replace steps 1 and 2 with:**

> 0. Read the newest ViewStats sweep and this run's channel scan first. Collect a new sweep only when
>    the newest is more than a week old ("ViewStats first").
> 1. `npm run week:status`, then `npm run week:radar` and read what is new since Monday.
>    `npm run week:risers` does the same for the SSundee page: a game that has started to climb since
>    Monday is one reason to touch a lane section.
> 2. Add the topics that have risen since Monday to the All Out games section, each with
>    `"added": "<today's date>"` so its card says "New Thursday". Every new idea passes every gate
>    Monday's do: two or more sweep videos on its own game cited as `{v:ID}, {m:ID}` (or the
>    `Not aligned with evidence from ViewStats: ` caution and the other sources), still rising by
>    "Still rising, not just big", screened, a contest with a winner, and not a game All Out already
>    has (a hit goes in `already`). Then read the direction of every idea already in the set: one whose
>    wave has turned down since Monday is "now wrong" and comes out, to `left_out` in the games section
>    or named in a lane's `intro`. Leave the lanes alone otherwise. A spotlight `countdown` whose moment
>    has passed comes out. Adding nothing is a fine result.

**Replace steps 4 and 5 with:**

> 4. If nothing in the draft changed, do not publish or deploy: run `npm run week:done` and say so.
>    Otherwise `npm run week:publish`, look at it on port 5195, `npm run deploy -- --prod`.
> 5. `npm run week:done`. Tell the owner it is up, what changed, and ask them to view it and confirm
>    it. A set that has changed since they last confirmed it is waiting for them again.

## 6. WEEKLY.md, "Carrying last week over" (lines 90 to 140), and SKILL.md line 36: carried ideas are not held to the new rules, and the showcase line is stale

**Problem.** The re-read list for carried ideas covers posted, faded, passed moments and dated wording,
but not the two-outlier citation or the direction check, so a 7 Dec idea with one outlier or a wave now
falling could ride through (the check will catch the citation, not the direction). Lines 111 to 112 and
SKILL line 36 say "A showcase tab of our own game and its Shorts tab come along while the ideas are
still unmade", but since 14 Dec `week:carry` leaves behind anything already carried, so they come along
once only (both Ragdoll tabs went on 14 Dec for this reason).

**Add a bullet after WEEKLY line 132 ("...exactly as for a new card."):**

> - **Hold every carried idea to this week's rules.** It needs two sweep videos on its game cited as
>   `{v:ID}, {m:ID}`, or the `Not aligned with evidence from ViewStats: ` caution, and it must still be
>   rising by "Still rising, not just big". A carried idea whose wave has turned down comes out, like a
>   new one would.

**Replace WEEKLY lines 111 to 112 ("A showcase tab ... still unmade.") and the matching sentence in SKILL line 36 with:**

> A showcase tab of our own game and its Shorts tab come along for one week only, like everything
> else, and only while their ideas are still unmade.

## 7. WEEKLY.md, the twenty (lines 18 to 23, 322 to 324, 392 to 404) and SKILL lines 34 to 35: what counts, and when to stop

**Problem.** (a) Line 323 to 324 still says "about 20 backed ideas on the main channel is the aim",
older than "twenty in each of the three sections". (b) Nothing says whether ideas folded under "Not
backed yet" count; the check's warning counts them, so a run could reach twenty by keeping folded ones,
which is padding. (c) "Only when the sources are exhausted" has no end point, so an unattended run can
loop for hours. (d) Lines 395 to 398 give "three places to look, in the order their estimates came out
on 4 Dec" (his catalogue, a hook, a rising game), which contradicts ViewStats first. (e) Line 392 to 393
still names "thirty or more" and "about seven": harmless as history, but they are the old numbers.

**Replace WEEKLY lines 322 to 324 ("So research to replace ... never lower the bar.") with:**

> So research to replace, not to fill: twenty that clear the bar in each of SSundee, SSundee Plus and
> the All Out games is the aim ("Twenty ideas in each section" below), and when fewer clear it, say how
> many and why, never lower the bar.

**Replace WEEKLY lines 392 to 404 (from "**Twenty ideas in each section**" to "...held-out-batch-3.md`).") with:**

> - **Twenty ideas in each section** (owner, 14 Dec 2026: "keep going until we have 20"): SSundee,
>   SSundee Plus and the All Out games. Twenty means twenty put forward: an idea that folds under "Not
>   backed yet" does not count, and the check's "short of 20" warning counts every idea, so count the
>   backed ones yourself. Every one still passes every rule above, no two share a format, and each
>   names the specific videos it comes from. Look in this order: the ViewStats sweeps and the channel
>   scan, then his own back catalogue (a format that beat his normal and that he has not made for a long
>   time), the radar and the two riser lists, then the dated YouTube searches, Roblox's charts and our
>   player log, and Steam. When two ideas ride one wave or use one game, each card says so ("make one of
>   the two"). When a section is short, keep going: widen the search, then the sources, and replace what
>   fails. The sources count as exhausted when every source in that list has been read this run and two
>   passes in a row have added nothing that passes, or when the run has spent six hours on research;
>   then publish what passes and say in the `summary` how many each section has and why. A thin idea may
>   go in when its card says it is thin and why; one the numbers lean against, or whose topic the check
>   reads as faded or falling, does not. Expect each pass to find less than the one before. After the
>   fresh pull, reread every new card's sentences about other channels against the printed evidence.

(The six-hour cap is a proposal: the owner has not named one. Without some cap an unattended run has no
point at which it may stop.)

## 8. WEEKLY.md has no rule for parallel agents; the risk is the shared browser pane and YouTube pacing

**Problem.** "Parallel agents allowed, one draft writer at a time" is only in SKILL line 35 and the
memory note. WEEKLY, which wins, is silent. Unwritten limits that matter: agents share the built-in
browser pane with the run, and a ViewStats sweep stops when its tab leaves the front; and the YouTube
readers must run one at a time ("Never run two of these at once").

**Add to WEEKLY after line 23 ("...a fast-moving topic is fair game."):**

> Several agents may research and write candidates at once (owner, 14 Dec 2026), with these limits:
> one writer of `sets/drafts/<monday>.json` at a time, and each agent writes only its own files under
> `research_notes/`; no agent opens the built-in browser while the sweep is collecting; and no two
> YouTube-reading tools run at once (`screen.mjs`, every `pull-*` tool, `week:evidence`, the scan), so
> agents hand their candidate lists to the run, which screens them one file at a time.

## 9. WEEKLY.md, "The steps" (line 144): the competitor scan is missing

**Problem.** Step 0 says to collect the sweep "After the channel scan has ended", but no step of WEEKLY
starts the scan (`npm run scan` and `npm run daily` in `D:\Claude\ssundee-idea-lab`); only SKILL line 16
does. A run started by hand from WEEKLY skips it.

**Replace WEEKLY line 144 with:**

> 0. **Scan, then collect the ViewStats sweep.** In `D:\Claude\ssundee-idea-lab` run `npm run scan`
>    (about ten minutes, headless, no sign-in; run it again once if it was cut off, carry on without it
>    if it says FAILED) and `npm run daily` while it works. When the scan has ended, collect the sweep
>    ("ViewStats first", above). Nothing else reads YouTube or ViewStats while the scan runs.

## 10. WEEKLY.md, "Stop and carry on without it" (lines 83 to 88): a stopped sweep is left running, and keyword searches in a 30-day sweep do not end

**Problem.** The stop rule does not say to halt the collector, so a crawl abandoned at 45 minutes keeps
reading ViewStats in the pane while the run goes on. It also treats a time-out as a failed sweep, when
COLLECT allows a crawl stopped with only keyword searches left (`keywords-stopped`) to pass `check`. On
14 Dec the 30-day sweep (`2026-12-14-month`) had `roblox` and `minecraft` keyword searches marked
`complete: false`, so "these end quickly" is only true of the 7-day sweep. That sweep also has an empty
`groups.json`, so it adds nothing to the brief's concept groups.

**Replace WEEKLY lines 83 to 88 with:**

> - **Stop and carry on without it** when the page is signed out, ViewStats refuses or challenges (an
>   error page, a CAPTCHA, a limit), the count has not moved for ten minutes, or 45 minutes have
>   passed. Stop the collector first (`window.__crawl.state = 'stopped'`) so nothing keeps reading in
>   the pane. Never sign in, type a password, work around a refusal or try again the same day. If the
>   Gaming searches had all ended and only keyword searches were left, wait about 20 seconds, take the
>   dump and finish steps 6 to 8: COLLECT records it as `keywords-stopped`, which is a whole sweep.
>   Otherwise write no `rows.json`. The set is then written from the scan and the last sweep, and both
>   the summary and the closing message say ViewStats Outliers was missed and how old the last one is.
>   A 30-day sweep's keyword searches do not end on their own (14 Dec 2026): stop them once its Gaming
>   searches are done.

## 11. WEEKLY.md, step 5, lines 231 to 235: the mid-week rework recipe disagrees with the Thursday one

**Problem.** For a set "reworked mid-week" step 5 gives two commands (`pull-search --new`, then
`evidence.mjs --no-pull`). The Thursday section and SKILL give four (`pull-search --new`,
`pull-market --new`, `pull-players`, `evidence.mjs --no-pull`). Without `pull-market --new` a new topic
has no virality read.

**Replace WEEKLY lines 231 to 235 ("When a set is reworked mid-week ... already answered for the month.") with:**

> When a set is reworked after the day's full pull and only a few ideas are new, gather them the
> mid-week way, the four commands of "The Thursday update", step 3, one at a time:
> `node tools/pull-search.mjs <monday> --new`, `node tools/pull-market.mjs <monday> --new`,
> `node tools/pull-players.mjs <monday>`, then `node tools/evidence.mjs <monday> --no-pull`. A screen
> query reused as an idea's `search` is already answered for the month.

## 12. Three different times for `week:evidence`

**Problem.** WEEKLY line 228: "about a quarter of an hour with twenty topic ideas". SKILL line 38: "with
twenty topics and thirty videos it can take from half an hour to well over an hour". Memory
`project_idea_lab_site.md` line 52: "takes over an hour with 20 topic ideas". The set now holds sixty
ideas, so all three are low, and a run told "a quarter of an hour" may run it in the foreground and be
cut off at ten minutes.

**Replace WEEKLY line 228's bracket with:**

> (with sixty ideas, allow one to two hours: each topic's questions are asked for the last year and for
> the last month, long videos and Shorts apart; run it in the background)

**Replace SKILL line 38's "with twenty topics and thirty videos it can take from half an hour to well over an hour" with:**

> with sixty ideas it can take one to two hours

## 13. WEEKLY.md, three idea rules that predate the two-outlier rule

- **Line 314**: "Every idea comes from something specific: a named outlier video, or his own record.
  Say which." His record alone is now a "Not aligned" idea. **Replace with:**
  > - **Every idea comes from something specific**: two or more ViewStats outliers on its game or
  >   format ("ViewStats first"), or, with the `Not aligned with evidence from ViewStats: ` caution,
  >   his own record or the other sources named there. Say which.
- **Line 704**: "`lead` is optional." for a topic idea. **Replace with:**
  > `lead` is required on an idea backed by ViewStats (one of its two sweep videos) and optional only
  > on one whose caution starts `Not aligned with evidence from ViewStats: `.
- **Line 707**: "Every figure in `why_now` is a saved fact quoted with `{f:<id>}`, or a
  `{v:VIDEO_ID}`." It leaves out `{m:ID}`, which every backed idea must use. **Replace with:**
  > Every figure in `why_now` is a saved fact quoted with `{f:<id>}`, a `{v:VIDEO_ID}` or an
  > `{m:VIDEO_ID}`.
- **Lines 513 to 514**, the `lead` and `proof` rows of the field table. **Replace with:**
  > | `lead` | video id of the sweep outlier the idea comes from (or his own video, on a "Not aligned" idea) |
  > | `proof` | up to three more video ids; on an idea backed by ViewStats, at least one is a second sweep video on the same game or format |

## 14. Scope of the two-outlier rule beyond the three standing sections is unstated

**Problem.** The owner said "every idea"; the check covers only `lane` and `games` sections. A
spotlight, a showcase and a Shorts tab are silent. ViewStats sweeps here are long videos only
(`isShort=false`), so a Shorts tab cannot meet the rule.

**Add after the "Two outliers or none" paragraph (finding 2):**

> The rule holds on a spotlight tab too, kept by hand (the check reads only the lanes and the games).
> A Shorts tab is outside it: the sweep reads long videos only, so a Short is read by its format as the
> Shorts section says.

(This is a proposed reading; confirm with the owner if a spotlight comes up.)

## 15. COLLECT.md (outlier-trends), lines 26, 32 and step 9

- **Line 26**, the list of loose phrases. **Add after "...`party game with friends`)":**
  > , and a big release everyone talks about (`gta 6` on 14 Dec 2026 set aside 1,932 unrelated videos,
  > sport and news among them, and kept 4)
- **Line 32**, the 2 Dec example that says "GTA 6 found 10 others outside Gaming". It reads as a reason
  to keep the keyword. **Add at its end:**
  > On 14 Dec 2026 the same filter with `range: '30d'` (the `2026-12-14-month` run) left the `roblox` and
  > `minecraft` keyword searches unfinished: over 30 days even the specific words fill up, so stop them
  > once the Gaming sweep is done. A run of game names with no niche (`2026-12-14-topics`, `cats: []`:
  > "sky factory", "criminal simulator" and 15 more) found almost nothing related and 80 to 160
  > unrelated videos each. A keyword search is a check on the niche sweep, not a way to look up one
  > game.
- **Step 9** ("Then `node server.mjs` and open http://localhost:5194"). **Replace with:**
  > 9. `node tools/check.mjs` must print `OK`. To look at it by hand, `node server.mjs` and open
  >    http://localhost:5194; the Idea Lab's weekly run skips that part.

## 16. SKILL.md, smaller points

- **Line 52**: "`npm run week:risers` ... (it reads the scan you have just run)". The riser list reads
  the saved Roblox chart reads and the market panel; the scan feeds `week:idea-lab`. **Replace with:**
  > run `npm run week:risers` and `npm run week:idea-lab` for the SSundee page (the second reads the
  > scan you have just run).
- **Line 76**, the full-run closing message. Decision 3 makes the count of ideas not backed by ViewStats
  worth knowing. **Add after "...how many have no clear read yet)":**
  > , and how many ideas in each section are flagged "Not aligned with evidence from ViewStats"
- **Line 72**, Limits: the sweep's own folder is allowed, but the run also writes `groups.rules.mjs`
  and `groups.text.mjs` there (COLLECT step 8). That is inside "the new sweep's own folder", so no
  change is needed; noted only because it looks like a gap on first read.

## 17. Memory note `project_idea_lab_site.md`: stale lines that contradict the 14 Dec decisions

- **Line 37**, last sentence: "ViewStats sweeps stay owner-started: remind them before a Monday set."
  **Replace with:** "Since 2026-12-14 the weekly run collects the ViewStats sweep itself in the signed-in
  built-in browser (see [[idea-lab-viewstats-first]]); it never signs in."
- **Line 46**: "A new outlier sweep still needs the owner's signed-in browser". **Replace with:** "A new
  outlier sweep runs in the owner's signed-in built-in browser; the weekly run starts it, only the owner
  signs in."
- **Line 17**: "15 to 20 when the data supports it, quality first." **Replace with:** "Twenty per section
  (SSundee, SSundee Plus, All Out games) since 2026-12-14; keep going until reached, never pad."
- **Line 38**: "every idea, game and Short marked `carried: <first Monday>`". **Replace with:** "every
  idea, game and Short written the week before marked `carried`; one already carried is left behind
  (one report back only, 2026-12-14)."
- **Line 15**: "a faded game (<25%) cannot be 'first' unless it reads Good". Stale since the faded rule
  (line 33 of the same note). **Replace with:** "a faded game (<25%) is dropped unless 100,000+ still
  play."
- **Line 13**, the weekly run in one line, lacks the scan, the sweep and `week:carry`. **Replace with:**
  "Weekly run: scan and sweep -> `npm run week:gather` (read ViewStats first) -> radar and lists ->
  `npm run week:carry` -> write `sets/drafts/<monday>.json` -> `npm run week:evidence` -> `npm run
  week:check` -> `npm run week:publish` -> `npm run deploy -- --prod`."
- **Line 52**: the evidence time (see finding 12): "with sixty ideas allow one to two hours."

## 18. Memory note `feedback_idea_lab_viewstats_first.md`, line 14

**Problem.** "every idea's why_now cites a sweep video as {v:ID}, {m:ID} on ViewStats" (one video). Line
18 later corrects it, but a reader stopping at 14 gets the old rule. **Replace that clause with:**
"every idea's why_now cites two or more sweep videos on its game or format as {v:ID}, {m:ID} on
ViewStats, never one alone; otherwise its caution starts 'Not aligned with evidence from ViewStats: '
(enforced by `viewstatsProblems` in lib/set.mjs)." **Add a line:** "Lessons of 14 Dec: never use a loose
keyword such as 'gta 6' in a sweep (1,932 unrelated rows); a 30-day sweep needs the direction check and
its keyword searches do not end; a Thursday update never runs a plain week:evidence."

## 19. README.md

- **Line 65**, `week:carry`: "every idea, game and Short comes along marked `carried`". **Replace with:**
  "every idea, game and Short written the week before comes along marked `carried` (one already carried
  is left behind: one report back only, since 14 Dec 2026)".
- README says nothing about ViewStats first, the run collecting the sweep, the twenty, or the "Not
  aligned" caution. **Add a bullet under "What is on the site", after line 25:**
  > - **ViewStats first** (since 14 Dec 2026, the owner). Every idea cites two or more ViewStats
  >   outliers on its game or format; one that cannot rests on other sources and its caution says
  >   "Not aligned with evidence from ViewStats". Twenty ideas in each of SSundee, SSundee Plus and the
  >   All Out games. The weekly run collects the Outliers sweep itself in the signed-in built-in
  >   browser. WEEKLY.md has the rules.

## What holds and needs no change

- Carry-over from the report just before only: WEEKLY lines 92 to 96, README line 406, SKILL line 24
  and `lib/carry.mjs` agree.
- "Never run a plain `npm run week:evidence` mid-week": WEEKLY lines 624 to 627 and SKILL line 57 agree.
- The caution text is the same, character for character, in WEEKLY line 69 to 70, SKILL (once
  finding 2 is applied) and `NOT_VIEWSTATS` in `lib/set.mjs`.
- When to collect (FULL unless a sweep within two days, UPDATE only past a week) agrees across WEEKLY,
  SKILL and the memory note; `week:gather` flags a sweep over 7 days old.
- Sign-in, refusal and CAPTCHA limits agree across WEEKLY, SKILL and COLLECT.
