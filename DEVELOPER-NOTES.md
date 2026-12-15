# Idea Lab site

Weekly video-idea sets for SSundee and SSundee Plus, plus the research they are built on, as one
static site. No framework, no AI calls, one dependency (`marked`). Local address: http://localhost:5195

The site's front page is now the daily report: four short "taking off" sections (Roblox games,
Roblox Short concepts, trends, other games), each card with its proof and pitch, with past reports
listed by day at `/reports/`. A report is made on the owner's request, following
**[DAILY.md](DAILY.md)** (fresh sweeps, the draft, `day:check`, `day:publish`, a cold read, the
deploy). The weekly sets are retired; their pages stay at their old addresses, and WEEKLY.md is
kept only as their record.

To write a week's set (retired), follow **[WEEKLY.md](WEEKLY.md)**.

## What is on the site

- **This week**: a tab per section (SSundee, SSundee Plus, All Out games, and a spotlight when there
  is one). Each idea is a card: a real thumbnail, a title, why now, evidence chips, one big number,
  and behind a fold the beats, the thumbnail, the backing (every ingredient of the idea tested on
  his channel and on others) and whether the game is still popular (players and new-video views, by
  month, against its own best, with its 30-day direction).
- **A long tab is sorted onto shelves** (since 7 Dec 2026, the owner: categorize the 41 better,
  without the filter). A tab of more than 12 video ideas shows them under category headings, first
  picks on a "Do these first" shelf, with a row of links to each shelf where the filter was. Both
  versions do it the same way. The set names each idea's `shelf` and the section's `shelves` in
  order (`lib/shelves.mjs`; `WEEKLY.md` has the field). A shorter tab reads as before.
