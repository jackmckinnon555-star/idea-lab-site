# Widening the research: where else ideas could come from

4 December 2026. A study. Rows 1 and 2 of the table below were built the same day on the owner's
choice ("the two free ones"): see "Built" at the bottom, which also corrects three of the study's
counts. Two notes sit beside this one and hold the detail:

- `sources-videos.md`: video and channel sources (seven, plus a measure of how narrow the market panel is).
- `sources-games.md`: game, chart, calendar and sibling-project sources (ten).
- `standing-panel-candidates.txt`: the 342 channels that qualify for a wider standing panel, with channel ids.

Every count in them comes from data already saved, apart from the reads listed at the bottom.

## The finding that matters most

Which channels the market read can see is decided by the ideas already in the set. Of the long
videos from the last 30 days that ran at twice their channel's normal or more, 3,212 of 3,365
(95.5%) sit on pages reached only because one of the set's own searches found them; the standing
scan of 80 pages holds 153. Re-counted from `data/model/2026-12-04/scan-residuals.json` and it
holds. A topic nobody here has thought of shows up only by luck.

On the game side the same gap exists: the 4 Dec chart read has 212 Roblox games, and about 130 of
them have never been looked at for the SSundee page (no title of his, not in the set, not named in
that day's notes). The chart numbers were re-counted too: 185 games on both days, a median rise of
15.6% in a day, so a riser has to beat the tide.

## What to build, in order

| # | What | Needs | New requests | Why this place |
|---|---|---|---|---|
| 1 | **Chart riser list for the SSundee page** (`tools/risers.mjs`, plus a saved list of games already turned down) | Saved charts and player log | None | Free, and it stops each pass re-reading the same games. 16 young, full games open today |
| 2 | **Bring the Idea Lab's saved lists in** (outside games, banked pitches, signals) | `ssundee-idea-lab/data`, read only | None | Covers what a chart cannot see: small Steam friend games known only through videos. About 12 open games, 22 pitches on untouched games |
| 3 | **Seasonal searches** (about 25 dated questions through `pull-search.mjs --extra`) | YouTube search pages | About 25 now, then weekly to Christmas | The only one with a deadline. His 25 seasonal titles ran at a median 1.12x, 10 of them at 1.3x or more, and he made none last December |
| 4 | **A wider standing panel** (about 100 channels read every week whether or not an idea points at them) | One public feed per channel; changes to `pull-market.mjs` and `fit-model.mjs` | About 100 feed reads a week | The only one that fixes the cause. Largest change: it touches the model, so it wants its own tests |
| 5 | **His catalogue as one-offs and twists**, and **the phrase scan on three windows** | Saved | None | Small reports. A close repeat of an earlier hit ran at a median 1.21x; "100 days" runs above normal on 17 channels and nothing in the set uses it |

Not worth building now: Steam's most-played list (the friend games he films never reach it; useful
only as a two-request look-up once a video names a game), Modrinth (downloads too small to be
evidence), Fortnite island counts (no usable public source), the September genre research (two
months old).

## Leads the study tripped over (leads only, not ideas)

