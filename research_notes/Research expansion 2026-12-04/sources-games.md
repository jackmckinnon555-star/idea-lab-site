# New places to look for SSundee ideas: games, charts, calendars and the sibling projects

Written 4 Dec 2026. Research only, nothing built, nothing under `sets/`, `lib/`, `tools/`, `site/`, `glance/` or `data/` changed. Video and channel sources are covered in another note; this one stays on the game and trend side.

## Ranked table

| Rank | Source | Data it needs | Measured yield on 4 Dec | Requests a week | Main way it misleads |
|---|---|---|---|---|---|
| 1 | Roblox chart riser detector for the SSundee lane | Already saved (daily chart read, player log, his catalogue, the draft) | 212 chart games, 130 open to us, 16 of them young and full, 19 new to the charts that day | 0 new | A platform-wide tide looks like a riser: the whole chart was up 16% day on day |
| 2 | The Idea Lab's saved lists (outside games, signals, idea bank, formats) | Already saved in `D:\Claude\ssundee-idea-lab\data` | 40 outside games, about 12 truly open; 50 banked pitches not for All Out, 22 on a game we have not touched | 0 | Hand-built on 1 Dec, so it ages; its proof is big friend channels whose numbers may not carry |
| 3 | A calendar from chart name tags, game pages and a short watch list | Already saved, plus the page text the chart pull already receives | 15 name-tag changes in one day; 7 of 100 pages carry a date or a season; 3 hard dates found | 0 to 5 | Roblox games rarely publish a date ahead; most "dates" are seen the day they land |
| 4 | Steam weekly read | Public store and player-count endpoints, no sign-in | 100 most played: 14 young-looking, 8 multiplayer, 2 or 3 his kind, all known already | about 30 | The friend-game tier he actually plays has 1 to 250 players and never appears on any Steam list |
| 5 | Outlier Trends groups as a coverage check | Already saved for 2 Dec; a fresh run needs the owner's signed-in ViewStats pane | 23 gaming groups, 19 with no video used in the draft; in the SSundee view 8 of 17 unused | 0 from our tools | One week's window; a group is a topic, not a game he can play today |
| 6 | Threshold crossings and name-tag changes | Already saved | 7 games crossed 10,000 upward, 12 crossed 25,000, 3 crossed 50,000, none downward | 0 | Same tide problem; best as a rule inside source 1, not a source of its own |
| 7 | Modrinth (Minecraft mods, packs, datapacks) | Public API, no sign-in | 60 projects read, 6 or 7 that suit a contest, none with more than a few thousand downloads | 4 | Downloads in the low thousands say nothing about an audience; his Minecraft videos use custom mods anyway |
| 8 | Genre research (`roblox-genres`) and `D:\Claude\research_notes` | Already saved | 100 top games as of 28 Sep, 21 still on the chart, 12 open | 0 | Two months old; built to choose a game to make, not a video to film |
| 9 | Studio follow-up (a new game from a studio he has posted on) | The chart pull's own answer, one more field | Not testable on what is saved | 0 | Small studios rename and re-skin; a studio's next game is often a copy |
| 10 | Fortnite Creative island popularity | No usable public source found | None: one site disallows it, the other answered 403 | none | n/a |

**Build first:** 1 and 2. Reasons are at the end.

## A refusal to report

`https://www.fortnite.com/robots.txt` answered **403** on the first request. I stopped there: no further request went to any Fortnite or Epic address, and Epic's island data API was not tried. Nothing else refused.

## Reads made for this note