- **Only clear reads are put forward** (from the week of 7 Dec 2026, the owner). Each tab shows the
  ideas that clear its bar (`lib/backed.mjs`: Some evidence or better for a video, a trending topic
  for an All Out game, a format that beats its channels' normal Short for a Short) and folds the rest
  at its foot under "Not backed yet", each with its reason, in both versions. The build applies it
  (`withBar`); earlier weeks show as published. A Short's format read comes from each channel's own
  Shorts tab (`tools/pull-short-tabs.mjs`, `lib/format-read.mjs`) and is shown on its card.
- **ViewStats first** (since 14 Dec 2026, the owner). Every idea cites two or more ViewStats
  outliers on its game or format; one that cannot rests on other sources and its caution says
  "Not aligned with evidence from ViewStats" (the check refuses an idea with fewer than two and no
  such caution). Twenty ideas in each of SSundee, SSundee Plus and the All Out games, those folded
  under "Not backed yet" counted, every one passing every rule. Twenty is the full run's target: the
  Thursday update never refills a section to reach it. The weekly run collects the
  Outliers sweep itself in the signed-in built-in browser. WEEKLY.md has the rules.
- **Past weeks and In-depth links** (7 Dec 2026). A "Past weeks" button sits beside the week in both
  versions, and every summary card and summary idea page has an "In-depth ›" link to its full card.
- **All Out first** (since 2 Dec 2026). The SSundee tab opens with "Build it on All Out, then play
  it": original games we could build around something being watched right now. Each card leads with
  the viral thing itself and the pictures already winning on it, a proof grade worked out from who
  is posting it, and the chance the first video beats his normal. The videos on other people's
  games follow underneath. The **All Out games** tab holds the same ideas judged as games (what is
  already on All Out, the build, the risk). A **gallery** tab (thumbnail references) is made only
  when asked for.
- **Three gates on every idea** (since 2 Dec 2026). It is a **contest** with a winner, never a
  story or a roleplay: each idea carries a one-line `contest`, and the check refuses one that names
  no win or uses a story word. A game idea is **not a game All Out already has**: the game list is
  searched by the viral thing's own name, and what is found goes in a "Left out: All Out already
  has it" list under the cards, with the games that are there. And each card shows **what its viral
  thing connects to**: his own record on it, the nearest All Out game, how many of the channels we
  watch posted it, and the Roblox game carrying its name.
- **Virality leads the All Out cards** (since 2 Dec 2026). The big number on each is what a video
  on its topic gets against its own channel's normal (with a range), followed by the views the
  topic has drawn in 30 days against the 30 before, how many videos passed 1M and how many ran at
  three times their channel's normal or more. The cards are ordered by it (`lib/virality.mjs`), and
  a "first" pick must be clearly above normal. An idea also has to fit his audience: WEEKLY.md says
  what is out.
- **A countdown** for a dated event: a spotlight tab can open on a live clock (the reader's local
  time beside the source's). It shows on that tab only, and comes out of the draft once the event
  has passed.
- **Research**: every earlier piece of work in one archive (daily trend reports, outlier sweeps,
  channel studies, game research, earlier idea sets), and "How the scores work".
- **Past weeks**: one date per week, newest first, each opening that whole week as published (the
  owner, 7 Dec 2026). What he went on to post and the scorecard are in the weekly brief instead.

The set is refreshed twice a week: the full set on Monday, a lighter update on Thursday.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | serve `dist/` on port 5195 |
| `npm run week:start` | the first command of every weekly run: says which run is due (FULL, UPDATE or STOP) and claims it, so two runs never write the same week (`-- --by "who"` names the run) |
| `npm run week:done` | the last command of every weekly run, finished or not: gives the claim up |
| `npm run week:carry` | starts this week's draft from last week's: every idea, game and Short written the week before comes along marked `carried` (one already carried is left behind: one report back only, since 14 Dec 2026), a gallery is left behind, a passed countdown comes out. Never writes over a draft that is there |
| `npm run week:gather` | refresh channels, research and models; write the week's brief |
| `npm run week:radar` | one list of candidates for All Out ideas: Roblox chart newcomers, watchlist uploads beating their channel, Wikipedia movers, and (with keys) YouTube's most-popular Gaming, family releases and Twitch's top games; saved to `data/radar/` |
| `npm run week:risers` | Roblox chart games nobody has looked at for the SSundee page, each with why it is worth a look now and who in the market panel has posted it; saved reads only, no requests; saved to `data/radar/<chart day>-risers.json` (a day as an argument gives the list as it stood then) |
| `npm run week:idea-lab` | the Idea Lab's saved lists (games outside Roblox, banked pitches, new and rising Roblox games, other channels' outliers, format stages), each row marked posted, in the set, passed or open; read only, no requests; saved to `data/radar/<today>-idea-lab.json` |
| `npm run week:evidence` | top up his back catalogue, read who is posting each idea's topic, read how popular each game still is (dated searches, player counts), copy the All Out game list when the draft needs it, refit (`-- --no-pull` refits only) |
| `npm run week:check` | compile the draft, print each idea's estimate and backing, list every problem |
| `npm run week:publish` | write `sets/<monday>.json` and rebuild the site |
| `npm run build` | rebuild `dist/` from the published sets and the archive. With `"summary": true` under `"site"` in `config.json` it also builds the summary under `/summary`, with the full pages as the front page; with `"summary_first": true` the summary is the front page instead (see "One site, two versions" below); `node tools/build.mjs --summary-first` does that for one build, for a preview |
| `npm run model` | refit the models only |
| `npm run research:import` | copy new research into `research/files/` only |
| `npm test` | 261 tests: where a game stands for the SSundee page (posted, in the set, passed, open), the riser list (the tide, each rule, what is left out and named, the panel's videos on a game) and the Idea Lab import (what is marked, what is left out, how old each list is), an idea in depth and the other ways to run it, build it or shoot it (the two fields, what the weekly check asks of them for a video, a game and a Short, the blocks on an idea's own page with the case for the idea leading them, and the two on its full card), a Short drawn as a pitch in words (its card, its own page, the full card) and a section shown on another section's tab, the switch between the summary and the full pages and the checks that follow it (a week page with no switch stops the build), the summary-first setting and what a deploy may send, the old address's forward, ids the weekly check refuses because they cannot be an address, the picture-led version (what a tile and a sheet take from a set, the page's links, the order, escaping, the climb on an idea's page), the statistics (against numpy), the estimate and its guards, the popularity check (own best, size and direction), how viral a topic is and the order it sets, the theme gate, the contest and no-story gate, a showcase's rules (the game named, its toys used, a ladder that climbs, a full-length lead), the "already on All Out" check and how All Out names are printed, the game loop gate (every game states what you do, what you get and why you go again), what holds a play on All Out, the spotlight's timeline, posting table and lessons, the connections, the countdown, topics and their grades, the game-age study, the scorecard, the radar, the key store and the YouTube client's budget and STOP file, the gallery, the All Out game case, the thumbnail measures, the follow-up matcher, the site lock, the sign-off record, the Shorts section (reading a listed Short, the ladder gate, the counted angles, the card's number) |
| `npm run deploy` | preview on Netlify, checked; `-- --prod` to publish |
| `npm run summary:forward` | sends the old Summarized address on to `/summary` on this site: a checked preview, `-- --prod` to publish. Run once, on the owner's word (done 4 Dec 2026); it needs running again only if this site's name changes |
| `npm run week:confirm` | record that the owner viewed the live set and confirmed it (only on their word) |
| `npm run week:status` | where every week stands: local only, online, or confirmed |
| `tools\set-key.cmd <name>` | the owner saves an API key at a hidden prompt: `youtube`, `tmdb`, `twitch-id`, `twitch-secret` (`-Remove` takes one out) |

Reads that are run by hand or by a task, each saving to `data/pulls/<day>/` unless it says otherwise:

| Tool | Reads | Key |
|---|---|---|
| `tools/screen.mjs <file>` | a quick count for a list of candidates before any is written up: YouTube's most-viewed videos of the last month for each, with how many channels have one past 10,000 views (a floor, not a total) | none |
| `tools/pull-shorts.mjs <file>` | Shorts on a list of questions, for a Shorts section: what YouTube lists when asked for Shorts alone (its own order, rounded counts), then an exact count, day and length for the biggest on each (`--ids a,b` reads named Shorts; `--read` prints what is saved) | none |
| `tools/pull-short-tabs.mjs <monday>` | the Shorts tab of every channel behind this week's Shorts formats (`format_match`): its newest 60 Shorts with the views YouTube shows, one public request per channel, so each format is read against its channels' own normal Short (`lib/format-read.mjs`; `--dry` lists the channels, `--channels a,b` adds some) | none |
| `tools/pull-market.mjs <monday> --new` | the channel pages behind topics added mid-week, on top of the pages already read (the virality read needs them) | none |
| `tools/pull-search.mjs <monday> --new` | only the search questions a mid-week rework added (anything answered in the last three days is left alone) | none |
| `tools/pull-roblox-charts.mjs` | Roblox's public charts (top playing, trending, up-and-coming) with each game's age and, from 4 Dec 2026, how many a server holds, who made it and the top of its page (the same answer carries them, so no extra request) | none |
| `tools/log-players.mjs` | players right now in every Roblox game we follow, one line a day in `data/players-log/` | none |
| `tools/pull-wiki.mjs` | Wikipedia page views for every topic that names an article | none |
| `tools/pull-topics.mjs` | each topic's most-viewed videos of the last 30 days, with exact views, dates and lengths | `youtube` |
| `tools/pull-his-allout.mjs` | his uploads that link an All Out game in the description | `youtube` |
| `tools/pull-tmdb.mjs` | family and animation releases in the next 60 days | `tmdb` |
| `tools/pull-twitch.mjs` | Twitch's most-watched games | `twitch-id`, `twitch-secret` |

A tool that wants a key says so and does nothing without one. The three key-gated API tools have
not been run against the live services yet: no key has been saved.

## One site, two versions (live since 4 Dec 2026)

The owner asked on 3 Dec 2026 for the two sites to become one, and on 4 Dec for the summary to be
what the site opens on. It went live on 4 Dec 2026 on the owner's yes ("Yes, publish it"). On 7 Dec
2026 the owner asked for the full version to be the default, and later the same day for the summary
to be the default again and the full version to be called "In-Depth". Both versions are always
built, and two switches say which one opens. In this file "the full pages" and "the in-depth pages"
are the same thing.

- **What it is.** Every week has two versions of each page. The summary (the picture-led pages
  described under "At a glance" below) lives under `/summary/...`, and the newest week's first
  summary page is also the site's front page, `/`. The full pages keep the addresses they have
  always had, `/week/<monday>/<section>/`, so a link shared before still opens the same page.
  Directly after the logo, every week page carries the same small switch, "View: Summary | In-Depth"
  (the words are `SUMMARY_LABEL` and `FULL_LABEL` in `lib/views.mjs`; "In-Depth" since 7 Dec 2026),
  with the version you are on filled in; it goes to the same section in the other version (an
  idea's summary page goes to that idea's card on the full page). Research and Past weeks exist
  once, so they have no switch. The logo goes to `/` from both versions.
- **The switches.** `config.json`, under `"site"`, both the owner's, like `locked`, and only the
  word `true` turns one on. `"summary": true` builds both versions, and `"summary_first": true` opens
  the site on the summary: `/` is the newest week's first summary page and every week page carries
  the switch. That is how it stands (4 to 7 Dec 2026, and again since later on 7 Dec). With
  `"summary"` alone the site opens on the in-depth pages and the summary is under `/summary/` (part
  of 7 Dec 2026). With neither, `npm run build` builds the in-depth pages only: no `/summary`, no
  switch on any page.
- **A preview without turning it on.** `node tools/build.mjs --summary-first`, then `npm run deploy`
  (a preview address only). `npm run deploy -- --prod` refuses to publish a folder built that way
  while the switch is off, so the Monday run cannot put it online by itself.
- **Netlify builds the site again as it deploys** (`netlify.toml` runs `node tools/build.mjs`), so
  the folder on disk is what gets checked, not what goes up. The deploy tool tells that build what
  the checked folder held through one name in its environment, `IDEA_LAB_SUMMARY_FIRST`, and takes
  the name off for a folder built without the summary. Never set it by hand.
- **Turning it on, on the owner's yes.** Add `"summary_first": true`, then `npm run build`, then
  `npm run deploy -- --prod`. Every deploy of a site built this way is also checked to open on the
  summary, with a way to the full version and back (`pairProblems` in `lib/views.mjs`), and, when the
  site is locked, that `/summary/` is behind the password too. Going back is the same three steps
  with the switch off.
- **The old address forwards** (the owner, 4 Dec 2026: "Forward it"). Every address on
  https://idealab-summarized.netlify.app answers with a 302 to the same page under `/summary` here,
  so a kept link still lands. `npm run summary:forward` (`tools/forward-summarized.mjs`) published
  that; it can be undone by putting back an earlier deploy of the old site in the Netlify dashboard.
  The old separate build is gone: `tools/build-glance.mjs`, `tools/deploy-glance.mjs`, `dist-glance/`
  and the `glance` scripts were removed the same day. `glance/` stays: it holds the summary's
  stylesheet and script, and the old site's Netlify link, which the forward uses.
- **The summary's foot links to Research and Past weeks**, which exist once, in the full version.
- **The weekly check names an id that cannot be an address** (used twice in the week, also when only
  the capitals differ, or not starting with a letter or digit), so a set is never written and then
  refused by the build.