- Roblox: **Hideout** (5,360 playing, up 62% in a day against a 16% tide), **Draw My Avatar** (10 days old, doubled in a day), **Can You Pass A Driving Test?** and **Backseat Offroad** (both rising, both with a pitch already in the Idea Lab's bank).
- Steam, small friend games with big videos elsewhere: Finals Week, Who's Cheating?, Moo Who?, Baby Kings. **Meltdown Crew** releases on 10 Dec.
- **100 days**: above normal on 17 channels over the past year and 1.45x on his own 16.
- **A Christmas dressing of ideas already in the set**: his Christmas Murder Runs and lucky blocks ran above his normal; his best seasonal title is a winter games tournament at 2.49x.

## Reads made, and one refusal

- No YouTube read, no browser tool, nothing from `allout.game`.
- Steam 52 requests (more than the handful planned; all answered), Modrinth 4, Roblox games API 2, one robots.txt each on two Fortnite sites.
- **`www.fortnite.com/robots.txt` answered 403.** The read stopped there: nothing further went to any Fortnite or Epic address.

## Built (4 December, rows 1 and 2)

Both read saved files only. Neither asks anybody anything, and neither puts anything on the site.

- `npm run week:risers` (`lib/risers.mjs`, `tools/risers.mjs`) and `npm run week:idea-lab`
  (`lib/idealab.mjs`, `tools/import-idea-lab.mjs`), sharing one reading of where a game stands
  (`lib/lane.mjs`: posted, in the set, passed, open).
- `config/passed-games.json`: games looked at and turned down, kept off both lists for 30 days.
  Seeded with the six this week's notes had already set aside.
- The chart pull now keeps how many a server holds, who made the game and the top of its page (the
  answer it already asks for carries them). Until a read made that way exists, server sizes come
  from the Idea Lab's saved list of Roblox games (167 of the 212 games on 4 Dec).
- How to use them is in `WEEKLY.md`, step 1.

What the first run found (4 Dec chart against 3 Dec; the Idea Lab's lists of 1 and 2 Dec):

- **Roblox chart:** 212 games. 12 he has a title on, 14 in the set, 3 passed, 13 labelled past
  mild, 6 with servers under four, 1 on an excluded theme. **163 open, 73 with a reason to look now.**
- **Idea Lab:** 15 open games outside Roblox (of 40), 19 open pitches on games that exist, 26 open
  new or rising Roblox games, 8 outliers on other channels.
- **On both lists** (rising now, pitch already banked), with the market panel's last 30 days:
  Half Punch (52,436 playing; 4 videos on 4 channels at 2.55x their normal), FERAL Animal Survival
  (19,999; 6 on 4 at 1.4x; an update landed), Throw An Egg Into Space (46,383; 1 video at 2.34x),
  Steal with Spider Arms (22,482; 2 on 2 at 1.4x), Backseat Offroad (8,472, up 48% in a day; 1 at
  1.18x), Dummy Lab (13,350; none seen), Lifeguard Sim (36,817; none seen), Barber Empire (20,347;
  3 on 3 at 0.88x), Can You Pass A Driving Test? (17,489; one video, so its 11.53x is one data
  point), 100 Miles Down the River (47,423; **41 videos on 38 channels at 0.58x**: crowded and
  under normal, a reason for caution, not a lead).
- **No pitch banked, worth a look:** Build Outdoor Houses! (26,917, up 159% in a day, 17 days old).
  **Corrected the same day:** this line first named Fake Sick! (13,414 playing; 12 videos on 11
  channels at 1.31x) and Cheat During The Test (30,468, 38 days old) as well. Both are ruled out by
  a standing rule in `WEEKLY.md` (not his kind of video; the classroom games), which the lists do
  not know. They are now in `config/passed-games.json` for good.
- **What came of these leads** is in `research_notes/Open leads 2026-12-04/README.md`: three ideas
  written, one held back, sixteen games turned down. The video counts above were read before a
  fresh search and overstate two games: Half Punch's four videos are very small channels and cheat
  showcases (after the search: 34 videos on 23 channels, the largest at about half its channel's
  normal), and FERAL's count grew to 58 videos on 15 channels with a middle multiple of 1.26.

Corrections to the study above:

- "About 130 never looked at" is 163 by the tool's count, which reads the set's own lists instead
  of one day's notes.
- "22 pitches on untouched games" is **19**. Thirteen of the Idea Lab's pitches are for Roblox
  games that do not exist yet: games to build, not videos to film today, so they are left out.
- **Hideout's "3 videos on 3 channels at 2.76x" (in `sources-games.md`) does not hold.** Those
  titles use the bare word (Minecraft hideouts). No panel video names this game beside "Roblox".
  The player numbers stand. The riser list now keeps bare-word hits apart and shows the biggest
  for a person to read.
- Two pitches lean on a game's owner or an admin panel (both on games already posted or in the
  set). The import marks any such pitch: it breaks the play-today rule as written.