- Saved data and the sibling folders, read only.
- Steam: 52 requests in two paced runs (28 and 24), all HTTP 200. That is more than a handful; the second run was added because the first list did not answer the question. Robots.txt was read first and does not disallow the paths used.
- Modrinth: 4 requests, all 200.
- Roblox games API: 2 requests (the top 100 chart games' pages), both 200.
- fortnite.gg robots.txt: 1 request, 200. www.fortnite.com robots.txt: 1 request, 403, stopped.
- No YouTube read, no browser tool, no allout.game, no /users/ address.

---

## 1. Roblox charts as a riser detector

**What is saved now.** `tools/pull-roblox-charts.mjs` reads three of Roblox's public chart lists a day (top playing now, top trending, up and coming), about 95 games each, then each game's creation date and visits: 208, 211 and 212 games on 2, 3 and 4 Dec. `tools/log-players.mjs` appends one line a day per game to `data/players-log/2026-12.jsonl` (363 lines, 148 games, three reads). `tools/radar.mjs` already compares the newest chart with the one before it, but only to feed All Out ideas, and it knows nothing of his catalogue. The Idea Lab keeps its own chart rows as well (278 games, with seven-day averages and server size).

**How the lane has found games so far.** By hand: a helper searches Roblox by name after a video title points at a game, or crosses the chart with the video panel in a scratch script. Nothing compares one day's chart with the next for this lane, and the list of games already turned down lives only in prose notes.

**Yield test, latest saved chart (4 Dec, 212 games).**

- He has a title on 18. In this week's set: 14. Named somewhere in the 4 Dec notes: 70. **Open, none of the three: 130.**
- Of the 130, labelled minimal or mild: 123. With 10,000 or more playing: 52. Under 90 days old: 83. Both: **16**.
- New to the saved charts on 4 Dec: 23, of which 19 open.
- Open with videos from two or more channels in the panel: 8; with a lift of 1.2x or more: 4.
- The whole chart moved up 16% between 3 and 4 Dec (median of 185 games on both days), so a climber has to beat that.

Examples, open and unlooked-at:

| Game | Playing | Day on day | Age | Why it shows |
|---|---|---|---|---|
| Hideout | 5,360 | +62% | 30 days | Up and coming #24; 3 videos on 3 channels at 2.76x |
| Draw My Avatar | 9,185 | +101% | 10 days | Up and coming #22 |
| Can You Pass A Driving Test? | 17,489 | +19% | 47 days | Top playing #84 |
| Rideout Gang | 16,381 | -7% | 16 days | On all three lists |
| Ability Craft | 10,403 | new | 61 days | New to the charts on 4 Dec |
| Backseat Offroad | 8,472 | +48% | 51 days | Name gained an update tag the same day |
| Flood a House | 6,606 | new | 28 days | New to the charts on 4 Dec |

**Spec for the detector.**

- **Where:** a new `tools/risers.mjs` beside `tools/radar.mjs`, reusing `chartNewcomers` in `lib/radar.mjs`. It makes no request of its own. It can run from the same daily task that already runs the chart pull (`tools/player-log-task.cmd`).
- **One change to the pull:** `tools/pull-roblox-charts.mjs` already receives each game's server size, creator and page text in the answer it asks for; keep those three fields. Server size lets the detector drop games a group cannot play together; the page text feeds the calendar (source 3); the creator feeds source 9.
- **A list of games already turned down:** `config/passed-games.json`, one row per game with the date and the reason. Today 70 chart games are named in notes and nothing reads them.
- **A game is flagged when** he has no title on it, it is not in the newest draft or its dropped lists, it was not passed in the last 30 days, its label is minimal or mild, a server holds four or more, and at least one of these is true:
  1. new to the saved charts today;
  2. playing is up 25 points more than the chart's median change since the last read, and at least 5,000;
  3. it crossed 10,000, 25,000 or 50,000 upward and held it on a second read;
  4. it is 60 days old or less and has 10,000 or more;
  5. its name gained or changed a tag (an update landed).
- **Each row carries:** players, change against the tide, age, chart positions, how many panel videos name it and their lift, the page link, and which rule fired.
- **Output:** `data/radar/<day>-risers.json` and a short printed list, in the shape the radar already uses.

**Cost.** No new requests. The daily job already makes about eight.

**How it misleads.** A Friday or a school holiday lifts everything. Name matching is loose: a game called by a common word matches titles that are about something else, and a game he played under another name is missed. Roblox's up-and-coming list is full of copies of last month's hit.

## 2. Steam

**What it is.** Steam's own list of the 100 most played games, the store's front-page lists, each game's store record (release date, online co-op or versus) and the public current-player count.

**Sample read.**

- Most played list: 100 games. By app number, 14 look recent; 8 of those have online co-op or versus.
- Front-page new releases: 2 looked up, one with online co-op and nobody playing.
- The store's "new and trending" filter narrowed to online co-op and online versus returned 64 names, nearly all old and large (Rust, Apex Legends, Red Dead Redemption 2). It is not a riser list.

| Game | Released | Playing (4 Dec) | Price | Note |
|---|---|---|---|---|
| ROB RUN | 4 Nov 2026 | #5 most played, day peak 392,900 | free | Co-op and versus. Named in the 4 Dec notes; the Idea Lab's list rates its fit low (thousands to a server) |
| AION 2 | 5 Oct 2026 | 97,389 | free | An online role-playing game, not his kind |
| Warhammer 40,000: Dawn of War IV | 3 Dec 2026 | 65,445 | $59.99 | Strategy, not his kind |
| Aniimo | 15 Sep 2026 | 17,409 | free | Co-op and versus; not looked at further |
| PEAK | 16 Jun 2025 | 11,475 | $7.99 | Already in the set's dropped list |
| Last Latch | 4 Dec 2026 | 0 | $14.69 | Online co-op, released the day of the read |

**The finding that matters.** The Steam games he and channels like his actually film are nowhere near these lists. The Idea Lab's saved list (source 5) has Finals Week at 239 playing, Moo Who? at 22, Who's Cheating? at 1, each with a friend-group video in the millions. A player-count read cannot find that tier. Steam is useful the other way round: once a video names a game, two requests give its release date, server size and players.

**Cost.** About 27 requests a read as run (28 and 24 measured); 30 a week. As a look-up only: two requests a game.

**Code.** A `tools/pull-steam.mjs` beside `tools/pull-players.mjs`, which already calls the same player-count endpoint.

**How it misleads.** The player-count endpoint answered 0 for several large games (ROB RUN, #5 on the most played list, among them), so the list's own figure is the safer one. Big releases crowd out everything a friend group would play. Release dates on old games with new "enhanced" entries look recent.

## 3. Fortnite Creative islands

Feasibility only, and the answer for now is no.

- **fortnite.gg** shows island player counts, but its robots.txt disallows the creative, player-count and discovery pages whenever the address carries a query, which is every filtered or paged view. Not to be read.
- **www.fortnite.com** refused its robots.txt with 403. Stopped.
- **Epic's own island data service** is, as far as I recall, public and needs no key, but I did not try it after the refusal and have not checked its terms. If the owner wants this source, the next step is to read Epic's developer documentation for that service by hand, not to probe it.
- The Idea Lab's outside-games list already holds island counts from 1 Dec (Steal the Brainrot 30,267, PILLARS 24,621, Mega Red vs Blue 13,509); where those came from is in that row's `sources`.

## 4. Minecraft: Modrinth

**What it is.** Modrinth's public search, filtered by kind, tag and creation date. CurseForge needs a key, so it was not read.

**Sample read (4 requests, 60 projects).** 383 modpacks and 2,067 mods were made in the last 30 days. Those that would suit a contest between friends:

| Project | Kind | Downloads | What it does |
|---|---|---|---|
| Disasterpiece | mod | 4,364 | Tornadoes, volcanoes and meteors: last one alive |
| MC but kills = size | mod | 1,992 | Each kill makes you bigger |
| Sweet Vacations | mod | 967 | A murder mystery crossed with Among Us on a steamboat |
| Spoils of Progress | mod | 1,422 | Unbreakable relic gear to the first player to reach each advancement: a race |
| Archie's Dinosaurs | mod | 23,503 | Tame, ride and battle dinosaurs |
| Modern Portal Gun | mod | 1,006 | Working portal guns |
| Trainworks | modpack | 4,176 | Survive and build on a moving train |

**Cost.** 4 requests a week.

**Code.** A `tools/pull-modrinth.mjs` beside `tools/pull-twitch.mjs`.

**How it misleads.** New projects have a few thousand downloads at most, which is no evidence of an audience. Modrinth has no "trending" order, only downloads, follows and dates. His Minecraft videos run on mods made for him, so this is a source of rules to borrow, not games to play.

## 5. The sibling projects

### The Idea Lab (`D:\Claude\ssundee-idea-lab\data`)

This is the richest unused input.

- **`datasets/outside_games.json`** (1 Dec): 40 games outside Roblox, each with release date, group size, a fit rating and the evidence. Seventeen pass the automatic check as open; taking out those he has in fact posted on leaves about 12. Examples: Finals Week (29 Oct, 1 to 4 players, a 3.80M video on 23 Nov), Who's Cheating? (16 Oct, 5.74M and 4.06M), Moo Who? (6.87M), Baby Kings (968K and 609K), Meltdown Crew (releases 10 Dec, a 5.49M video on the pre-release), SONIC PICO PARK (12 Nov, 2 to 8 players), Quack Hunters (demo), Monkey Bizniz.
- **`ideas.json`**: 172 banked ideas. Fifty are neither All Out nor Shorts, every one still marked new; 22 are on a game that is not in the set, his titles or the notes. Examples: "Driving test: teaching Crainer to drive" (Can You Pass A Driving Test?), "Backseat Offroad: never let Crainer navigate", "Dummy Lab: guess the X-ray", "Brookhaven: the old Cops and Robbers rules", "Meltdown Crew on release week, with one saboteur".
- **`signals.json`**: 95 signals, including 29 new Roblox games (13 open: Fish for Secret Animals! 37,555, Throw a Seed 19,654, Wake Up An Animal 13,571, River Hunter 13,230) and 4 risers (Build a Bakery up 95%, Tap Simulator REBORN up 73%, Shadow Legends up 141%).
- **`datasets/roblox_formats.json`**: 18 Roblox formats, each with a stage (saturated, fading, peaking, emerging). Five are marked emerging: liminal sound-stealth horror, ragdoll and crash physics, arcade physics sports, two-player communication co-op, territory conquest strategy. Useful as a check that a new idea is not on a fading format.

**Cost.** None. **Code.** `tools/import-research.mjs` already brings outside research in; either extend it or add `tools/import-idea-lab.mjs` beside it, copying the four files into `data/pulls/<day>/` with each row marked posted, in the set, passed or open.

**How it misleads.** The list was built by hand on 1 Dec and nothing refreshes it. Its proof is one or two very large friend channels; a 5M video there has not been shown to carry to his. Its "open" games include some he has played under a slightly different title.

### Outlier Trends (`D:\Claude\outlier-trends\data`)

Two runs from 2 Dec: 1,211 videos (270 tagged Gaming) and a second, SSundee-shaped run of 703. Of the first run's videos, 47 are in our saved panel and 19 are used in the draft.

- Gaming view: 23 groups, 182 videos, **19 groups with no video used**.
- SSundee view: 17 groups, 152 videos, **8 unused**: GTA 6 money glitches and heists (25 videos, top 41.4x at 2.45M), GTA 6 NPC, police and ragdoll chaos (16), GTA 6 hunting and "things you can do" (9), GTA 6 "try everything" tests (4), Roblox limited-time events and item hunts (12, top 38.3x), Roblox noob and pretend formats (4), Minecraft ideas outside the challenge format (4), Call of Duty (3).

**Cost.** Nothing from our tools; a fresh run is the owner's signed-in pane. **Code.** A coverage line in `tools/evidence.mjs` or a small report beside it: groups with no video in the draft, largest first. **How it misleads.** It is one seven-day window, and the biggest unused block is GTA 6, a single-player game that is only partly a fit for a friends' contest.

### Genre research and loose notes

- **`roblox-genres`**: 16 genre files with 100 top games as of 28 Sep. Only 21 are still on today's chart; 12 of those are open (Bee Swarm Simulator, Fish It!, Sol's RNG, Squid Game X, Murderers VS Sheriffs, Forsaken, Violence District, Evade, The Forge among them). Also a bank of 93 checked public-domain characters and stories, which could theme a custom map. Two months old and built for a different question.
- **`allout-genres`**: a snapshot collector for All Out's own games. Not this lane.
- **`D:\Claude\research_notes`**: two folders on GTA 6 NPC interactions (11 files) that no SSundee idea draws on yet, and All Out material that is not this lane.

## 6. A calendar

Dated things found, with where each came from:

| Date | What | Source |
|---|---|---|
| About 4 to 11 Dec | Driving Empire: a seven-day stamp hunt "to reveal next update" (the page gives the update date and the length, not the end date) | The game's page, updated 4 Dec: https://www.roblox.com/games/3351674303 |
| 5 Dec | Clean The Ballpit!: Christmas event, five maps, advent calendar, quests | The game's page: https://www.roblox.com/games/126221718321318 |
| 10 Dec | Meltdown Crew releases on Steam (up to 6 players) | Idea Lab outside-games list, 1 Dec: https://store.steampowered.com/app/4824220/ |
| Daily in December | Adopt Me!: the name went from "[DAY 3]" to "[DAY 4]" between 3 and 4 Dec | Saved chart names: https://www.roblox.com/games/920587237 (end date not stated) |
| Live now | Winter updates: Roburbia (Santa's workshop job, Christmas build kit), Illegal Soccer, Dubai RP, Dummy Lab | Saved chart names and Roburbia's page |
| 3 Dec | Warhammer 40,000: Dawn of War IV released (65,445 playing) | Steam store record. Not his kind |

**Yield.** Thin. Of the top 100 chart games' pages, 7 carry a date, a season or a schedule, and only two give a date ahead. Names do better after the fact: 15 of 185 games changed their name tag between 3 and 4 Dec, which marks an update the day it lands.

**Cost.** Nothing if the chart pull keeps the page text it already receives; otherwise 2 to 5 requests a read. A Steam watch list of ten coming games adds 10 a week.

**Code.** A `tools/calendar.mjs` beside `tools/pull-tmdb.mjs`, writing `data/pulls/<day>/calendar.json` from name-tag changes, page text, the Idea Lab's release dates and, when its token is saved, the film list `pull-tmdb.mjs` already knows how to read.

**How it misleads.** Page dates are written by developers and slip. A name tag says an update happened, not that it is worth a video.

## 7. Other ways to see games or moments earlier

- **Threshold crossings.** Between 3 and 4 Dec, 7 games crossed 10,000 upward, 12 crossed 25,000 and 3 crossed 50,000; none crossed downward. That one-way picture is the 16% tide again, so a crossing should count only when it holds for a second read. It belongs inside the detector as rule 3.
- **Name-tag changes.** Fifteen in one day, at no cost. Rule 5 in the detector, and a feed for the calendar.
- **Server size.** The Idea Lab saves it for all 278 of its chart rows; our pull drops it. It is the cheapest filter there is for "can a group play this together".
- **Studio follow-up.** Not testable today: our chart pull does not keep the creator, and the Idea Lab's saved creator field holds stray text, not a studio name. The field arrives in the answer the pull already gets, so keeping it costs nothing; group creators only, since a person's games sit behind an address we do not call.
- **Not tried:** Roblox's other chart lists beyond the three we read, Roblox's events listing, and the trending table on the Steam charts site the player pull already uses.

## Which two to build first

1. **The chart riser detector.** It uses only what is saved, costs no request, and the test shows a real pool: 130 chart games nobody on the lane has ruled on, 16 of them young and full, 19 new in a single day. It also fixes a waste we are paying now: games turned down live only in prose, so each pass looks at them again.
2. **The Idea Lab import.** Also free, and it covers exactly what the detector cannot see. The Steam friend games that fit him best have a few dozen players and reach us only through videos; the Idea Lab already holds about a dozen of them with evidence, and 22 written pitches on games this lane has not touched.

The calendar is a close third and mostly falls out of the first: one more field kept by the chart pull.

## Not reached, or only partly

- Fortnite: stopped at the 403; Epic's island data service not tried.
- CurseForge: needs a key, not read.
- Studio follow-up: no test possible on saved data.
- Roblox's other chart lists and events listing, and the Steam charts trending table: not read.
- `roblox-genres`: top games and the public-domain bank only; the dossier text was not read. `allout-genres` and `D:\Claude\research_notes`: folder listings only.

## Leads tripped over (leads only, nothing checked in play)

- **Hideout** (Roblox): 5,360 playing, up 62% in a day against a 16% tide, 30 days old, three videos on three channels at a median 2.76x.
- **Draw My Avatar** (Roblox): 10 days old, doubled to 9,185 in a day.
- **Can You Pass A Driving Test?** and **Backseat Offroad** (Roblox): both rising, both with a pitch already written in the Idea Lab's bank.
- **Finals Week**, **Who's Cheating?**, **Moo Who?**, **Baby Kings** (Steam): tiny games with friend-group videos in the millions.
- **Meltdown Crew** (Steam): releases 10 Dec; a release-week video has a date to ride.
- **Driving Empire's seven-day stamp hunt** from 4 Dec: a dated race between friends.
- **Minecraft rules to borrow:** kills make you bigger; relic gear to the first to each advancement; a murder mystery on a steamboat; natural disasters, last one alive.
- **Unused Outlier Trends groups:** Roblox limited-time events and item hunts (12 videos, top 38.3x); GTA 6 "things you can do" and "try everything" tests.