- **Where the code is.** `lib/views.mjs` (the switch and its checks), `lib/glance-build.mjs` (writing
  the summary into `dist/`, the owner's switch, what a deploy may send), `tools/build.mjs` and
  `tools/deploy.mjs`. The plan is `docs/superpowers/plans/2026-12-03-one-site-two-views.md`.

## At a glance (the picture-led version)

The summary: a second, much shorter version made from the same published sets. It was first built
as its own site (the owner's decision of 2 Dec 2026, reversed on 3 Dec: see "One site, two versions"
above); that address now forwards here. What follows describes its pages. Passages about the
separate site's own build, deploy and Netlify site (`npm run glance`, `glance:deploy`,
`dist-glance/`) are history: those were removed on 4 Dec 2026. Three things read differently in
the one site: every address below sits under `/summary` (`/summary/week/<monday>/<tab>/`), the
bar also holds the "View: Summary | In-Depth" switch, and a link from a summary page to its full card
stays in the same tab, because the full card is now in the same site.

- **Getting around it is two things only** (rebuilt 2 Dec 2026, after the owner found the first
  version confusing: one page eleven screens long, nine small things in the bar, and a dark pop-up
  that stepped through all 66 tiles).
  - *The tabs across the top*: SSundee, SSundee Plus, Top picks, then the other sections in the
    set's order. That order is the owner's, 2 Dec 2026 (`LEAD` in `lib/glance.mjs`). Each tab is
    its own page, the one you are on is underlined, and the bar holds nothing else but the logo
    and the week.
  - *A card opens that idea's own page.* It has one way back (a button to its tab, which lands on
    the card you came from), says "3 of 13 · All Out games", and has the idea before and after it
    at the foot. Nothing opens over a page, and no idea is listed twice on a page.
- **All Out first, here too** (house rule, 2 Dec 2026: an idea that cannot be built as an All Out
  game never leads). The SSundee tab is the main site's SSundee page in short, so it opens on the
  All Out games ("Build it on All Out, then play it") and puts "Videos on other people's games"
  underneath, each under its own heading. The games therefore have no tab of their own in a week
  that has the main channel's section: a tab holds `parts`, and the SSundee tab holds two (the
  games section, then the lane; `OTHER` names the second). An All Out idea's page is at
  `/week/<monday>/ssundee/<idea>/`; a tile's `group` is the tab it is shown on and its `part` is
  the set section it came from. Stepping and the count stay inside a part. The Top picks list the
  games' first picks before every other pick (`first` in `glanceModel`). The address the games
  tab had for a few hours (`/week/<monday>/all-out-games/…`) is sent on to the SSundee tab by a
  `_redirects` file the build writes (`movedPaths`). A week with no main channel section keeps
  an All Out games tab.
- **The pages.** `/` is the newest week's first tab, so the site opens on SSundee (a week with
  neither channel in it opens on its Top picks; `homePath`). `/week/<monday>/` is the week's Top
  picks: the ideas marked to do first, each saying where it is from, the All Out ones first, then
  a door to each tab (1.4 screens on a 1,440 by 900 desktop). `/week/<monday>/<tab>/` is a tab:
  every card in it. `/week/<monday>/<tab>/<idea>/` is an idea: the pictures large,
  the title and its alternates, the number with its full label, up to four chips, the contest, our
  thumbnail in words, the one thing to check first, and a button to the idea's full card on the
  main site. Below that come up to four blocks (4 Dec 2026, when the team asked for more to read
  once an idea is opened, with options so it stays open-ended; games and Shorts joined the same
  day): the case for the idea across the full width, with its links kept (`why_now`, or a Short's
  `from`), then "In depth" (the set's `detail` paragraphs), the steps (its beats, numbered; a
  Short has none, its ladder is the pitch above) and the other ways (its `options`). The headings
  change with the kind of idea and come from one place, `moreWords` in `lib/set.mjs`: a video has
  "Why now", "How the session runs" and "Other ways to run it"; a game "Why now", "How a round
  plays" and "Other ways to build it"; a Short "Where it comes from" and "Other ways to shoot
  it". The blocks under the case are side by side on a wide screen (two columns when there are
  no steps) and stacked on a phone. The full card prints `detail` and `options` in its opened
  part (`moreBlock` in `lib/render.mjs`, on a video card, both game cards and a Short's card);
  `detailOf` and `optionsOf` in `lib/set.mjs` are the one reading of them, and `checkMore` there
  is what the weekly check asks. A thumbnail reference has no page: its card opens the video. This week that is 43 pages.
- **A card** is an idea's pictures, the viral thing or the game, the title, one number and one
  line, plus the first thing the set marks as pointing down (players falling, the numbers leaning
  against) when there is one.
- **A link that leaves the site says so.** It carries a small arrow and opens in a new tab, so the
  reader's place here is kept: the videos, the full cards and the full site.
- **An id is an address.** A section's and an idea's id are folders in a page's address, so the
  build stops on an id that is used twice in a week or is not plain letters, digits, dots and
  dashes (`unusableIds`).
- **Nothing is written for it.** `lib/glance.mjs` reads a compiled set and picks the fields
  (`glanceModel`); `lib/glance-render.mjs` prints them. No figure is worked out or typed, so the
  number on a tile is always the number the main site's card leads with. The build fails on anything
  private (the same gate as the main site, `lib/private.mjs`) and checks that every "Full card" link
  lands on a card in `dist/`.
- **Pictures** are the videos' own thumbnails, loaded from YouTube in the size the slot needs
  (320, 640 or 1,280 wide). A video with no 1,280 picture falls back to the 640 one in the browser.
  An idea has no picture of its own until it is made: its page prints the thumbnail brief instead.
- **Kept light** (3 Dec 2026). Pictures are nearly all of what a page weighs, so:
  - the 640 and 1,280 files are asked for as WebP (`i.ytimg.com/vi_webp/<id>/…`), which YouTube
    serves at about half the JPEG's weight (read from this week's 114 videos: 44 KB against 80 KB
    at 640 wide, 118 KB against 222 KB at 1,280; at 320 the JPEG is the smaller file and is kept);
  - each slot is offered only the files it can use (`SLOT` in `lib/glance-render.mjs`): a card's
    picture stops at 640 and the small pictures in a card of three at 320. Only the top pick's
    large picture and an idea page's main picture may take the 1,280 file. Before this a phone
    took the 1,280 file for every single-picture card;
  - one picture a page is fetched first (`lead`), the others at the top of the page load with it,
    and the rest wait until they come near the screen.

  The SSundee page's 50 pictures went from 2.25 MB to 1.37 MB on a desktop and from 3.98 MB to
  1.37 MB on a phone with a 2x screen (the files each page chose, read in the browser, summed from
  the sizes YouTube reports). The style sheet and the script are asked for with a mark of their
  content in the address (`/style.css?v=…`) and sent with a one-year `immutable` cache header
  (`_headers`), so going from tab to tab asks the server for the page alone; the deploy check
  fails if either is missing. A `speculationrules` line lets Chrome and Edge get a page of this
  site ready while the pointer rests on its link; other browsers ignore it, and the app's own
  browser pane does not act on it, so that part was not seen working here. A tab with two parts
  has one small heading line of its own, and the line under each heading is one short sentence,
  so the first pictures start 87 px higher on a desktop and 145 px higher on a phone.
