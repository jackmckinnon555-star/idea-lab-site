# Idea Lab at a glance: design

Date: 2 December 2026. Status: live at https://idealab-summarized.netlify.app, its own site.
The owner asked for it in one sentence and then said "just build a draft", so every choice below
that they did not state is marked **my call**. The open choices are listed at the end.

> **The navigation was rebuilt the same day, and this note replaces what the sections below say
> about getting around** ("Structure", "A sheet", "It works without its script", the dialog
> paragraphs under "Accessibility"). The owner's word on the first version: "Make this more clear
> to navigate you made it too confusing".
>
> What was confusing, measured on the first version at 1,440 by 900: one page 11.3 screens long
> holding 66 tiles in groups laid out three different ways; nine small things in the bar (five
> jump links that only scrolled, "One at a time", "Dark", "The full site"); the first picks shown
> twice; a dark pop-up that stepped through all 66 tiles with small arrow and close controls; and
> links that left for another site without saying so.
>
> What it is now. Getting around is two things only:
>
> 1. **The tabs across the top.** "Top picks", then one tab per section, All Out leading. Each tab
>    is its own page (`/week/<monday>/` and `/week/<monday>/<section>/`), the current one is
>    underlined in its section's colour, and the bar holds nothing else but the logo and the week.
>    It stays in view on every screen size (two rows on a phone, the tabs scrolling sideways).
> 2. **A card opens that idea's own page** (`/week/<monday>/<section>/<idea>/`). The page has one
>    way back, a button named for its section that lands on the card the reader came from (outlined
>    there), "3 of 11", and the idea before and after it in that section at the foot. The left and
>    right keys do the same as those two links.
>
> The front page (`/`) is the newest week's Top picks: the ideas marked to do first, each once,
> then a door to every section (1.4 screens). Nothing opens over a page. No idea is listed twice
> on a page. A thumbnail reference has no page: its card opens the video. Every link that leaves
> the site carries a small arrow and opens in a new tab. The light and dark switch moved to the
> foot. Every tab, card and way back is a plain link to a real page, so the site still works
> without its script. In the code: `topPage`, `groupPage`, `ideaPage` and `glancePages` in
> `lib/glance-render.mjs`; `weekPath`, `groupPath`, `ideaPath` and `unusableIds` in
> `lib/glance.mjs`. `sheet`, `glancePage`, `pageIds`, `repeatedIds`, `neighbour` and `idIn` are gone.
>
> **The order of the tabs was then set by the owner** (the same day): "Rearrange so SSundee is
> First, SSundee Plus is Second, and top picks are third". So the tabs read SSundee, SSundee Plus,
> Top picks, then the other sections (All Out games, then the rest in the set's order), where the
> lines above say "Top picks, then one tab per section, All Out leading". It is this site's own
> order (`LEAD` in `lib/glance.mjs`); the main site keeps its own. **My calls with it:** the site
> opens on its first tab, so `/` is now the SSundee page and Top picks stays at `/week/<monday>/`
> (`homePath`); the Top picks page and its doors follow the same order, so SSundee's pick is the
> large card; every pick there says which section it is from.
>
> **All Out first, here too** (house rule, the same day: an idea that cannot be built as an All
> Out game never leads). That order had put his videos on other people's games first, the Minecraft
> villagers one as the largest card. The SSundee tab is the main site's SSundee page in short, so it
> now opens on the All Out games ("Build it on All Out, then play it") and puts "Videos on other
> people's games" underneath, each under its own heading. The games have no tab of their own in a
> week that has the main channel's section (their old address is sent on to the SSundee tab), an
> All Out idea's page is at `/week/<monday>/ssundee/<idea>/`, stepping and "3 of 13" stay inside a
> part, and the Top picks list the games' first picks before every other. This replaces "the main
> site keeps its own" and "SSundee's pick is the large card" in the paragraph above.
>
> **Made lighter** (3 Dec 2026, asked for as "Optimize this"; **my reading**: faster to load and
> quicker to reach the pictures, with nothing moved). Pictures were nearly all of a page's weight:
> the 640 and 1,280 files are now asked for as WebP (about half the JPEG's weight), a card is
> offered no file wider than it is drawn, and one picture a page is fetched first. The SSundee
> page's pictures went from 2.25 MB to 1.37 MB on a desktop and from 3.98 MB to 1.37 MB on a 2x
> phone. The style sheet and script are kept by the browser for a year (their address changes when
> they do), Chrome and Edge are told to get a page ready while its link is pointed at, a tab with
> two parts has one small heading line of its own, and the line under a heading is one sentence.
> The README's "Kept light" entry has the figures and where they were read.
>
> **My calls in the rebuild:** tabs as pages instead of a shorter single page (a tab that is a
> page can show where you are; a jump link cannot); stepping stays inside a section instead of
> running through the whole week (so "3 of 11" means something and Back is always one place);
> built and published without a mock-up first, because the request was about the live site and
> the version before it can be put back from Netlify.

## What was asked for, and why

> "I want to make a parallel site to the idea lab that is much more summarized and picture heavy."

The Idea Lab site (`D:\Claude\idea-lab-site`, live at the-idealab.netlify.app) carries each week's
video ideas for SSundee and SSundee Plus and the All Out games worth building. It is thorough by
design: every idea has its beats, its backing, the tests behind its number and where every figure
was read. This week that comes to about 61,000 words over five pages.

The request is for a second way into the same week that can be taken in by looking: mostly
pictures, a few words per idea, the reading left one click away. The owner has said the same thing
about earlier work in this project: sparse and visual, real thumbnails, one large number per item,
recommendations first, text behind an expander.

Who opens it and what they do next was asked once and not answered. **My call:** it is for the
same team, at the moment they choose what to make or build next, alone at a desk or together
around one screen. That is why the draft has both a page to scan and a one-idea-a-screen view.

## Goals

1. **A week in one look.** Someone who has not opened the main site can see what the week
   recommends, and which idea leads, without scrolling past the first screen.
2. **Pictures carry it.** Every idea is shown by the thumbnails it comes from, large enough to
   judge as thumbnails.
3. **A few words per idea.** A tile shows: what the idea rides on, the title, one number and what
   it is, one line, and a warning when the set has one. Target: under 50 words a tile.
4. **One step to more, two to everything.** A tile opens one screen with the idea's essentials.
   That screen links to the idea's full card on the main site.
5. **No second set of facts.** Every word and figure comes from the published weekly set. Nothing
   is written, typed or worked out for this site, so it can never disagree with the main one.
6. **No extra weekly work.** Publishing the week's set is all it needs.

## Non-goals

- Replacing the main site, or carrying its analysis, beats, sources or research archive.
- Going online. Putting it on an address, and which one, is the owner's decision.
- Being part of the Monday and Thursday run. That is an open choice below.
- Editing, voting, comments or sign-in.
- Mock-up thumbnails for ideas that have not been made. See "Pictures".

## Anti-goals (it has failed if any of these is true, even if it works)

- A number on a tile differs from the number the main site's card leads with.
- A warning the main site gives ("the game is past its peak") is cut to make a tile shorter.
- The page gives a false sense of certainty: a bare figure with nothing saying what it measures.
- Tiles are put in an order the shown number does not explain.
- The pictures are small, cropped into unreadable strips, or load slowly enough to see.
- It turns into a second thing to maintain every week.
- It shows anything the main site keeps private, or anything the project's rules forbid: a note on
  who can open the site, the boss's notes, a countdown outside its own tab.

## Constraints (all from the existing project)

- Plain Node 24, ES modules, one dependency (`marked`), `node --test`. No framework, no bundler.
  The folder is not a git repository.
- No network and no AI calls in the build.
- Numbers are computed by the main pipeline and never typed. This site only selects and shortens.
- Every figure links to where it was read. Here that is kept by linking each idea to its full card,
  where every figure has its source. A tile does not repeat the sources.
- The same privacy gate as the main build, on every file written.
- `npm run deploy` publishes `dist/` and nothing else. This site must not ride along by accident.
- A dated event's countdown is shown on its own tab only.
- Other creators' thumbnails are shown as they are, named, and linked to their videos.
- Read-only towards the sets and every data folder.

## What the research said (short)

The full report is `reports/Picture led idea site design.md`. The points that shaped the design:

- **Creator teams decide on packaging.** An idea is judged as a thumbnail and a title before
  anything else, pitches are one page, and the proof is a comparable video measured against its own
  channel's normal. A sitting covers a handful of ideas, not sixty.
- **The outlier card is a settled form** across ViewStats, 1of10 and vidIQ: a 16:9 thumbnail taking
  about 70% of the card, one multiple in a coloured pill, 12 to 20 words before a click, two or
  three columns on a desktop.
- **Digests lead with a hero and a short list**, and mark what changed with a "new" pill. One
  lesson from ranked lists: the number shown has to match the order, or the list looks wrong.
  Critics of summaries: a figure with no line of interpretation gives false certainty.
- **Pictures are looked at before labels.** A wrapped grid under headings works better than
  carousels for 20 to 40 items. Two levels of detail is the limit. A step-through view is a good
  extra, not the default. One number with a short label, in the same place on every tile.
- **Thumbnails from YouTube:** the 320, 640 and 1,280-wide files exist for nearly every current
  video. A missing size comes back as a 120-wide grey placeholder with no error. Loading them from
  YouTube keeps them current, costs nothing to host and is the gentler reading of the terms;
  copying them is worse on all three. The recipe for speed is fixed dimensions, the right size per
  slot, lazy loading below the first row and an early connection to the picture host.
- **An idea that has not been made has no picture.** Tools show it as a title with its signal, as
  the real winning video beside the formula, or as a generated illustration. The second is the one
  this project's rules allow without new work.

## Approaches

Three ways of building it were considered.

**A. A second site built from the same weekly set (picked).** A new build step reads the
published set and writes its own folder with its own pages, stylesheet and script. Free to be
designed for pictures from the first pixel. Costs: a second stylesheet to keep in step with the
main site's look, and a second folder that is not published until someone decides where.

**B. A "compact" switch on the existing pages.** The same pages, with a control that hides the
long parts. Cheapest, one address, nothing new to publish. But the main site's cards are built
text-first, with the picture as a small part of a long card, so hiding text gives short text cards
and not a picture page. It also puts new behaviour into pages that the weekly run publishes by
itself, which is the wrong place to experiment.

**C. A slideshow only.** One idea per screen, arrow keys, made for a meeting. The strongest way to
show one idea, and the weakest way to see a week: there is no overview, and the research found
step-through views work as an extra.

**Why A:** it is the only one that is picture-led rather than text-trimmed, it cannot break the
live site, and it takes the best of C as its second level. B stays possible later as a link
between the two.

## The design

### Structure

One page per week, the newest at the front (`/`), every week at `/week/<monday>/`.

```
[IdeaLab · at a glance]  All Out games 13 · SSundee 11 · SSundee Plus 6 · ...   Week of 30 Nov · [One at a time] [Dark] · The full site

Start here  this week's first picks
+----------------------------------------------+  +-----------+ +-----------+
|  [ large picture ][ small ]                  |  | [picture] | | [picture] |
|  [               ][ small ]   BUILD FIRST    |  | SSUNDEE . | | PLUS .    |
|  IN THIS WORLD                               |  | title     | | title     |
|  In This World, Every Round Has ONE ...      |  | 1.19x ... | | 721K ...  |
|  1.42x a video on it, against its channel's  |  +-----------+ +-----------+
|        normal · 34M views in 30 days         |  +-----------+ +-----------+
|  Every two-minute round drops everyone ...   |  | ...       | | ...       |
+----------------------------------------------+  +-----------+ +-----------+

ALL OUT GAMES 13
Build it on All Out, then play it                                  The full section
[ mosaic tile ] [ mosaic tile ]        two across, three pictures each
...
SSUNDEE 11      For the main channel
[ tile ] [ tile ] [ tile ]             three across, one picture each
...
MONSTER THUMBNAILS 29
[19 of 29 The mouth is the picture] [17 of 29 ...]      the lessons, as counts
[ pick ] [ pick ] [ pick ] [ pick ] [ pick ]            five across
```

- **Start here** holds every idea the set marks as a first pick, the All Out one largest. It
  repeats tiles that also sit in their groups; that is deliberate, it is the summary of the summary.
  **My call:** no cap. The large tile and four others fill one desktop screen, which is this week's
  five. The weekly rules allow two or three first picks a section, so a heavier week runs on to a
  second row of five, and on a phone the block is always a scroll. "One look" is a desktop promise.
- **Groups** follow the main site: All Out first, then the set's own order. Inside a group, first
  picks lead and the set's order is kept.
- **Left out** lists (dropped, already on All Out, already posted) are one muted line of names per
  list with a link to the reasons. At most five names, then "and N more".

### A tile

| Part | Lane idea (SSundee, Plus, spotlight) | All Out topic idea | Thumbnail reference |
|---|---|---|---|
| Pictures | the lead video's thumbnail, 16:9 | the three thumbnails winning on the topic: one large, two small | the video's thumbnail |
| Corner mark | "Do first" on a first pick | "Build first" on a first pick | none |
| Kicker | the game | the viral thing, without its bracket | the pick's group |
| Title | the video title | the video title (the game's name is on the sheet) | the video's title |
| Number | the set's lead number and a shortened label | the lift against the channel's normal, plus the wave's 30-day views | the multiple of its channel's normal, else views |
| Warning | the first thing the set marks as pointing down, if any | the same | none |
| One line | the contest | the opening of the pitch | none |

- The three-picture layout is one 16:9 picture beside two stacked 16:9 pictures, which is exactly
  8:3: nothing is cropped.
- The label drops the bracketed range and the "posted N days ago" tail. Both are on the sheet.
- All Out tiles keep the set's order: build-first picks, then topics whose videos run above their
  channels' normal, then the ones about normal, the bigger wave first in each. The tile shows both
  figures (the lift and the wave's 30-day views) and the group's line says the order in those words.
- The other groups keep the set's order, which is first picks, then the strength of the backing,
  then the chance of beating his normal. Neither of the last two is the number on the tile, so each
  group's line says so: "First picks lead, then the ideas with the strongest backing." **My call:**
  say the order in one line and keep the set's order, not re-sort by a number that mixes multiples
  with view counts.
- **A warning is on the tile, not only behind the click.** When the set marks anything about an
  idea as pointing down (players falling, other channels under their normal, a chance below even,
  the numbers leaning against), the first such line is printed in amber under the number, without
  its bracketed count, and never clipped: a long one wraps to as many lines as it needs. This week
  12 of the 66 tiles carry one. **My call:** "a warning" means what
  the set itself marks as pointing down. A line the set marks as neutral ("cooling") is not
  promoted to a warning here; it stays on the sheet when there is room and always on the full card.
- An idea added after Monday (the Thursday update) carries a "New Thursday" mark in the picture's
  corner.
- The number is coloured only when the set gives it a tone (clearly up, leaning up, or a warning).
- An idea with no video on its topic yet gets a dashed box with the thumbnail brief in words.
- Whose video a picture is appears on the picture when pointed at, and always on a touch screen
  (the small reference tiles included, in smaller type) and on the lead tile. The corner marks
  (first pick, new this week) and that caption are the only things laid over a picture.

Measured on this week's set: 66 tiles, about 43 words a tile on average, 99 pictures and about 3,600
words on the page. The main site's five pages for the same week are about 61,000 words.

### A sheet (one idea a screen)

Opened by clicking a tile, or "One at a time" in the bar. Always dark, like a lightbox.

- Left: the pictures large, each opening its video, each captioned with channel, views and age.
- Right: the viral thing or game, the title, the alternate titles, the number with its full label,
  up to four chips, the game in one paragraph (All Out) or the contest, **our thumbnail** as its
  one-sentence brief in a dashed box, when to record if it is not today, the one thing to check
  first, and a button to the full card.
- Top: previous, next, "4 of 66 · All Out games", close.
- Chips come from the set in a fixed order. The cut to four takes the chips that point down first,
  so it can never remove a warning. Which way a chip points is decided by the main site's own rules
  (`reachFact` and `viralChips` in `lib/render.mjs`, shared, not copied), so a chip can never be
  green here and amber on the full card.
- "Check first" is the first sentence of the set's caution, without asides that point at parts of
  the full card ("the backing below").
- Stepping goes round at both ends and does not add to the browser's history, so Back leaves the
  sheets in one step.
- Closing on the idea you opened returns the page to the exact spot. Closing after stepping to
  another idea takes the page to that idea's tile. The browser's Back after stepping leaves the
  sheets and returns to the spot and the tile the reader started from.
- The close link, Escape, and a click on the dark area around the sheet all close it. Pictures,
  links and text inside the sheet take their own clicks.

### How it is built

```
sets/<monday>.json ──> lib/glance.mjs ──> lib/glance-render.mjs ──> dist-glance/
   (published set)      glanceModel()        glancePage()            index.html
                        picks and shortens    prints, nothing else   week/<monday>/index.html
                                                                     style.css, app.js (from glance/)
```

- `lib/glance.mjs`: `glanceModel(set, { main })` returns plain data (groups, tiles, first picks,
  order). `mainLinks(model)` lists every link into the main site; `pageIds(model)` lists every id
  the page will print and `repeatedIds(model)` the ones printed twice. Pure, no files, no clock.
- `lib/glance-render.mjs`: `tile`, `sheet`, `glancePage`. Strings only. Imports `esc` and `md`
  from the main site's renderer and its wording tables (`LEVEL`, `BUILD`), so the words match.
- `lib/private.mjs`: the main build's privacy gate moved into a shared file, used by both builds.
  The main build's output was compared before and after the move: byte-identical.
- `tools/build-glance.mjs`: reads every published set, writes the pages, refuses to finish if any
  page names something private or any id would be printed twice (two ideas sharing one, or an
  idea named like another's tile, such as `rex` beside `t-rex`), and checks every "Full card" link
  against the main build in `dist/` when it is there.
- `glance/style.css`, `glance/app.js`: the look and the extras.
- Commands: `npm run glance`, and `npm run glance:dev` (builds against the local main site and
  serves on port 5196). Preview entry `idea-lab-glance` in the workspace's launch file.

**It works without its script.** A tile is a link to `#<idea id>`. The sheet is hidden until it
is the address's target. Close, previous and next are links. The script adds: arrow keys, Escape, a
sideways swipe, the return to the same spot, keeping the keyboard inside an open sheet and handing
it back to the tile on close, the light and dark switch, and the fallback for a missing large
picture.

### Pictures

- Loaded from YouTube's thumbnail host, never copied. Each picture names its channel and, on the
  sheet, links to its video.
- Three sizes are offered (320, 640, 1,280 wide) with the slot's width, so a small tile never
  downloads a large file. The first three pictures on the page load at once; the rest load as they
  come near the screen. Pictures inside closed sheets are not loaded until the sheet opens.
- 114 of this week's 116 pictured videos have the 1,280 file. For the other two the script notices
  the grey placeholder and drops to 640 (and from 640 to 320 the same way, should that file be
  missing too). The browser logs one "not found" line for each; a build
  with no network cannot know in advance. **My call:** keep the build offline and accept the line.
- The 640 file is 4:3 with black bars; the 16:9 frame trims exactly the bars and nothing else.
- **Our thumbnail does not exist until the video is made.** The site shows the winning thumbnails
  the idea comes from, and prints our own as its brief. **My call:** no generated or hand-made
  mock-ups in the draft. If the owner wants them, a tile can take a file from a folder per idea
  with no change to the rest (see open choices).

### Look

- The main site's palette and type (Inter, Space Grotesk, the same group colours), so the two read
  as one product. Light by default, as the owner approved for the main site on 2 December. A switch
  in the bar turns the page dark and is remembered on that device. **My call:** light default.
- Breakpoints: three columns to two at 1,000 px, one at 560 px; the three-picture tiles go one
  across at 760 px; the sheet stacks at 900 px. On a phone the bar scrolls away with the page.
- Motion is a small lift on hover, off for anyone who asks their device for less motion.

### Accessibility

- A tile's picture has empty alt text because the title is in the same link. A sheet's pictures
  carry the video's title.
- Text over a picture always sits on a solid or near-solid chip.
- An open sheet is announced as a dialog, takes the keyboard, keeps the page behind it out of
  reach, closes on Escape and returns the keyboard to the tile that opened it.
- **My call:** the sheet is a link target, not the browser's own dialog element, so that it works
  with the script off and every idea has an address that can be pasted to someone.

### Kept from the project's rules

- The spotlight's event is named in words ("Sat 5 Dec, 2:00 PM ET") on its own group. No running
  clock and no machine time anywhere on this site.
- No line about who can open the site.
- The pages carry `noindex` and send no referrer.
- Private names and paths fail the build, as on the main site.

## Checks

- `node --test`: 157 tests since the navigation was rebuilt (37 for this site; the ones about the
  pages now cover the tabs, a section's page, an idea's page, that every link inside the site lands
  on a page that exists, and that the links printed into the main site are the ones the build
  checks). Before that: 153 tests, 33 of them new. They cover what a tile and a sheet take from a set
  (each kind of idea), the order, the warnings that must survive the cut wherever they sit, the
  links into the main site, the page's structure, escaping in every field a set can fill, an empty
  week, that the id gate sees exactly the ids the page prints, and the script's three pure helpers.
- Two independent reads, both before hand-over: a builder's read of this document (it found that
  warnings were missing from tiles) and a code review of the finished draft (fifteen findings, none
  serious, all acted on: the list is in the plan).
- The build's own gates: privacy, one id per idea, every full-card link lands on a card.
- By eye in the browser at 1,440 px and at phone width, light and dark: the page, a sheet,
  stepping with the keys, closing back to the same spot, the fallback picture, keyboard focus.

## Left to the builder

- Wording of small labels, exact sizes and spacing.
- Whether to probe picture sizes at build time if the build is ever allowed a network read.
- Moving the corner mark and caption off the picture if a stricter reading of "thumbnails shown
  unaltered" is wanted: both are separate elements laid over the corner, one CSS change moves them
  under the picture.

## Open choices for the owner

1. **Where it lives.** Decided by the owner on 2 Dec 2026: it is its own site, independent of the
   main one and built off the main site's published sets. It is not a folder of the main site, the
   main site's header does not link to it, and the main site's build and deploy do not touch it.
   (A folder at `/glance/` was built for an hour that evening and taken out again on the owner's
   word; the main build was checked byte-identical afterwards.) Online since 2 Dec 2026 at its own
   address, https://idealab-summarized.netlify.app, on the owner's word ("Yes, put it online"),
   as its own Netlify site beside the main one. Published only by `npm run glance:deploy -- --prod`.
2. **The weekly run.** Whether Monday's and Thursday's run should build it and publish it with the
   main site, or whether it stays a thing built by hand. The owner's answer on 2 Dec 2026: "Not
   now". It stays published by hand (`npm run glance:deploy -- --prod`), and the weekly procedure
   is not changed for it.
3. **The name.** The address is `idealab-summarized` (the owner asked for "something like
   idealabssummarized"; one command renames it). The page's own header still reads "Idea Lab at a
   glance"; whether it should read "Summarized" to match is open.
4. **Light or dark** as the default.
5. **Mock-up thumbnails** for ideas that have not been made, and who makes them.
6. **How much of the week it carries.** The draft has all five sections. The thumbnail study could
   be left to the main site, or the page cut to first picks plus All Out.
