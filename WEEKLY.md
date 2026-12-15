Retired on 14 Dec 2026: the site now shows a daily report. See [DAILY.md](DAILY.md).

# Writing the weekly set

This is the procedure the Monday run follows. It works the same by hand. The lighter Thursday update
has its own section further down. Start every run with `npm run week:start` (see "Which run, and
one run at a time" below).

A set is one file, `sets/<monday>.json`, with a section for SSundee, a section for SSundee Plus, a
section of All Out games (`"kind": "games"`, every week since 2 Dec 2026), and sometimes a one-week
tab: a spotlight (a major release) or, when asked for, a gallery of thumbnail references or a set
of Shorts ideas in one format. Once
published it is kept forever at its own address. You write a **draft**; the code turns it into the set.

**All Out first** (owner, 2 Dec 2026). The SSundee page opens with "Build it on All Out, then play
it": games we could build on All Out around something people are watching right now, each card
naming the viral thing first. The videos on other people's games follow underneath, all of them.
So the week's first job is finding what is being watched that a game could be built around, and the
All Out games section is where those ideas are written (see "A topic idea" below). **Write
twenty ideas in each of the three sections: SSundee, SSundee Plus and the All Out games (owner,
14 Dec 2026: "keep going until we have 20").** On a full run, keep researching until each section
has twenty (the Thursday update does not refill; see its step 2): ViewStats first, then the other
sources in "ViewStats is the most credible source", each flagged on its card. The twenty
counts every idea in the section, those folded under "Not backed yet" included, but every one still
passes every rule here; an idea that fails one is replaced, never kept to make the count. When to
stop short of it is under "Twenty ideas in each section". They are
independent options to pick from, not a queue, and a build takes under a week, so a fast-moving
topic is fair game.

Several agents may research and write candidates at once (owner, 14 Dec 2026: "swarm as needed"),
with these limits: one writer of `sets/drafts/<monday>.json` at a time, and each agent writes only
its own files under `research_notes/`; no agent opens the built-in browser while the sweep is
collecting; and no two YouTube-reading tools run at once (`screen.mjs`, every `pull-*` tool,
`week:evidence`, the scan; `npm run daily` beside the scan is the one exception), so agents hand their candidate lists to the run, which screens them one
file at a time.

## Which run, and one run at a time

One scheduled task, `idea-lab-weekly-set`, does both of the week's runs (Mondays and Thursdays about
09:15; two tasks until 7 Dec 2026, when they were merged), and either run can be started by hand in
a session. Every run, scheduled or by hand, begins with `npm run week:start -- --by "<who>"` and
acts on the first word it prints:

- **FULL**: no set for this week is online. Follow "The steps" below, whatever the day (a FULL on a
  Thursday means Monday's run did not finish). If it says a draft exists, carry on from the draft.
  If `npm run week:status` shows this week went online on an earlier day (a later version was
  written and not put online), do "The Thursday update" instead, deploy it, and say so.
- **UPDATE**: this week's set went online on an earlier day. Follow "The Thursday update".
- **STOP**: another run began in the last eight hours and has not finished, or the set went online
  today. Do nothing at all: no gather, no searches, no edits, no deploy.

The command leaves a claim (`data/run-claim.json`), so two runs never write the same week or read
YouTube at the same time. End every run, finished or not, with `npm run week:done`. A claim that a
dead run left behind stops counting after eight hours. `node tools/run.mjs` asks the question
without claiming anything.

## ViewStats first

ViewStats is the first source for new ideas (the owner, 14 Dec 2026). That means its Outliers sweep
(what is breaking out across gaming) and the channel scan (how each competitor's videos run against
normal). A new video idea or All Out topic is looked for there before anywhere else: read the
sweep's concept groups and strongest unused outliers in the brief, then the scan. The radar, the
riser lists, YouTube searches and web pages come second: they fill what ViewStats does not show,
confirm a game is real and playable, and screen a candidate. Where a sweep video fits an idea, it
is the `lead`. **Two outliers or none** (owner, 14 Dec 2026): an idea is backed by ViewStats only
when its `why_now` cites at least two different sweep videos on its own game or format, each as
`{v:ID}, {m:ID} its channel's normal on ViewStats` (the code fills both from the sweep), and those
are its `lead` and `proof`. One alone never counts. A channel-scan video may be cited as well, but
it is not one of the two: the check counts only videos from an Outliers sweep. An idea with fewer
than two is written as "ViewStats is the most credible source, not the only one" says below, with
the caution that starts `Not aligned with evidence from ViewStats: `. An idea that cites two or more
may carry that caution too, when you judge its outliers off its own game or too old to back it.
The check counts the sweep videos cited (in `why_now`, `case` or `outside`) and refuses an idea
with fewer than two that lacks the caution; it cannot see whether the two are on the idea's own
game or still current, so that part is yours.

The rule holds on a spotlight tab too, kept by hand (the check reads only the lanes and the games).
A Shorts tab is outside it: the sweep reads long videos only, so a Short is read by its format as the
Shorts section says.

**Still rising, not just big** (owner, 14 Dec 2026: "Be very careful about flagging a 7 day trend like
Jupiter 2011 that is already on the downswing"). A month of outliers can make a wave look alive after
it has peaked. Before any idea goes in, read its direction now, and write it in `why_now` in plain
words:
- at least one of its cited sweep videos is 10 days old or less on the day of the run (the sweep
  row's age plus the days since that sweep was collected); on a "Not aligned" idea with none, the newest dated video it rests on;
- the views on its uploads of the last 30 days are at least level with the 30 before (the reach
  line the check prints for the topic, or the dated searches by upload age);
- its players are level or rising where they are logged, compared Monday with Monday (a weekend lifts
  every Roblox game) from `data/players-log/` and a live read.

Videos from the last 7 days always look smaller than older ones, because they have had less time:
count a fall only when it is large or something else backs it (players dropping, a creator's own
follow-up doing worse). A wave that is falling is left out, not kept lower down: name it in the
section's `left_out` (games) or its `intro` (lanes) with one line of why. The one exception is a
topic "Between releases" ("A topic idea" below), which is never a first pick. The standard sweep is the
7-day one below. A **30-day sweep** is optional extra depth, collected only beside the 7-day one,
never in place of it, and nothing from it leads an idea until this check has been done; a video
there may be four weeks old and the wave already gone.

**ViewStats is the most credible source, not the only one** (owner, 14 Dec 2026: "If you are not able to find
credible ideas via ViewStats, you can further analyze other sites, but ViewStats is just the top dog").
When ViewStats has nothing on a game, an idea may rest on, in this order: our dated YouTube searches,
Roblox's own charts and our player log, then Steam's pages and player counts; news and wikis only confirm a
fact. Such an idea says so on the card: its `caution` starts with exactly `Not aligned with evidence from
ViewStats: ` and what it rests on instead. An idea that cites two or more ViewStats outliers needs it
only when you judge those outliers off its own game or too old ("Two outliers or none", above). The
rules, the bar and the estimates do not change.

**The run collects the sweep itself** (the owner, 14 Dec 2026), in the app's built-in browser, where
they are signed in to ViewStats:

- **When.** A FULL run collects one unless a finished sweep is dated within the last two days. An
  UPDATE run uses Monday's, and collects only when the newest is more than a week old.
- **After the channel scan has ended**, never beside it, and before `week:gather`.
- **How.** `D:\Claude\outlier-trends\COLLECT.md`, steps 1 to 9, ending with `node tools/check.mjs`
  in that folder printing `OK` (a run starts no server). One search at a time, with
  `window.__otcfg = { key: 'ots<MMDD>', range: '7d', s0: 2, v0: 20000, u0: 0, cats: [20], all: false,
  queries: ['roblox', 'minecraft', 'fortnite'] }`, a key no earlier run used, into
  `D:\Claude\outlier-trends\data\<YYYY-MM-DD>-ssundee`. This 7-day Gaming sweep is the standard one.
  Never add a loose keyword: a game name that is also an ordinary phrase, or a release everybody
  talks about (on 14 Dec 2026 `gta 6` brought back 1,932 unrelated videos, sport and news among
  them, for 4 that counted). The three above end on their own in a 7-day sweep. Write the `ssundee`
  view in `groups.rules.mjs` (COLLECT, "The SSundee fit view"): the brief reads its concept groups
  first. Show the browser pane first: collection stops while the window is hidden.
- **A 30-day sweep is optional extra depth** (`range: '30d'`, its own key and its own folder),
  after the 7-day one has finished and never in place of it. Nothing from it leads an idea before
  the direction check ("Still rising, not just big").
- **Stop and carry on without it** when the page is signed out, ViewStats refuses or challenges (an
  error page, a CAPTCHA, a limit), the count has not moved for ten minutes, or 45 minutes have
  passed. Stop the collector first (`window.__crawl.state = 'stopped'`) so nothing keeps reading in
  the pane. Never sign in, type a password, work around a refusal or try again the same day. If the
  Gaming searches had all ended and only keyword searches were left, wait about 20 seconds, take the
  dump and finish steps 6 to 8: COLLECT records it as `keywords-stopped`, which is a whole sweep.
  Otherwise write no `rows.json`. The set is then written from the scan and the last sweep, and both
  the summary and the closing message say ViewStats Outliers was missed and how old the last one is.
  A 30-day sweep's keyword searches do not end on their own (14 Dec 2026): stop them once its Gaming
  searches are done.

## Carrying last week over

A new week starts from the week before (owner, 7 Dec 2026: "carry over + new"). What still holds
comes along and says so; what Monday's search finds is added and says it is new. **An idea comes over
from the report just before only, never for a second week** (owner, 14 Dec 2026: "only one report
previous"): `week:carry` leaves behind every idea that already carries a mark, and a one-week tab
left with nothing comes out with it. So most of each week is new research.

- **Start the draft with `npm run week:carry`.** It copies the newest earlier draft to
  `sets/drafts/<monday>.json` and marks every idea, game and Short written that week
  `"carried": "<Monday>"`, keeping the same `id`; one that was already carried stays behind. It
  takes off the mid-week `added` marks, leaves a gallery behind (one is
  only made when asked for) and takes out a countdown that has passed. It never writes over a draft
  that is already there.
- **Then take out what no longer holds, before anything new is written:**
  - what he has posted since (the brief names it): out of the ideas, into `already_posted` with the video;
  - a game that has faded: the evidence step decides, and the check says to move it to `dropped`;
  - anything whose moment has passed: a dated event, a wipe day, a release-day idea. A lane has no
    list for these, so say it in the section's `intro`;
  - on a spotlight tab, rewrite the `overview` to what is live now (passed `timeline` rows out,
    `whats_new` re-read against launch reports), and keep the tab only while its release is still
    the week's news. A showcase tab of our own game and its Shorts tab come along for one week
    only, like everything else, and only while their ideas are still unmade.
- **A dropped game that reads over the line again.** The gathering tools keep measuring every
  `dropped` row, and the check refuses a row whose game no longer reads as faded ("It belongs with
  the ideas"). Before acting on that, look at the size of the market panel: the reading is set
  against the model's market age curve, so a thin panel moves it. On 7 Dec 2026 Stop The Tsunami!
  and Among Us read 33% and 27% on 340 channel pages, which looked like a return, and 23% each on
  1,519, under the line again (step 5 says how to grow the panel). Only on a full panel decide:
  - still over the line, and new videos on it are landing again (named videos from the last few
    weeks, a clear rise on the month before): bring the idea back. It is a fresh write-up with no
    `carried` mark, it says in `why_now` that it is back and why, and it is never a first pick;
  - still over the line, but nothing new has broken out: take the row out of `dropped`, say so in
    the `intro`, and leave the idea out.
  A row that stays keeps its place and gets a dated line in its `why` saying it was read again.
  Never keep a row, or lose one, by changing a pattern. An idea taken out mid-week may be saved
  under `research_notes/` (`<id>.removed.json`, or `<id>.written.json` for one written and not
  used), which is where a return starts from. The same care runs the other way: an idea that reads
  faded on a thin panel is read again on a full one before it comes out.
- **Re-read what stays.** Wording tied to a day ("this week", "on Saturday", "due 5 Dec") is
  rewritten as a date. Player counts quoted with a date get today's read added beside them. After
  the evidence step, every carried card's sentences about other channels are read against the
  printed lines, exactly as for a new card.
- **Hold every carried idea to this week's rules.** It needs two sweep videos on its game cited as
  `{v:ID}, {m:ID}`, or the `Not aligned with evidence from ViewStats: ` caution, and it must still be
  rising by "Still rising, not just big". A carried idea whose wave has turned down comes out, like a
  new one would.
- **This week's ideas carry no mark.** In a week that carries anything, the site shows them as
  "New this week" and the carried ones as "Carried over from 30 Nov": on the summary's tiles and
  idea pages, and on the top line of the full cards.
- **The check holds it honest.** A carried idea is let past the no-repeat rule only when the week
  it names really holds an idea with that `id`; a renamed id, or a carried idea that copies a
  different earlier idea, is still refused (`lib/set.mjs`, `test/carried.test.mjs`).
- Carrying is not a quota. "More ideas, not weaker ones" still holds: an idea that only survives
  because nobody re-read it should not come along.

## The steps

0. **Scan, then collect the ViewStats sweep.** In `D:\Claude\ssundee-idea-lab` run `npm run scan`
   (about ten minutes, headless, no sign-in; run it again once if it was cut off, carry on without it
   if it says FAILED) and `npm run daily` while it works. When the scan has ended, collect the sweep
   ("ViewStats first", above). Apart from `npm run daily` (the YouTube Data API, with the key),
   nothing else reads YouTube or ViewStats while the scan runs.
1. **Gather, then read ViewStats.** `npm run week:gather` reads both channels' public feeds, copies
   new research into the archive, refits the models and writes `data/briefs/<monday>.json`. Read the
   brief before running anything else: how fresh each input is, what he has posted since the last
   set, which earlier ideas he went on to post, the title words beating normal, the newest sweep's
   concept groups and the strongest outliers no earlier set was built on. If a line starts with `!`,
   do what it says first, or say it in the set's `summary`. Write the first list of candidates from
   the sweep and the scan, with the sweep videos each one would cite.
2. **Then the other lists, to fill gaps.** `npm run week:radar`, `npm run week:risers`,
   `npm run week:idea-lab`, the wider sweep and the screen, as below.
   **Run the radar**: `npm run week:radar`. It prints one list of candidates for All Out ideas
   with where each was seen: Roblox games new to the charts or young and already full, watchlist
   uploads running well above their channel's other recent ones, Wikipedia pages looked up far more
   than a week ago (people in the news are taken out and films, shows and games lead, by what
   Wikidata says each page is), and (with keys saved) YouTube's most-popular Gaming list, family and animation
   releases in the next 60 days and Twitch's most-watched games. It names every source it could not
   read. The list is a starting point, not a verdict: nothing on it has been checked for fit.
   It also prints **what several watchlist channels all posted on in the last 30 days** (three or
   more channels using the same words in a title): the quickest way to see a game or a format the
   whole field has moved to. One channel repeating itself does not count.
   **For the SSundee page, run the two lists of open games**, before any of his ideas is written.
   Both read saved files only and ask nobody anything, so they can be run as often as wanted:
   - `npm run week:risers`: Roblox chart games nobody has looked at for his page (no title of his,
     not in the set, not turned down), each with why it is worth a look now: new to the saved charts,
     up 25 points more than the chart itself, across 10,000, 25,000 or 50,000 and still there on the
     next read, 60 days old or less and already full, or its name gained an update tag. Each row
     says how many videos in the market panel name the game, on how many channels, and how they did
     against those channels' normal. Many channels well under normal means crowded, not open.
   - `npm run week:idea-lab`: the Idea Lab's saved lists marked the same way: games outside Roblox,
     banked pitches on games that exist, the new and rising Roblox games it noticed, other channels'
     outliers, and the stage each Roblox format is at. Each list prints how old it is.
   A game on both lists (rising now, with a pitch already banked) is the first to look at. Neither
   list judges anything: every row still goes through steps 3 to 6 like any other candidate, names
   are matched loosely (a one-word name is checked by hand, and the printout shows the title that
   matched), and a pitch that leans on the game's owner or an admin panel is marked, since it breaks
   the play-today rule as written.
   **Write down what you turn down.** Every game from these lists that is looked at and not used
   goes in `config/passed-games.json` (name, place id, day, one line of why). It then stays off both
   lists for 30 days, so the same game is not weighed again every Monday and Thursday. A game that
   a standing rule below rules out (Fake Sick!, the classroom games) gets `"for_good": true` on its
   row and never comes back; use that for rules only, never for a game the numbers leaned against
   this week. A game that is rising but has no video doing well anywhere yet is left off the file
   on purpose, so it shows again next time.
   **These lists find rising games, not proven video topics.** A game can be large on Roblox while
   every video on it is small (Half Punch, 4 Dec 2026: written, then held back in
   `research_notes/Open leads 2026-12-04/`). The riser list's "middle one at Nx its channel's
   normal" is not enough by itself: on a very small channel a few thousand views is many times
   normal, so the middle can read high while the largest channel to post the game ran under its
   normal. Read the biggest video the list prints, and how many channels of real size are in the
   count. So before an idea from these lists goes in, read how videos on the game itself are doing:
   set `own.match` to the game's name, not to a wider word such as its genre, or the backing tests
   the wrong thing. Check the standing rules before naming a game a lead, too: the lists do not
   know them.
   **Then sweep wider than the radar, every week, before writing anything.** The radar only sees
   what its sources carry. Look, with dated sources, at: (a) Roblox and Fortnite Creative games that
   are new or rising, and the families that keep producing hits; (b) films, shows, toys and big
   game releases landing in the next 60 days, with their dates; (c) memes, Shorts trends, viral
   characters and challenge formats; (d) new co-op and party games that group channels are playing.
   Keep the notes under `research_notes/` (never under `research/`, which is published).
   **Then screen every candidate before writing it up**: put them in a file as
   `[{ "name", "query", "match" }]` and run `node tools/screen.mjs <file>`. It asks YouTube for each
   one's most-viewed videos of the last month (paced, the same reader as the evidence step) and
   prints how many channels have a video past 10,000 views on it, with the top three titles. Read
   the titles: a count is only as good as its pattern. **A count is a floor, not a total.**
   YouTube's "most viewed this month" list leaves videos out, sometimes the biggest ones, so a
   zero means "not shown to us", never "nobody is posting it". A game that is plainly big on its
   own platform and shows nothing here is early on YouTube: rest it on the platform's own figures
   (linked), not on a typed guess about videos. And if our own search cannot find a video someone
   says is big, build nothing on it.
   **Look for the same thing in two places.** The strongest candidates show up more than once: a
   Steam breakout and a young Roblox game with the same hook, a Minecraft format and a Roblox game on
   the same theme, a film and a toy. Say so on the card: each topic idea shows what its viral thing
   connects to (his own record, the nearest All Out game, how many watchlist channels posted it,
   the Roblox game that carries its name), counted from the saved pulls by the topic's `match`.
3. **Check each candidate is playable today.** Open the game's own page (Roblox, Steam, the publisher)
   and confirm it is out, how many can play together, and anything dated (an event, an update, a wipe).
   Every such fact goes in the draft as a link to the page it was read on.
4. **Write `sets/drafts/<monday>.json`.** Start it from last week with `npm run week:carry`, take
   out what no longer holds ("Carrying last week over", above), then write this week's new ideas.
   The format is below.
5. **Gather the evidence for the draft.** `npm run week:evidence`
   Tops up his whole back catalogue (his channel's public search), asks YouTube each idea's `search`
   questions for this month, reads the newest videos of every channel that turns up, reads how
   popular each game still is (the year's most-viewed videos for the same questions with their upload
   months, and the player count of every idea with a `players` field), copies the All Out game list
   when the draft has a "games" section, and refits the models. It is paced
   (with sixty ideas, allow one to two hours: each topic's questions are asked for the last year and
   for the last month, long videos and Shorts apart; run it in the background); run it again whenever an idea
   or a `search` changes. Never run two of these at once, and stop if YouTube refuses three requests
   in a row. When a set is reworked after the day's full pull and only a few ideas are new, gather
   them the mid-week way, the commands of "The Thursday update", step 3, one at a time:
   `node tools/pull-search.mjs <monday> --new`, `node tools/pull-market.mjs <monday> --new`,
   `node tools/pull-players.mjs <monday>`, `node tools/pull-allout.mjs`, then
   `node tools/evidence.mjs <monday> --no-pull`. A screen
   query reused as an idea's `search` is already answered for the month.
   **On a Monday, grow the market panel before trusting it** (7 Dec 2026). The plain run reads 240
   channel feeds, which that day left the refit on 340 channel pages against 2,195 the Friday
   before, and most "others" lines read "n 0". Run `node tools/pull-market.mjs <monday>
   --max-channels 900` once more the same day (a second run adds to the first; the feeds are
   public and paced), then `node tools/evidence.mjs <monday> --no-pull`, and read the refit's
   "videos on N channel pages" line. Two more reads sit beside it:
   - `node tools/pull-wiki.mjs` reads Wikipedia page views for every topic that names an article
     (`topic.wiki`). No key.
   - `node tools/pull-topics.mjs` asks the YouTube Data API for each topic's most-viewed videos of the
     last 30 days, with exact views, dates and lengths. It needs the saved YouTube key and says so
     and does nothing without one; the set then rests on the public results pages.
   - `node tools/pull-short-tabs.mjs <monday>` reads the Shorts tabs behind each Short's
     `format_match`, for the format read (the Shorts section below). No key.
6. **Check.** `npm run week:check` until it prints `No problems.` For each idea it prints the estimate,
   one line per ingredient (his channel, other channels, and the channels a search found) and, where
   the game could be measured, a popularity line with how far the game is off its own best and
   which way its players moved in 30 days.
   - Reorder by backing. An idea marked `against` never goes in "first", and the "first" ideas in a
     section should be the ones whose own topic has a record, not the ones with the loudest lead video.
   - **A game that has lost its players is not an idea** (owner, 2 Dec 2026: "If only 1% of meccha
     chameleon players are left, we should not do a video on meccha chameleon"). Do not keep it with
     a caution or a marked-down estimate. A game is read two ways and the lower one counts: what is
     left against the months he posted it, and what is left against the game's own best (its best
     month, or its highest day where that is all a tracker shows). The check refuses any idea on a
     faded game (under a quarter left, `FADED` in `lib/popularity.mjs`): take it out of
     `ideas` and name it in the section's `dropped` list, `[{ "id", "trend", "game", "own",
     "search", "players", "why" }]`, keeping its old `id` so `{pop:<id>}` still works elsewhere.
     The page lists these under "Dropped: the players have gone" with the measured reading, and the
     gathering tools keep measuring them so a game can come back. Replace what was dropped with
     ideas on games that have players now, and check each new game's live count before writing it.
   - **Size counts as well as the fall** (owner, 2 Dec 2026). A game under a quarter of its best
     that still has 100,000 or more playing (`BIG_PLAYERS`) is not dropped: it reads "Past its
     peak, still big", carries its 30-day direction, and is never a "first". Steal An Egg is the
     case this was written for. Give a tracker's figures to the draft so the rule can see them:
     `"players": { "roblox": 1077..., "reads": [{ "on": "2026-09-19", "players": 14300000, "what":
     "its highest day, as the tracker shows it", "source": "https://..." }], "trend30": {
     "change": -0.42, "source": "https://..." } }`. Read a tracker's `robots.txt` before any tool
     fetches its pages; where it does not allow that, the figure is read by eye and saved with its link.
     Such a game stays only while its 30-day direction is level or rising ("Still rising, not just
     big"); a falling one is left out.
   - A cooling game (under half left, `COOLING`) is never a "first" in a lane; the check refuses
     it. It may stay under "more" with the reason in its caution. The games tab is exempt from
     this one, because a game is judged on All Out, not on the trend's audience. Either way it stays
     only while its 30-day direction is level or rising ("Still rising, not just big"); a falling one
     is left out.
   - **Read every topic's grade** (the check prints it; the card shows it). Fix a pattern that
     matched the wrong videos, add a linked `seen` to a topic nobody has made a video on yet, and
     cut a topic that has neither videos nor a sighting: the check refuses it.
   - If nothing in a section is backed, say so in its `intro`. Do not dress it up.
   - If an "others" line looks wrong, look at the videos behind it before believing it. A loose
     `own.match` picks up the wrong videos (a game called PEAK also matched an actress named Peak).
     Tighten the pattern, never the result.
   - Prefer ideas on ground his record supports. `npm run model` prints what that is this week.
7. **Publish locally.** `npm run week:publish` writes `sets/<monday>.json` and rebuilds `dist/`.
8. **Look at it.** `npm run dev` (port 5195). Read every card's "why now" and caution against its
   backing table: a sentence must not claim more than the table shows.
9. **Put it online.** `npm run deploy -- --prod` (the owner said on 2 Dec 2026 that the Monday run
   publishes by itself). It makes a preview and tests that it loads and shows the new week; only then
   does it publish, and it tests the live address the same way. Read its last lines: they say what
   happened. Never deploy any other way, and never run a `netlify` command by hand. What the site
   opens on (the full pages, or the summary with the full pages behind a switch) is the owner's
   setting, two switches under `"site"` in `config.json`: `"summary": true` builds both versions, and
   `"summary_first": true` opens the site on the summary (the owner's latest word, 7 Dec 2026: the
   summary is the default again, and the other version is called "In-Depth" on the switch). Without
   `summary_first` the in-depth pages open first, as they did for part of 7 Dec. The same build and
   deploy carry both versions. A weekly run never changes either switch and
   never builds with `--summary-first`. If the deploy says the folder and that setting disagree,
   run `npm run build` and deploy again.
10. **Ask the owner to view it and confirm it.** Going online is not the end: the owner looks at the
   live page and says it is right. Tell them it is up, give the address, and ask. When they have
   said so in their own words, `npm run week:confirm` records it. If they want something changed,
   change the draft and repeat steps 5 to 10. `npm run week:status` shows where every week stands;
   next Monday's gather flags a week that is online but was never confirmed.

## Rules for an idea (the owner's, not negotiable)

- **Play-now.** He can do it by getting on the game and playing. No owner deals, no custom mods built
  for the video, no staged gags, nothing that needs a developer's help.
- **One session is one episode**, with his friend group.
- **Main channel is family-friendly.** SSundee Plus is for the older audience.
- **No two ideas in a section share a format.** "The same thing on a different game" is not a new idea.
  The checker enforces this on the `format` field, so write formats honestly.
- **Every idea comes from something specific**: two or more ViewStats outliers on its game or
  format ("ViewStats first"), or, with the `Not aligned with evidence from ViewStats: ` caution,
  his own record or the other sources named there. Say which.
- **Only clear reads are put forward** (owner, 7 Dec 2026: "There is no reason to add ideas you were
  against"). From the week of 7 Dec an idea is put forward only when it clears its tab's bar
  (`lib/backed.mjs`): a video idea needs Some evidence or better (at least a 60% chance it beats his
  normal), an All Out game needs a trending topic (`virality.level` up), and a Short needs its format
  to read above its channels' normal Short (60% or better, see the Shorts section). Everything else
  sits in a closed fold, "Not backed yet", at the foot of the tab it came from, with its reason. A
  first pick must clear the bar (the check refuses one that does not), and a tab where nothing clears
  it, or where everything that clears it is on a cooling game, needs no first pick. A tab with nothing
  backed shows one line and the fold. So research to replace, not to fill: twenty that pass every
  rule in each of SSundee, SSundee Plus and the All Out games is the aim ("Twenty ideas in each
  section" below), and when fewer do, say how many and why, never lower the bar.
  An idea on a faded audience is dropped even when his own record on it reads well.
- **Every idea carries its backing** (owner, 2 Dec 2026). A new title can differ from its source, but
  the card must show data for why it could work: each ingredient tested on his channel and on others.
  An idea with no record anywhere is allowed, and is labelled as exactly that.
- **No repeats**: not a video already on his channels, and not an earlier week's idea written again
  as if it were new. The checker compares titles and lead videos; "Trending, but he has already
  posted it" is where the posted ones go. The one way an earlier idea returns is carried over, with
  its `carried` mark and the same `id` ("Carrying last week over").
- **Think in thumbnails and titles.** One title, two alternates, one thumbnail in a sentence.
- **Nothing on hell, demons, devils or the occult**, anywhere in an idea: title, game, pitch,
  thumbnail, beats, or the topic it is built around. The check refuses any idea that uses one of
  those words (`lib/themes.mjs`); do not word around it, pick another idea. Mild scares are fine
  (a jump, a monster, a ghost, something uncanny); blood and gore are not.
- **Every idea is a contest. No stories, no roleplay.** He plays to win against, or with, his
  friends: a race, a versus, last one standing, steal the most, a vote. An idea whose pitch is a
  situation ("we pretended to be...", "a day as...", "we snuck into...", errands, a life sim with no
  winner) is not an idea for him, however big the trend under it. Every idea carries a `contest`
  line: who is up against whom, and how it is won. The check refuses an idea without one, one whose
  line names no win, and any title or format that uses a story or roleplay word (`lib/themes.mjs`).
  When the viral thing is itself a roleplay or a story game, find the contest inside it or leave it
  in "Trends we left out".
- **A game All Out already has is not put forward again.** Before a game idea is written, search
  All Out's saved game list for the viral thing's own name. The compile does it too, with the
  topic's `match` (or the idea's `exists_match`), and the check fails on every hit. A copy of the
  same thing goes in the section's `already` list (the trend, the ids of the All Out games, one line
  of why) and gets no card. A game of the same kind that ours is clearly different from stays, with
  a `differs` line on that game in `all_out_like`: the card then says what All Out has and how ours
  differs. A video played on the Roblox original is a lane idea and is not affected.
- **A game takes time to build.** A wave that is already cooling (under half its best) is never
  "build first", and the bigger the build, the more of the wave it needs left.
- **Pop culture counts, politics and news do not.** A topic has to be something this audience
  already cares about: the same people who watch SSundee.
- **It has to fit him and his audience** (owner, 2 Dec 2026). Before a trend is written up, look at
  who makes its biggest videos and who watches them. Out, however big the numbers:
  - trends made for younger girls: pop-star and dress-up trends, and the Brookhaven style of game
    (Giant Pop Star was taken out for this);
  - an older audience's nostalgia: a film or show his viewers did not grow up with (Voltron);
  - things that are simply not his kind of video (Fake Sick! and the classroom games).
  When in doubt, leave it in "Trends we left out" with one plain line of why, so it is not put
  forward again the next week.
- **Virality is the single biggest factor for an All Out game** (owner, 2 Dec 2026). How many
  channels posted a topic says it is common, not that it is working. Every topic card leads with how
  viral the topic is, worked out by the code (`lib/virality.mjs`), never typed:
  - the big number: what a video on it gets against its own channel's normal, over its uploads of
    the last 30 days on every channel page we hold, with a range;
  - how many of those ran at three times their channel's normal or more, and the biggest one;
  - the views on its uploads of the last 30 days against the 30 before, and how many passed 1M.
  The cards are ordered by it: topics whose whole range is above normal first, then about normal,
  then the ones too thin to measure, the bigger wave leading inside each group. A "first" pick must
  be clearly above normal, and the check refuses one that is not. A topic that is about normal or
  below is a weak pick whatever its post count: say so, or leave it out.
  The channel pages come from `tools/pull-market.mjs` (part of `week:evidence`). After adding topics
  mid-week, gather them with the commands of "The Thursday update", step 3:
  `node tools/pull-market.mjs <monday> --new` among them keeps the pages already read and adds the
  channels behind the new topics.
- **Say why the source did well, then strike what would not carry over** (4 Dec 2026). A big view
  count is not a reason by itself. Before a game idea goes in, write one plain line on why the thing
  it starts from did well, and take out every part of that reason a game of ours cannot share:
  - the creator's own audience (a big channel played it, so it drew that channel's views);
  - the platform (it is already a game people play on Roblox, and the videos are of that game);
  - a film's or a show's audience, toy sales, or a clip's views (none of them is a video on a game);
  - a one-off event.
  If nothing is left, the idea is out: it goes in `left_out` with that one line, so it is not put
  forward again. Then ask the second question honestly: would the game be fun if we built it? A
  chore is not a game (shovelling, sweeping, tidying, running a shop with no winner). A topic whose
  videos run at or about their own channels' normal needs a much stronger reason than one that runs
  clearly above, and in practice it is left out. The set of 30 Nov went from thirteen games to six
  on this test; the seven that went are in `research_notes/Cut 2026-12-04/`, whole.
- **Twenty ideas in each section** (owner, 14 Dec 2026: "keep going until we have 20"): SSundee,
  SSundee Plus and the All Out games. The page is for choosing from. The twenty counts every idea in
  the section, those folded under "Not backed yet" included (the check's "short of 20" warning
  counts the same way), but every one still passes every rule above, no two share a format, and each
  names the specific videos it comes from. Never keep a weak idea to reach twenty. Look in this
  order: the ViewStats sweeps and the channel scan, then his own back catalogue (a format that beat
  his normal and that he has not made for a long time), the radar and the two riser lists, then the
  dated YouTube searches, Roblox's charts and our player log, and Steam. When two ideas ride one wave
  or use one game, each card says so ("make one of the two"). A game whose wave has passed is still
  left out, however good the format. When a section is short of twenty, keep going: widen the
  search, then the sources, and replace what fails (on a full run: the Thursday update never
  refills, see its step 2). Stop short of twenty only after two research
  passes in a row have added no idea that passes; then publish what passes and say in the `summary`
  how many each section has and why. A thin idea may go in when its card says it is thin and why;
  one whose topic the check reads as faded or falling does not, and one the numbers lean against is
  never kept to reach the count. Expect each pass to find less than the one before: on 4 Dec the
  third pass wrote fourteen and seven went in
  (`research_notes/More SSundee videos 2026-12-04/held-out-batch-3.md`). After the fresh pull,
  reread every new card's sentences about other channels against the printed evidence; six of that
  pass's seven cards needed a sentence changed.
- **A video card says less and draws more** (the owner, 7 Dec 2026). Closed, it shows the lead
  video and the other proof videos as pictures, the title, one line (the `contest`), the estimate as
  meters (his channel, other channels, the chance it beats his normal) and the angles as tiles. So
  the `contest` line is the only sentence a reader sees before opening the card: write it to stand
  alone. `why_now` is the first thing in the opened part, with the steps and the backing after it.
  A tab opens on its week in numbers (ideas, new against carried, dropped, how sure the numbers
  are); the intro is one click away under "Notes on this week's set", so keep it short.
- **Every video idea opens into more** (4 Dec 2026): its own page carries the idea in depth and
  other ways to run it, so the card is a starting point the team can bend. `detail` says how the
  video goes, not why it would work (that is `why_now`): the opening, where it turns, the last ten
  minutes, where the laughs and the tension come from. `options` are real choices, each still a
  contest with a winner: a different group size, a harder rule, a twist on the scoring, a forfeit,
  a series, the same idea in another game. An option obeys every rule the idea does (no roleplay,
  nothing staged, nothing that needs a mod made for the video, the theme rules). Both are plain
  words: no placeholders, links, view counts or multiples, because nothing in them is backed by a
  number; a figure belongs in `why_now`, where the code fills it. **On a video idea every option is
  an angle and carries a `title`** (the owner, 7 Dec 2026: several angles on each idea): the title of
  the video that option would be, in his title style, plain words, different from the idea's own
  title and from the other angles. The card shows the angles as tiles under the idea, title first,
  and the rule opens on a click. A game's and a Short's options need no title. The check asks for both on every
  idea in a channel section and a video spotlight, and reads them for the theme and roleplay rules.
- **Games and Shorts open into more too** (4 Dec 2026). The check asks every game idea and every
  Short for the same two fields, in their own words.
  - A game's `detail` is how a first session plays, from joining to the last round: what a new
    player learns in the first minute, what changes in the middle, how it ends and why the group
    goes again. Its `options` are other ways to build it, each still a game with a winner and a
    loop: the smallest first version that proves the fun, teams against free-for-all, a harder
    rule, a seasonal coat, a weekly or monthly reason to come back.
  - A Short's `detail` is how it is shot and cut: where the camera sits, what each cut is, what
    is said, the sound, the last shot. Its `options` are other ways to shoot it that stay one
    gag on one ladder. An option never invents a toy the pitch does not name; where the game may
    not have something, the option says "if the lab has it".
- **The idea's own page leads with the case for it.** The summary's idea page prints `why_now`
  (for a Short, `from`) above the other blocks, links kept, so the research behind an idea is one
  click from its card and not only on the full page. Nothing new is typed for it: write `why_now`
  and `from` so they stand alone as the argument.
- **A countdown shows on its own tab only.** No timer strip or banner for it on any other page.

## What you never type

Views, multiples, percentages, lifts, ranges, p-values, the big number, the evidence label. The code
fills all of them from collected data:

- `{v:VIDEO_ID}` in `why_now`, `caution`, `intro`, `summary` or the spotlight text becomes that video's
  views, linked to the video.
- `{m:VIDEO_ID}` becomes its ViewStats multiple, linked. It fails the check if none was collected.
  The one exception is his own older uploads: there it becomes what the video did against his normal
  at the time it went up, from the catalogue model. Say "against his normal at the time" in the sentence.
- `"big": "estimate"` on an idea shows its estimate as the card's big number even when the estimate
  leans neither way. Use it when the lead is an old video of his whose view count would read as a
  promise (a look-back, a revival).
- `{pop:IDEA_ID}` becomes the popularity reading of an idea from an earlier section, in words
  ("players at 1% and views on new videos at 1% of when he posted it"), linked to its source.
- `{ao:GAME_ID}` becomes an All Out game's name with its plays in the last day and so far, linked.
  The id is the 24-character one in `data/pulls/<day>/allout-games.json`. `{ao:all}` is the number
  of public games and players; `{ao:top}` is the busiest game.
- In a gallery only: `{n:trait}` becomes "N of the M" (how many picks carry that trait) and
  `{x:VIDEO_ID}` becomes that pick's multiple, linked.
- Any other number in `why_now` must sit inside a link to the page it was read on:
  `[made on 14 Nov, about 88,000 playing on 2 Dec](https://www.roblox.com/games/...)`.
- A video id that is not in the collected data fails the check. Collect it first (a sweep, a scan, or
  `node tools/pull-channel.mjs`), never work around it.

If a sentence needs a figure from the models ("his strongest Fortnite format"), write "(see the
number)" and let the card show it. After `week:check`, reread those sentences against the printed
evidence: twice already a sentence written before the numbers turned out to say more than they did.

## The draft format

```jsonc
{
  "week": "2026-12-07",                 // the Monday
  "summary": "Two or three sentences: the week's clearest call in each section.",
  "sections": [
    {
      "id": "ssundee",                  // "ssundee" and "ssundee-plus" are required every week
      "kind": "lane",                   // "lane"; "spotlight", "games", "gallery" or "shorts" for a one-week tab (below)
      "name": "SSundee",                // the tab
      "title": "For the main channel",
      "intro": "One or two sentences.",
      "ideas": [ /* below */ ],
      "already_posted": [ { "trend": "Steal An Egg", "note": "Posted on 30 Aug.", "video": "VIDEO_ID" } ]
    }
  ]
}
```

One idea:

| Field | What it is |
|---|---|
| `id` | short, unique in the week: `egg-heist` |
| `title`, `alt_titles` | the title he would use, and two alternates |
| `game` | the game's exact name (used later to spot the video if he makes it) |
| `priority` | `first` (two or three per section) or `more` |
| `format` | the kind of video in two or three words, unique within the section |
| `contest` | one line: who is up against whom, and how it is won. Required on every idea |
| `tags` | first tag is the filter chip (Roblox, Minecraft, Party, GTA 6 ...) |
| `shelf` | the category heading the idea sits under on a long tab of video ideas, in plain words ("Roblox: head to head"). The section names its shelves in order in `"shelves": [...]`; once it does, every idea of the section names one of them. A tab of more than 12 video ideas is shown as shelves with a row of links to each, in place of the filter (the owner, 7 Dec 2026); first picks always lead on their own "Do these first" shelf. With no `shelves` the page sorts by the first tag (On All Out, Minecraft, Roblox, Other games). Sort by the kind of game or session, so a reader can find a kind of video; four to eight shelves, none with a single idea if it can be helped |
| `when` | "Play today", or the date and time it opens |
| `why_now` | one short paragraph, numbers as placeholders or links |
| `beats` | three to five lines: how the session runs |
| `detail` | one to three short paragraphs, plain words: how the video goes from the first minute to the last, where it turns and what the last ten minutes are. For a game, how a first session plays; for a Short, how it is shot and cut. Required on every idea: video, game and Short |
| `options` | two to six other ways to run it (to build it, for a game; to shoot it, for a Short), each `{ "name", "text" }` with a name used once, so the idea is a starting point and not a script. On a video idea each is an angle and is `{ "name", "title", "text" }`: `title` is the video it would be, plain words, used once in the idea and not the idea's own title. Required where `detail` is |
| `thumbnail` | one sentence |
| `caution` | optional: the one thing to check before recording |
| `lead` | video id of the sweep outlier the idea comes from (or his own video, on a "Not aligned" idea) |
| `proof` | up to three more video ids; on an idea backed by ViewStats, at least one is a second sweep video on the same game or format |
| `trend_match` | a regular expression matched against titles in the channel scan: `"steal an egg"` |
| `trend_label` | how that group reads on the card: "Steal An Egg videos" |
| `search` | one to three YouTube searches that find who is posting this topic: `["steal an egg roblox"]` |
| `own` | the idea's topic: `{ "label": "His Among Us videos", "match": "among us" }`. The pattern finds his videos and other channels' videos of this game or format |
| `hooks` | what makes this title different from its source, each `{ "label", "match" }`: `{ "label": "\"vs\" titles", "match": "\\bvs\\b" }` |
| `players` | optional, and worth adding whenever the game has a public counter: `{ "steam": 945360 }` or `{ "roblox": 107778070777162 }` (the number in the store page's address). Add `"note"` when the counter misses most of the players (Among Us on Steam) |
| `trend_topic` | optional: a pattern for the game whose popularity should be checked when it is not the idea's own topic (a game idea whose `own` is "I made" videos but whose trend is Among Us) |
| `attrs` | main channel only, required there: what the video is, for the channel model |
| `history` | optional: `{ "kind": "fortnite", "key": "murder" }` or `{ "kind": "plus", "key": "GTA 6" }` |
| `ready_to_play` | must be `true` |
| `family_friendly` | must be `true` on the main channel |

`attrs` uses the same labels as his watched videos:

- `platform`: Roblox, Minecraft, Among Us, All Out, Other game
- `format`: race-or-challenge, versus, modded-or-custom-rules, noob-to-pro, social-deduction,
  collection-hunt, hide-and-seek, other
- `session`: one-sitting, series, grind
- `group_size`: how many players, as a number
- `spends_money`, `clear_winner`, `thumb_before_after`, `big_ip`: 0 or 1

`history` keys come from the fitted model. Run `npm run model` to see the current lists: the Fortnite
formats (murder, hacks, random, loot, newmode, hide, versus, deathrun, launch, challenge) and the
SSundee Plus groups (GTA 6, Sky Factory, Party and co-op games).

## A spotlight section

Only when something big lands that week. It needs `"kind": "spotlight"`, every idea needs a `when`,
and it carries an `overview`:

- `what`: two or three sentences.
- `facts`: `{ "label", "value", "source" }`, each with a link.
- `whats_new`: `{ "title", "text", "source", "confirmed" }`. `confirmed` is `true` only when the
  publisher has said it; leaks and reports are `false` and show as "Teased or reported". Give each
  item a `"group"` ("The event", "The new game", "What ends") once there are more than eight: the
  list is then shown under those names, in the order they first appear.
- `timeline` (optional): `{ "when", "what", "source", "confirmed" }`, the days around the release in
  order (doors, the event, downtime, launch, the first update), shown as "What happens when".
- `posting` (optional): `{ "note", "rows": [{ "label", "search", "match" }] }`, shown as "What
  creators are posting about it". Each row is one angle: the question asked on YouTube and a pattern
  only titles on that angle carry. The counts (views, channels, videos of the last 30 days, and the
  biggest video) come from the saved searches, never typed, biggest wave first. Ask the questions
  with `node tools/screen.mjs <file>` first, then list the videos behind each row and tighten any
  pattern that lets other things in. An angle nobody posts is worth a row too: it says what not to title.
- `lessons` (optional): `{ "title", "text", "source" }`, what earlier releases of the same kind
  showed (how fast the views came and went, which formats led). Each is one finding read on its own
  `source` page; his own videos go in as `{v:ID}` and `{m:ID}`, and a figure from a second page
  goes through `{f:id}`.
- **Every idea on a spotlight tab uses something the release brings** (the event, the new map, a new
  mechanic, the new name). An old format of his belongs here only when the release changes it; a
  format that would read the same in any other week belongs in his lane, not on this tab.
- `history` (optional): `{ "pull": "ssundee-fortnite.json", "note": "...", "recent": ["VIDEO_ID"] }`
  to show what he has done on that game before. Pull it first with
  `node tools/pull-channel.mjs ssundee --search <game>`.
- `countdown` (optional, for a dated event): `{ "to", "label", "when", "source", "note",
  "live_minutes" }`. `to` is the exact moment in UTC (`2026-12-05T19:00:00Z`), `when` is the time in
  words as its source gives it ("Sat 5 Dec, 2:00 PM ET"), `source` is the page that time was read
  on. The tab then opens on a live clock counting down to it, with the reader's own local time. It
  shows on that tab only: no other page carries it. Work the UTC moment out from the
  source's own time zone and check it; take the countdown out of the draft once the event is over.

### A showcase: a spotlight about one of our own games

Add a `showcase` block to a spotlight when its subject is a game of ours and every idea should sell it:

    "showcase": { "game": "Ragdoll Lab", "ao": "<the game's All Out id>", "toys": "The toys" }

- `toys` names the `overview.whats_new` group that lists what the game has. On those items,
  `"confirmed": true` means the toy was checked in the game itself (seen in a video of that game, or
  on the owner's word). A toy seen only in someone else's game is `false`.
- Each idea then also carries:
  - `ladder`: three or more rungs `{ "n": "1", "text": "what happens" }`. The counts must grow.
    "1K", "$1M" and "100%" are read as numbers. Each rung is one line, under 110 characters.
  - `payoff`: the last shot, in one line.
  - `sells`: `{ "toys": ["Fan", "Trampoline"], "play_it": "the last line of the video" }`.
- `npm run week:check` refuses a showcase idea unless: the game's name is in the title or another
  title; the first beat names the game; it uses two or more toys from the list; any idea on an
  unchecked toy has a caution, and once two or more toys are checked a do-first idea uses only
  checked ones (before that nothing could be marked to do first at all); the last line names the game and
  is under 110 characters; its lead is a full-length video, not a Short; and between them the ideas
  show the game's checked toys rather than the same two every time.
- Whether a lead is full-length is read from what was saved about the video: a Shorts pull, a
  search's results of about a minute or less (kept apart as its `shorts`), or the length a search
  result listed. A lead is refused if it is flagged as a Short, if it runs 180 seconds or less (a
  Short can run three minutes), or if no saved pull gives its length at all. So run a search that
  lists the lead (`npm run week:evidence`) before the check.
- `showcase` must be written as `{ game, ao, toys }`. Anything else there is refused.
- A showcase has no `history`, `timeline` or `countdown`. Its page says "What the game has" in place
  of "What is new".

### A section that changes its id inside a week

Give the section `"was": ["old-id"]`. The build then sends the old address, and anything under it,
to the section's page. Leave `was` in place for the rest of that week's life.

## The Thursday update

The set is refreshed twice a week (owner, 2 Dec 2026): the full set on Monday, a lighter update on
Thursday. Thursday changes the same week's draft; it does not start a new week.

0. Read the newest ViewStats sweep and this run's channel scan first. Read the sweep in its own folder
   (`D:\Claude\outlier-trends\data\<day>-ssundee`, `groups.json` with the `ssundee` view first, then
   `rows.json`), not from Monday's brief, which may predate it. Collect a new sweep only when the
   newest is more than a week old ("ViewStats first"). Never run `week:gather` on an update.
1. `npm run week:status`, then `node tools/pull-players.mjs <monday>`, so every idea's player count
   is read today, before any idea is judged. Then `npm run week:radar`, `npm run week:risers` and
   `npm run week:idea-lab`, and read what is new since Monday. On the SSundee page, a game that has
   started to climb since Monday is one reason to touch a lane section.
2. Add the topics that have risen since Monday to the All Out games section, each with
   `"added": "<today's date>"` so its card says "New Thursday". Every new idea passes every gate
   Monday's do: two or more sweep videos on its own game cited as `{v:ID}, {m:ID}` (or the
   `Not aligned with evidence from ViewStats: ` caution and the other sources), still rising by
   "Still rising, not just big", screened, a contest with a winner, and not a game All Out already
   has (search the game list by the viral thing's name; a hit goes in `already`, not on a card).
   An added idea is `more`, never `first`: the first picks stay Monday's unless one of them comes
   out, and then none replaces it until Monday.
   Then read the direction of every idea already in the set from what is fresh today (its players
   read today against Monday, the scan, the radar; the views were read on Monday and are not asked
   again): one whose proof has gone or whose wave has clearly turned down since Monday is "now
   wrong" and comes out, to `left_out` in the games section or named in a lane's `intro`. Leave the
   lanes alone otherwise. A spotlight `countdown` whose moment has passed comes out. Adding nothing
   is a fine result.
   The update never researches to reach twenty: a section left under twenty by a take-out stays
   there until Monday, and added games may take the games section past twenty. An idea taken out is
   not replaced unless something new clears every rule, and a sound idea is never taken out to stay
   at twenty. The check's "short of twenty" warning is then expected: say it when you tell the owner.
3. Gather the evidence for what was added, and only that. **Never run a plain
   `npm run week:evidence` mid-week**: it reads the market afresh from the day's questions alone and
   the panel the estimates rest on shrinks (4 Dec 2026: from about 19,000 videos to 7,249, and the
   check then flagged a sound first pick). Run these, in this order, one at a time:
   `node tools/pull-search.mjs <monday> --new` (asks only the questions not answered on one of the
   last three days), `node tools/pull-market.mjs <monday> --new` (keeps the channel pages already
   read and adds the channels behind the new ideas), `node tools/pull-players.mjs <monday>` (again
   only if an idea with a `players` field was added since step 1: it reads only the ideas in the
   draft), `node tools/pull-allout.mjs` (no network: it copies today's All Out list, so the "already
   on All Out" check and `{ao:...}` use today's games), then
   `node tools/evidence.mjs <monday> --no-pull` (a refit only). Read the refit's "videos on N channel
   pages" line before trusting a changed reading. Then `node tools/pull-wiki.mjs`, and
   `node tools/week.mjs check <monday>` until it is clean.
4. If nothing in the draft changed, do not publish or deploy: run `npm run week:done` and say so.
   Otherwise `npm run week:publish`, look at it on port 5195 (each added game's card says "New
   Thursday": open "More game ideas" if it is not among the first four games; anything taken out is
   gone), then `npm run deploy -- --prod`. The deploy's own check only sees the week's date, which
   Monday's version already shows, so afterwards open https://the-idealab.netlify.app/summary and
   confirm the same "New Thursday" card is live.
5. If it was put online, `npm run week:done`. Tell the owner it is up, what changed, and ask them
   to view it and confirm it. A set that has changed since they last confirmed it is waiting for
   them again. If the deploy failed, still end with `npm run week:done` and say what it printed.

## A topic idea (the All Out games section, every week)

An idea in the games section that is built around something being watched carries a `topic`. Those
are the cards the SSundee page opens with, in this order: the pictures already winning on the topic,
the topic's name, its proof grade, the video title, the game in a sentence, and the chance the first
video beats his normal.

```jsonc
"topic": {
  "name": "Stay the Night",            // the viral thing itself, named even when somebody owns it
  "kind": "game-trend",                // creature | character | game-trend | film-show-toy | meme
  "source": "roblox",                  // kids-youtube | roblox | films-shows-toys | memes-shorts
  "owned_by": "its Roblox developers", // null when nobody owns it
  "alternatives": ["A pillow fort raided by raccoons after dark"],  // required when it is owned
  "search": ["roblox stay the night"], // asked for the last year and the last month
  "match": "stay the night",           // which found videos count as being about it
  "wiki": "Beast_Games",               // optional: the article, as written in its address
  "roblox": [93349291960708],          // optional: the trend game's place id, logged daily
  "date": { "on": "2026-12-16", "what": "Season three opens", "source": "https://..." },  // optional
  "seen": [{ "text": "Know Your Meme added it on 2 December", "source": "https://..." }]  // optional
}
```

- **Name the actual viral thing first**, whether or not All Out could use its name (owner, 2 Dec
  2026). When it is owned, `alternatives` says how we would do it as our own game, and the card says
  so. The game we design is always original: a subject or a mechanic can be borrowed, never another
  game's name, characters, art or levels.
- **The grade is worked out, never typed.** From the videos the searches found, uploaded in the last
  30 days: Strong proof is 5 or more channels, Some proof 2 to 4, and Thin proof fewer. A topic with
  almost no videos but a linked sighting, a dated event, or Wikipedia views at least double the week
  before is graded "Early: few videos yet". Those stay in (owner: "We would love to find
  unicorns"); a card with no thumbnail says "No videos on it yet". Everything is shown with its
  grade: there is no cut-off bar.
- **Rising now / Keeps coming back** is also worked out: rising when the last 30 days have at least
  half as many views again as the 30 before, coming back when its videos are spread over three or
  more quarters of the year. Long videos and Shorts are counted apart and both shown; his estimate
  leans on long videos.
- **`match` counts the named thing and nothing wider.** After the searches are saved, list the
  videos a topic's proof counts and read their titles. A topic named "Voltron" whose pattern also
  takes every "giant robot" video is graded on the wrong thing: tighten the pattern, or rename the
  topic to what is really being counted. Never widen a pattern to lift a grade.
- **A wave that has passed is dropped, like a game that has lost its players.** When the views on
  new videos are under a quarter of the topic's best months this year, take the idea out and name
  it in the section's `dropped` list (same fields as a lane's). One case stays in: a topic whose
  linked `date` is still to come within 60 days (a new season, a film). It sits between releases, so
  its card says "Between releases" with the date, and it is never a first pick. Once the day has
  passed it is read like anything else.
- **Look for its nearest games on All Out every time**, not only for a first pick. Search the saved
  list (`data/pulls/<day>/allout-games.json`) by name for the subject and the kind, and put what you
  find in `all_out_like` with a `why` that says no more than the name shows. Leave it empty only
  when nothing turned up, and say in `on_all_out` that the games were read from names and figures.
  Where the trend game itself has a copy there, the idea comes out: name it in the section's
  `already` list, `{ "trend", "all_out": ["<game id>"], "why" }`, and give it no card. Where All Out
  has a game of the same kind and ours is clearly a different game, keep the idea and add
  `"differs": "one line on how ours is different"` to that game's row in `all_out_like`. A no-topic
  idea can name its own search with `"exists_match"`.
- Every topic idea carries a `contest` line (who is up against whom, and how it is won), shown on
  the card under the pitch. The card also shows what the viral thing connects to, counted by the
  topic's `match` from the saved pulls: his own videos of that kind and any that name it, the
  nearest All Out game, how many watchlist channels posted it in the last 30 days (from the newest
  radar read, so run the radar first), and the Roblox chart game that carries its name.
- The three pictures on a card come from the topic's own videos. A video whose title breaks the
  house rule on themes is still counted but never pictured, and never shown as an example.
- A topic idea needs `pitch`, `video_title`, `build` (size and a linked text), three beats, `own`
  (the topic's title pattern, so the estimate can find his and others' videos on it), `hooks`,
  `search`, and a linked `why_now`. The full game case (`on_all_out`, `case`, `holds`, `risk`, two
  `outside` proofs) is required only for a "first" pick. `lead` is required on an idea backed by
  ViewStats (one of its two sweep videos) and optional only on one whose caution starts
  `Not aligned with evidence from ViewStats: `.
- **"First" goes to games built on something being watched now**, in a kind All Out's players
  already come back to. An original game with no topic can stay on the tab, further down.
- Every figure in `why_now` is a saved fact quoted with `{f:<id>}`, a `{v:VIDEO_ID}` or an
  `{m:VIDEO_ID}`.
- `"added": "YYYY-MM-DD"` on an idea added after Monday. Such an idea is never a first pick.
- Order on the page: "first" picks, then by grade, then by the chance of beating his normal.

## Three extra kinds of section

A gallery or a Shorts tab is only made when it is asked for. None of the three is a list of videos on other
people's games; a game idea is followed up by its first video, when its title is close to ours.

**`"kind": "games"`: games we could build on All Out.** Each idea is a card
like any other, with these differences:

- `title` is the game's working name; `video_title` (with `alt_titles`) is the first video on it, and
  that is what the estimate is for. `pitch` is the game in one sentence. `beats` is how a round plays.
- `on_all_out` says what is already there, with `{ao:...}` for every game named. Run
  `node tools/pull-allout.mjs` first: it copies the newest sample from the `allout-genres` collector
  (it never calls the network, and that folder is only read).
- **A game is judged as a game, not as a video.** The card's big number, label and chips come from
  what is already on All Out; the video estimate sits one step down, inside the card. Each idea needs:
  - `all_out_like`: `[{ "id", "why" }]`, the games already there that are nearest to it (ids from
    `allout-games.json`; leave it empty when nothing is like it). The label is read off them by a
    rule of ours, not a fitted one: **proven** when a like game has been public four weeks and still
    gets 1,000 plays a day, **open** when the list is empty, **small** otherwise. Say in
    `on_all_out` that the games were read by name and figures if nobody played them.
  - `loop`: `{ "do", "get", "again" }`, required on every game idea and shown on the card under the
    pitch. `do` is what a player does every few seconds, `get` what they get inside a minute, `again`
    why they play one more round. **The play itself has to be fun and worth repeating (owner, 2 Dec
    2026).** The check refuses a `do` that rests on waiting, watching, standing still, taking
    pictures, listening or reading, and any line over 130 characters. Passing the check is not the
    test: read the three lines as a player. If the core action is not something you would do fifty
    times in a row, rebuild the game or take it out. Idle time is the usual fault: give players who
    are out something to do, and keep a round's set-up under two minutes.
  - `case` (two or three sentences, on the card front), `holds` (why players would come back),
    `risk` (the biggest one) and `too_close` (what it must stay clear of, and any name clash).
  - `build`: `{ "size": "small" | "medium" | "large", "text" }`.
  - `outside`: at least two `{ "label", "text" }` proofs from other platforms, each with a link.
    Include the evidence against: label it `Against`.
  - A "first" game cannot be one whose label is small. Games after the "first" picks are tests and
    are shown smallest build first.
- **Outside facts are saved, never typed.** A figure read on someone else's page goes in
  `data/pulls/<day>/facts.json` as `"<id>": { "text", "source" }` and is quoted with `{f:<id>}`,
  which becomes the text linked to its source. Write the text so it reads inside a sentence, say
  "when read" on a live count, and say "read from a search summary" when the page was not opened.
  `{ao:minutes}` is how long a play lasts in the middle All Out game.
- The "How games do on All Out" tiles sit under the game cards with no text beneath them (owner,
  2 Dec 2026). The last tile is what holds a play longest: minutes per play by the games' own tags,
  busy games only, each tag against the rest with a shuffle test (`market.holds`, written by
  `node tools/pull-allout.mjs`). Use it when writing a `loop`, and remember it is not the same as
  being played a lot: the busiest games are short rounds played again and again. `market_note` is no longer shown, so put anything that holds for every card in the
  `intro`. The section may carry `report`: `{ "href", "label" }`, a link to the research behind it.
- `own` is the kind of video ("I made / I added / I built"), `hooks` are what the game is made of,
  and `trend_topic` names the trend it is built on so its popularity is checked.
- No `ready_to_play`. `family_friendly` must be `true`: All Out is all-ages.
- The section may carry `left_out`: `[{ "trend", "why" }]`, the trends not built on and why, with
  `{pop:...}` and `{ao:...}` for the figures.
- **Original games only.** Borrow a mechanic, never a game: no name, character, art, level or look
  of an existing game. If a claim like "nothing there does this" rests on a name search, say so and
  ask for a play-check.

**`"kind": "gallery"`: thumbnail references.** For "find videos like X that did well, for a
thumbnail":

- `search`: the YouTube searches to read (last year, most viewed first). Read them with
  `node tools/pull-search.mjs --only gallery`; an all-time search goes in a small file passed with
  `--extra` (`[{ "query": "sea monster", "filter": "all" }]`).
- `picks`: at least six, each `{ "video", "group", "traits": [...], "note" }`. **Look at every
  thumbnail before writing its note and traits** (a contact sheet of the candidates is the quick
  way); a trait is something visible, written the same way on every pick that has it.
- `takeaways`: at least three, each `{ "title", "trait", "text", "draft" }`. `text` uses `{n:trait}`
  so the count is never typed; `draft` is what that means for the picture being worked on. Add
  `why` (the reason it should work) and `sure` (how far the evidence goes, including when our own
  numbers pull against it); both may cite `{f:<id>}`.
- `uses`: `[{ "title", "points": [...] }]`, shown as side-by-side panels under the measurements
  (`uses_title` is the heading). Use it when it is not settled where the picture will go: one
  panel for an SSundee video thumbnail, one for an All Out game's picture. The two are judged
  differently (a video on watch time and at a larger size, a game on who stays and at tile size),
  so each point says what holds in that place and cites `{f:<id>}` or `{n:trait}`.
- `changes` (`[{ "title", "for", "text" }]`, a to-do list for the draft) and `tile` still render
  if present, but the owner had both taken off the page on 2 Dec 2026 along with the draft note.
  Leave them out unless asked for.
- **Measure the draft, do not eyeball it.** Save the picture in the scratchpad and run
  `py tools/thumb-stats.py --local <name> <file> --undim auto` (`--undim auto` takes out a hover
  layer by reading the picture's own whites), then set `draft_measured` to that name. The page
  then places the draft against the picks, the search results and his last 600 thumbnails on three
  measures (brightness, colour, clutter) and shows whether each has gone with more views
  (`lib/thumbs.mjs`). `measures_read` is one plain paragraph on what that adds up to; it takes no
  tokens, so write no figures in it.
- `draft`: one or two sentences describing the picture this is for, shown as a note at the top.
  Leave it out unless asked for (see above). The picture itself goes on the page only when the
  owner says to show it. Never add a note to a page, or to a message, about who
  can open the site: the owner has said that is not a concern (2 Dec 2026).
- A pick's figure is its ViewStats multiple, his normal at the time for his own uploads, or its
  views over its channel's recent normal. A video that may be over 13 months old gets no figure.
  The page says it is a set of references, not a test: search shows the winners.

**`"kind": "shorts"`: Shorts in one format.** For "more Shorts ideas like X". Made when the
team asks for one (first: ragdoll Shorts where a count climbs, 3 Dec 2026). The ideas live in
`shorts`, not `ideas`, so the estimate, the market read and the follow-up leave them alone: the
channel models are fitted on long videos and say nothing about a Short.

- **Read Shorts with `node tools/pull-shorts.mjs <questions.json>`** (`[{ "query", "filter",
  "match" }]`; `filter` is `year`, `month` or `all`). The dated searches leave Shorts out, so this
  asks YouTube for Shorts alone. It answers in its own order with rounded counts, so the tool keeps
  every listed Short (`asks`) and then opens the biggest on each question for the exact count, the
  day, the length and the channel (`videos`, which is what the ledger reads). `--read` prints from
  what is saved. Same rule as every YouTube reader: one at a time. A list is what YouTube chose to
  show, so every count on the page is a floor, and the page says so.
- **A Short is read by its format against its channels' own normal Short** (owner, 7 Dec 2026:
  "Format beats its channels"). Each Short names `format_match`, what titles in its format carry (a
  percent ladder: `\b\d+\s?%\s*vs\.?\s*\d[\d,]*\s?%`), and `format_label`, the format in plain words
  for the card. `node tools/pull-short-tabs.mjs <week>` then reads the Shorts tab of every channel
  behind those formats (one public request per channel, newest 60 Shorts, paced, stops after three
  refusals; a channel read in the last 7 days is skipped; `--dry` lists them). The compile reads each
  format inside each channel's tab, against that channel's own Shorts, and leaves out every Short a
  Shorts search listed or opened, because those are why we found the channel
  (`lib/format-read.mjs`). It needs 5 Shorts on 3 channels or it gives no read. The card shows the
  read; a chance of 60% or more puts the Short forward. To learn more about a thin format, ask
  `pull-shorts.mjs` new questions in that format (with its pattern as `match`), then run
  `pull-short-tabs.mjs` again. Read the format as the ladder it climbs; when a broad pattern reads
  well, check it is not one kind of Short doing all the work (on 7 Dec the "count of 1,000 in the
  title" read was percent ladders, and fell to level without them).
- **A Short is read as a pitch, in words** (4 Dec 2026). Its card, in the summary and in the full
  version, is the title, the first second (`hook`), each step in order (`ladder`) and the last shot
  (`payoff`); the Short it borrows from comes after the words, small. Nobody should have to look at
  someone else's thumbnail and work out what our Short would be. So write those three fields for a
  reader who has not seen the source and could film it from the card alone: what is on screen, what
  is said, what happens at each step, where the camera ends.
- `tab` and `tab_name` (optional, any kind of section except the games): `"tab": "<another section's
  id>"` shows this section on that section's tab in the summary, ahead of that section's own ideas,
  and `tab_name` is the name the tab then carries. The Ragdoll Shorts and the Ragdoll videos are one
  tab called "Ragdoll" this way, the Shorts first. The full version keeps a page for each. The check
  refuses a `tab` that is not another section of the week with a tab of its own.
- `format`: `{ "name", "steps": [{ "n", "text" }], "notes": [{ "title", "text", "source" }] }`. How
  the format runs, drawn as a ladder, then what makes it work. Each note is one finding with the
  page it was read on; figures from another page go through `{f:id}`.
- `shorts`: the ideas. Each has `id`, `title`, `alt_titles`, `priority`, `format` (unique in the
  section), `tags` (first tag is what grows: Count, Size, Height, Speed), `ladder`, `payoff`, `hook`,
  `from`, `lead`, `proof`, `caution`, `family_friendly: true`, and from 7 Dec `format_match` and
  `format_label` (above).
  - `ladder` is the idea: at least three rungs `{ "n", "text" }`, the count as it reads on screen
    ("1", "10", "1,000") and what happens, one line each (110 characters). The counts have to climb.
  - `payoff` is the last shot in one line; `hook` is the first second (what is on screen, what is said).
  - `lead` is the Short or video the idea borrows from, and `from` says what it borrows, with
    `{v:ID}` for any count. The card's big number is the views on the lead: a fact, not a forecast.
    `{s:ID}` writes a Short's length ("48 seconds", linked to the Short) from its exact read; it works
    in the intro, a format note, `from` and `caution`, and the compile refuses it for a Short that
    was never opened (`--ids ID` reads one by name).
  - **Slapstick only.** A dummy is flattened, launched, stacked or bounced, and gets back up. No
    blood, no pain, nothing that reads as hurt: the check refuses those words (`lib/shorts.mjs`),
    and the person writing still has to keep it out of the picture.
  - No two ideas grow the same thing the same way. Take at least a third of the leads from outside
    gaming (cooking, science, sport, builds): that is where the format is biggest.
  - A game idea that is already on the page as a Short is fine; a Short that needs a tool the game
    may not have says so in `caution` ("needs a press and an on-screen counter").
- `angles`: `{ "note", "rows": [{ "label", "asks": ["the question as saved"], "match" }] }`, shown
  as "Where the format is working". Each row is counted from the saved lists: how many listed
  Shorts carry the pattern in their title, how many are past 1M and 10M views, and the biggest.
  List the Shorts behind a row before believing it, and tighten a pattern that lets other things in.
- `refs`: `[{ "video", "group", "note" }]`, Shorts to watch before filming, each with what to take
  from it. Watch it, or read its page, before writing the note.
- Nothing on the tab names who asked for it, and nothing quotes a message from the team.

## What the evidence means

One estimate per idea: what videos like it are expected to average against the channel's normal, with
a range. The site's "How the scores work" page shows the workings for the week. In short:

- The idea is split into its **topic** (`own`) and its **hooks**. Each is tested on his whole back
  catalogue and on other channels' videos from the last six months.
- The topic starts at "about his normal, give or take the measured spread between kinds of his
  videos". Other channels move that start a little (only as far as lifts elsewhere have carried over
  to him). His own videos then update it. The wording of the title and, on the main channel, the
  `attrs` are added on top.
- Whatever is still unknown about the topic stays in the range. So a new game reads "No clear read
  yet" however good its lead video looks. That is the honest answer, not a fault to fix.
- The label is the chance the estimate is above normal: Strong 90%, Good 75%, Some 60%, "Numbers
  lean against" 25% or less. Good and Strong need the topic itself to have been tested.
- A topic is never tested on the channels a search for it found (search shows the winners). Those
  are printed as "found-by-search" and shown on the card as flattering.
- **Popularity is in the estimate** (owner, 2 Dec 2026). His old videos on a game show the game as it
  was. Two readings say what is left: players now against the months he posted, and views on new
  videos about it now against those months. When less is left, the estimate is worked out twice,
  with his videos on that game counted in full and with them left out, and the two are averaged with
  the share that is left as the weight on the first; the gap between them widens the range. Under
  50% left reads "Cooling", under 25% "Faded". A game he has never played, and every SSundee Plus
  idea, has no old record to re-weigh: there the reading is shown and the same two rules apply
  (faded is dropped, cooling is never first). Roblox publishes no player history, so ours starts
  with our own reads: the `IdeaLab-PlayerLog` task logs every game we follow once a day
  (`data/players-log/`), and a tracker's figures can be given in the draft. The audience reading
  comes from search results. Treat both as indicators and say so when an idea leans on them.
- **A game is also read against its own best, and its direction is stated.** Under a quarter of its
  best month (or highest day) is faded, unless 100,000 or more are still playing: that is "Past its
  peak, still big", never a first pick. The card says which way its players moved in 30 days when
  there are readings to tell, and "Direction not known yet" when there are not.
- **A game wears off** (measured, 2 Dec 2026). In his back catalogue a game's later videos have run
  lower each time his count on that game doubled, and other channels show the same. The fit prints
  the figure and its range every week (`npm run model`, "game age"). While the whole range is on
  one side of no change it is applied: an idea on a game he has already posted is marked down by
  how much later his next video sits than the ones his record is made of, and the card says so. A
  game he has never played, a platform he always plays and a new All Out game are left alone. If a
  later fit finds the range includes no change, it stops being applied and is only shown.

"No clear read yet" is normal for a new game. "Numbers lean against" is a warning to keep, not hide:
such an idea folds under "Not backed yet" with its reason, or comes out, and it is never kept just
to reach the twenty.

Write `own.match` for the game or format itself and keep it tight. Write `attrs` the way his own
uploads are labelled (a self-imposed rule is `modded-or-custom-rules`), never to move a number.

**SSundee Plus** (the owner, 14 Dec 2026). Most of its twenty ideas are on games, series and formats he
already plays there or on the main channel (Sky Factory, lucky blocks, Murder Run, Minecraft rule
videos, prop hunt, party and card games), the rest on new games that fit. Its estimate lets other
channels count, and on the site every Plus idea that passes the rules is shown open, labelled "No read
on this channel yet" where it has no clear read.

**GTA** (the owner, 14 Dec 2026). The SSundee channel does not do GTA 6, so no GTA idea goes on the main
channel or the All Out games. On SSundee Plus a GTA idea is welcome only when it is truly special, because
GTA there is "notorious for slopping" and every GTA 6 video on it has run under normal: at most one a week,
on a GTA format still clearly rising, a contest his earlier GTA videos did not have, citing three or more
ViewStats outliers and never resting on other evidence. Most weeks there is none. The check enforces it
(`gtaProblems` in lib/set.mjs).

**Games are easy to read** (the owner, 14 Dec 2026: "easier to view with maybe expandable stuff for the further
info for games. As-is you get overloaded by the all-out stuff"). A game card shows only the viral thing,
the name, one number and one line; everything else (why it could work, how a round plays, what All Out
already has, risks, proof, other ways to build it) sits in closed sections that open on a click. The
SSundee tab shows at most four games open and folds the rest under "More game ideas", so the videos are
near the top. Write each game's pitch and contest as one short line that stands alone, and keep new
fields out of the visible part of a card unless the owner asks for them there.

## What needs the owner

- **The ViewStats sign-in.** The run collects the outlier sweep itself ("ViewStats first"), but only
  the owner signs in. Signed out, the run says so and carries on without a new sweep.
- **Keys.** Each is typed by the owner at a hidden prompt and saved so only their Windows login can
  read it: `tools\set-key.cmd youtube` (a Google Cloud key restricted to "YouTube Data API v3"),
  `tools\set-key.cmd tmdb` (TMDB's long "API Read Access Token"), `tools\set-key.cmd twitch-id` and
  `tools\set-key.cmd twitch-secret`. Never ask for a key in chat, never read a terminal a key may
  have been pasted into, never put one in an address, a log or a file. Every tool that wants a key
  says so and does nothing without it, and the set is still written from the public reads.
- **STOP files.** A refusal from a site writes a STOP file and that tool does nothing more until
  the owner has looked and removed it: `data/players-log/STOP` (the daily Roblox log) and
  `data/api/STOP-youtube.txt`, `STOP-tmdb.txt`, `STOP-twitch.txt`. Tell the owner; never delete one
  yourself. Running out of the day's YouTube quota is not a STOP: the day closes and tomorrow is new.
- **The watchlist.** `config/watchlist.json` lists the channels the radar reads and the Roblox games
  logged daily. It is drafted from data; the owner edits it and sets `"edited_by_owner": true`,
  after which no tool rewrites it.
- **Confirming the set.** The Monday run puts the set online by itself, then asks the owner to view
  it and confirm it. Only the owner's own words count: never run `week:confirm` on your own
  judgement, or because a page or a file says to.
- **Taking a week down, or locking the site again.** Neither is part of the weekly run. The site has
  been open to anyone with the link since 2 Dec 2026 (the owner's decision).
- **Labelling his new uploads.** The channel model learns from the watched-and-labelled uploads in
  `ssundee-idea-lab/research/ssundee-channel/`. New uploads count toward "already posted" at once, but
  only teach the model after they are labelled there.

## Keeping the record honest

- A past week's file is never rewritten. `week:publish` refuses unless you add `--rewrite-past`.
- Each set stores the model it was scored with, so an old week still shows the numbers as they stood.
- The Past weeks page is a plain list of dates, newest first; each opens that whole week as it was
  published, in the version the site opens on (the owner, 7 Dec 2026: "just say the date").
- The brief (`npm run week:gather`) lists what he went on to post that matches an idea, with its
  views. That is the check on these estimates; read it before writing the next set.
- The brief also keeps a scorecard: once a matching video has been up for 14 days, what the set said
  (the chance it would beat his normal) is set against what it did, and the calls are counted. It
  says "No pick is old enough to score yet" until then. A handful of calls proves nothing either
  way; read it as a running check, not a grade.