- **It works without its script.** Every tab, card and way back is a plain link to a real page.
  `glance/app.js` only adds comforts: the current tab scrolled into view on a phone, the left and
  right keys on an idea's page, the light and dark switch (at the foot), and a smaller picture
  where a video has no large one.
- **A dated event** (the spotlight's) is named in words on its own section's page. The running
  countdown stays on the main site's tab.
- **Publishing it.** `npm run glance:deploy` runs the tests, builds `dist-glance/` with its full-card
  links pointed at the live main site, sends a preview and checks it (the front page is this
  week's top picks with its tabs, every section's page answers, an idea's page has its way back and
  its full-card link, search engines are told to leave it out, no page links to this computer),
  then checks every full-card link against the live main site. `-- --prod` then publishes, checks
  the live address the same way and puts the previous version back by itself if it fails. Publish
  the main site first when a set has changed, so the cards it links to are there.
- **Its own Netlify site.** Its site id and link live in `glance/` (`glance/.siteid`,
  `glance/.netlify/state.json`), and `tools/deploy-glance.mjs` runs the Netlify tool from that
  folder with the site named on every command. `glance/netlify.toml` is empty on purpose: it stops
  the tool walking up to the main site's settings. The link trap in "Deploying" applies here too:
  never run a `netlify` command by hand in either folder.
- **It has no lock.** If the main site is ever locked again (`site.locked` in `config.json`),
  `glance:deploy` refuses to publish, but what is already live there stays open until it is taken
  down. Lock or take down this site in the same breath as the main one.

The research behind the layout is `reports/Picture led idea site design.md`, the design is
`docs/superpowers/specs/2026-12-02-idea-lab-at-a-glance-design.md` and the build plan is
`docs/superpowers/plans/2026-12-02-idea-lab-at-a-glance.md`.

## How a set is made

```
ssundee-idea-lab (scans, daily reports, his labelled uploads) ─┐
outlier-trends (ViewStats sweeps) ─────────────────────────────┼─> lib/ledger.mjs   every collected number, by video id
data/pulls (his feeds, his whole catalogue, the market read) ──┘        │
                                                                        v
tools/fit-model.mjs  ──>  data/model/<day>/model.json      sets/drafts/<monday>.json  (hand-written, ids only)
                                   │                                    │
                                   └──────────> lib/compile.mjs <───────┘   fills numbers, tests each ingredient, makes the estimate
                                                        │
                                                 lib/set.mjs checkSet       rules: play-now, variety, no repeats, cited
                                                        │
                                               sets/<monday>.json  ──>  tools/build.mjs  ──>  dist/
```

The source folders in `config.json` are read, never written.

## The analysis (`tools/fit-model.mjs`, `lib/stats.mjs`, `lib/score.mjs`)

- **His channel**: ridge regression of log views on 29 things about each labelled upload, with video
  age and date always in the model. Strength chosen by repeated 10-fold cross-validation, ranges from
  800 bootstrap refits, and a permutation test that the out-of-sample skill is not luck.
- **Trend test**: for every video on the scanned channel pages, take out the channel's own level and
  an age curve; a topic's lift is the mean of what is left over its matching videos, with a p-value
  from shuffling within channels. A scan of every title word and pair is corrected for how many were
  tried (Benjamini-Hochberg).
- **His whole catalogue** (`lib/catalog.mjs`): every upload against the 60 around it in time, recent
  ones counting more. A Bayesian ridge regression on title words, title shape and each idea's
  ingredients, tested by predicting his newest 960 uploads from older ones only; that test sets how
  hard words are shrunk and how much the model's lifts are discounted.
- **The market read** (`tools/pull-market.mjs`): each idea's `search` questions on YouTube, then the
  newest long videos of every channel found. A topic is never tested on the channels a search for it
  found. The average is guarded: no video counts past a 1-in-20 result, and a channel counts by the
  square root of its videos on the topic.
- **The estimate** (`lib/score.mjs` `ideaEstimate`, `plusEstimate`): the topic starts from the
  measured spread between kinds of his videos, is moved by the market only as far as lifts elsewhere
  have carried over to him (a measured slope), and is updated by his own record. Title wording and
  the labelled-uploads model are averaged at weights fitted on held-out videos and added on top.
  What is unknown about the topic stays in the range in full.
- **Is the game still popular** (`lib/popularity.mjs`, `tools/pull-search.mjs`,
  `tools/pull-players.mjs`): what is left of a game since he posted his videos on it. Players: the
  count now against the months he posted (Steam's live count and monthly history; Roblox only has
  our own reads). Audience: of the year's most-viewed videos for the idea's searches, views on
  those uploaded in the last two months against the months he posted, each allowed for its age.
  The share left is the two combined. `ideaEstimate` then works the estimate out twice, with his
  videos on that game in full and with them left out, and averages the two with the share left as
  the weight on the first; the gap between them is added to the variance, so a marked-down estimate
  is never a surer one. A game is also read against its own best (its best month, or its highest
  day where that is all a tracker shows), and the lower reading counts: under 25% left it is taken
  out of the set, unless 100,000 or more are still playing, which reads "Past its peak, still big"
  and is never a first pick. The 30-day direction of its players is stated when there are readings
  for it; an audience direction is stated only when a resampled range is clear of zero.
  The share is measured; using it as the weight is a rule (constants at the top of
  `lib/popularity.mjs`), not something fitted.
- **Topics** (`lib/topics.mjs`): a game idea names the viral thing it is built around. Its reading
  comes from dated YouTube searches for the last year and the last month, long videos and Shorts
  apart: videos, channels and views in the last 30 days against the 30 before, and how its videos
  are spread over the year. The grade (strong, some, early, thin) is a rule on channels in the last
  30 days, with Wikipedia page views, a dated event or a linked sighting standing in for a topic
  nobody has made a video on yet.
- **Does a game wear off** (`lib/sequence.mjs`): for every game named at the end of his titles with
  3 to 60 videos, each video's result against its place in that game's run, a game compared only
  with itself, the range from re-drawing whole games. Other channels are read the same way as a
  cross-check. While the whole range is on one side of no change, `ideaEstimate` marks down an idea
  on a game he has already posted and widens its range.
- **The radar** (`lib/radar.mjs`, `tools/radar.mjs`): candidates before a set is written. It finds;
  it does not judge. Nothing from it reaches the site unless an idea is written and checked.
- **Where a game stands** (`lib/lane.mjs`): one reading shared by the two lists below. A game is
  posted (a title of his names it, or the set says so), in the set, passed (dropped from a set, or
  in `config/passed-games.json` within the last 30 days, or at any age when its row says
  `"for_good": true`) or open. Names are compared as plain words
  with tags and brackets taken off; a one-word name has to sit beside "roblox" in the same title,
  and bare-word hits are handed over to be read, never counted.
- **The riser list** (`lib/risers.mjs`, `tools/risers.mjs`): open Roblox chart games with a reason
  to look now, from the saved chart reads alone. "Up" always means up by more than the chart itself
  that day (the middle change of the games on both reads), because a Friday lifts everything. Left
  out, and counted: labels past mild, servers under four (named, so the reader can overrule), themes
  the house rules exclude. Each row carries the market panel's recent long videos naming the game.
  It finds; it does not judge.
- **The Idea Lab import** (`lib/idealab.mjs`, `tools/import-idea-lab.mjs`): the sibling project's
  saved lists read as leads for the SSundee page and marked with the same reading. That folder is
  only read. Pitches for All Out, for Shorts and for games not built yet are left out, and each
  list says how old it is (past 14 days it is called stale).
- **The scorecard** (`lib/followup.mjs` `scorecard`): what a set said about an idea against what
  the video did, once it has been up for 14 days. Printed in the weekly brief.
- **All Out** (`tools/pull-allout.mjs`, `lib/allout.mjs`): game names, players and plays copied from
  the `allout-genres` hourly collector. No network, no user ids, and that folder is only read. From
  the samples it works out plays a day, minutes a play, and what happens to a new game after its
  launch week. A game idea's label (proven, open, small) is read off the like games already there
  by a rule of ours (`PROVEN_DAYS`, `PROVEN_PLAYS` in `lib/compile.mjs`), not a fitted one. It also
  reads what holds a play longest (`market.holds`): minutes per play by the games' own tags, busy
  games only, each tag against the rest with a shuffle test.
- **The game loop gate** (`lib/loop.mjs`): every game idea states its loop in three lines (what you
  do every few seconds, what you get inside a minute, why you go again). The check refuses a
  missing line and a core action that rests on waiting or watching.
- **A Shorts section** (`"kind": "shorts"`, `lib/shorts.mjs`): ideas for Shorts in one format, where a
  count climbs from rung to rung. Each card is a pitch in words, in order (4 Dec 2026): the title,
  the first second, each step, the last shot, and only then the Short it borrows from, small. That
  holds in both versions: in the summary a Short's card has no picture at all (`pitchTile` in
  `lib/glance-render.mjs`), and its own page leads with the words. Its one number is the views on
  the Short it borrows from, read on that Short's own page, and no estimate is made (the models are
  fitted on long videos). A section may name another section's tab (`tab`, `tab_name`): in the
  summary the two are then one tab, the named section's ideas after this one's. The Ragdoll Shorts
  and the Ragdoll videos share the "Ragdoll" tab that way, the Shorts first; the full version keeps
  a page for each. The ideas live in `shorts`, not `ideas`, so the other
  tools leave them alone. The check refuses a ladder that does not climb or reads as hurt.
- **A showcase** (`"showcase"` on a spotlight, `lib/showcase.mjs`): a spotlight about one of our own
  games, where every idea is a full-length video that also sells the game. The toys the game has are
  listed once, in the overview, and an idea may only use those. See WEEKLY.md, "A showcase".
- **Outside facts** (`data/pulls/<day>/facts.json`): figures read on other people's pages, each
  saved with its link and quoted with `{f:<id>}`. A fact with no link fails the check.
- **Thumbnails** (`tools/thumb-stats.py`, `lib/thumbs.mjs`): brightness, colour and edge strength
  measured on his uploads and on the search results, then tested against views with the title
  allowed for (weighted least squares, resampled ranges). A draft is placed against the picks, the
  search pool and his last 600 uploads. The measures describe the whole picture: they cannot tell
  rich detail from clutter, and the page says so.
- **Outlier strength**: a lead video's multiple ranked against outliers from channels its own size.
- **Fortnite formats**: format effects with the era taken out. **SSundee Plus**: permutation tests,
  because 14 videos is too few for a regression.
- **SSundee Plus estimate, since 14 Dec 2026** (`plusEstimate`, the owner: "there should not be 19 ideas that are games SSundee hasnt played that doesnt make sense"): other channels now count, through the measured carry-over slope with its whole uncertainty in the range, and the estimate has two levels, the kind of video (his series, or the mixed party-and-co-op record) and the game itself. A game the channel has never played reads from other channels with a wide range instead of the channel default. `PLUS_KIND_SHARE` (0.5) is our rule, not fitted. On the site every SSundee Plus idea that passes the rules is shown open; one without a clear read says "No read on this channel yet" (`lib/backed.mjs`). The section leans on games he already plays there.

The two-sided question (is it working out there, and does it suit this channel) follows
`tra-trendscout`, which scores every trend twice the same way.

Everything is seeded, so the same data gives the same numbers.

## Hosting

Live since 2026-12-02 at https://the-idealab.netlify.app (Netlify site `the-idealab`, id in
`.siteid`, under the owner's main team; the names `idealab` and `idea-lab` were taken). **The site is
open to anyone with the link** (the owner's decision, 2 Dec 2026). It still asks search engines not to
list it. The lock is a switch, not gone: `site.locked` in `config.json`. Set to `true`,
`netlify/edge-functions/gate.js` asks for the password in the `SITE_PIN` variable, set from the local
`.site-pin` file, which is never committed and never printed. Locking it again is the owner's call.

**A week carries the last one over** (owner, 7 Dec 2026; one report back only since 14 Dec, so an idea is never carried twice). A new draft starts as a copy of last
week's (`npm run week:carry`, `lib/carry.mjs`): what still holds comes along marked `carried` with
the Monday it first appeared, what he has posted, what has faded and what has had its moment is
taken out, and this week's finds are written with no mark. The site then says which is which
(`lib/fresh.mjs`): "Carried over from 30 Nov" or "New this week", on the summary's tiles and idea
pages and on the top line of the full cards. The weekly check lets a carried idea past the
no-repeat rule only when the week it names really holds that `id`. WEEKLY.md, "Carrying last week
over", is the procedure.

**The weekly run publishes by itself, then asks.** One scheduled task, `idea-lab-weekly-set`, does
both of the week's runs (Mondays and Thursdays about 09:15; the Thursday run was a task of its own,
`idea-lab-thursday-update`, until the two were merged on 7 Dec 2026). It begins with
`npm run week:start`, which says which run is due by where the week stands (`lib/run.mjs`): the full
set when none is online for the week, the lighter update when one went online on an earlier day,
and nothing at all when another run is under way or the set went online today. A run leaves a claim
in `data/run-claim.json` and gives it up with `npm run week:done`; a claim left by a run that died
stops counting after eight hours. The run writes the set, checks it, runs `npm run deploy -- --prod`, and then asks the owner to
view the live page and confirm it (owner's decision, 2 Dec 2026). `sets/record.json` keeps both
marks for each week: the day it went online and the day the owner confirmed it, each tied to a
fingerprint of the set file, so a set that is written again needs putting online and confirming
again. `npm run week:confirm` records the owner's word; next Monday's gather flags a week that is
online but was never confirmed. The task only runs while the Claude desktop app is open. Its Thursday
run follows the Thursday section of `WEEKLY.md`: it reads the newest sweep from its own folder and
every idea's players afresh, adds what has risen since Monday to the All Out games (never as first
picks), takes out only what today's reads show has turned, publishes, and asks the owner to view it
again. It never refills a section to twenty. If Monday's run never finished, Thursday's writes the
whole set instead. If `week:start` says FULL for a week that already went online on an earlier day
(a later version was written and not put online), the run does the update instead and says so.

**One Windows task runs without Claude**: `IdeaLab-PlayerLog`, daily at 12:10, runs
`tools\player-log-task.cmd` (the Roblox chart read, then the player log; public pages, no key, a
handful of requests, output in `data\players-log\run.log`). A refusal writes `data\players-log\STOP`
and every later run does nothing until the owner removes it.

## Keys

Keys are optional: the set is written from public pages without any. Each is typed by the owner at
a hidden prompt (`tools\set-key.cmd <name>`), encrypted for their Windows login only under
`secrets/`, read in the process that needs it, and sent in a request header. A key is never put in
an address, a log line, an error message or a file under `data/` or `dist/`, and the build refuses
to finish if anything shaped like one is in a page. The YouTube client counts every call against a
daily budget (9,000 of Google's 10,000 units) and refuses a call that would pass it.

**Nothing private is published.** The build drops any sentence in a research note that names the
private Roblox vault, and refuses to finish if a text file in `dist/` still names it, a local user
path, or the other business.

**The link trap.** `D:\Claude\.netlify\state.json` links the whole workspace to a different site, and a
folder without its own state file inherits it. `tools/deploy.mjs` therefore refuses to run without this
folder's own `.netlify/state.json` and passes `--site` on every command. Never run `netlify link`,
`netlify deploy` or `netlify env:set` here by hand.

**Netlify builds the site again.** A deploy runs `node tools/build.mjs` on Netlify's side of the
tool (`netlify.toml`), so what goes up is that build's output, made from the published sets and
`config.json` as they stand, not the `dist/` folder as it was a minute before. See "One site, two
versions" for the one thing the deploy tool passes to that build.

`npm run deploy` makes a preview and tests that its front page loads and shows the newest week (and,
when the site is locked, that no password means no page and the right one opens it).
`npm run deploy -- --prod` does the same and publishes only if that passed, then tests the live
address the same way. If a locked site's live lock fails, it puts the previously published version
back by itself and says so; nobody has to be watching. Netlify tidies three links on the live research pages (it drops `.html`); they open the
same files, and every other file is byte-for-byte the local build. If this folder is ever rebuilt on another machine, write
`.netlify/state.json` by hand as `{"siteId": "<the id in .siteid>"}`; `--setup` is only for a site that
does not exist yet.

## Folders

| Folder | Holds |
|---|---|
| `sets/drafts/` | hand-written drafts |
| `sets/` | published sets, one per week, never rewritten; `record.json` says when each went online and was confirmed |
| `data/pulls/` | reads of his channels, his whole catalogue, the market, dated searches, player counts and the All Out game list, by day |
| `data/model/` | fitted models, by day |
| `data/briefs/` | what `week:gather` found, by week |
| `data/players-log/` | one line a day per Roblox game we follow, by month; `run.log`; a `STOP` file after a refusal |
| `data/radar/` | the radar's candidate lists, by day; also `<day>-risers.json` (the riser list) and `<day>-idea-lab.json` (the Idea Lab import) |
| `config/passed-games.json` | games looked at for the SSundee page and turned down (name, place id, day, why): kept off the riser list and the Idea Lab import for 30 days, or for good when a standing rule rules the game out (`"for_good": true`) |
| `data/api/` | the YouTube client's daily budget count; `STOP-<service>.txt` after a refusal |
| `config/watchlist.json` | channels the radar reads and Roblox games logged daily: drafted from data, the owner's to edit |
| `secrets/` | saved keys, encrypted for the owner's Windows login; never copied anywhere |
| `research/pieces.json` | the hand-kept list of research pieces; `research/files/` is the copied archive |
| `lib/`, `tools/`, `site/`, `test/` | code |
| `dist/` | the built site (generated) |
| `glance/` | the summary's stylesheet and script (the build copies them to `/summary` when the site opens on the summary), and the old separate site's Netlify link (`.siteid`, `.netlify/`, an empty `netlify.toml`), used only by `npm run summary:forward` |
