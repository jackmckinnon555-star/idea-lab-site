# Idea Lab at a glance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A second, picture-led site built from the same published weekly sets: one page per week of tiles (pictures, title, one number, one line), one screen per idea behind each tile, and a link from there to the idea's full card on the main site.

**Architecture:** A pure function turns a compiled set (`sets/<monday>.json`) into plain page data; a second prints that data as HTML strings; a build script writes the pages to `dist-glance/`. Nothing is computed, typed or fetched: the site only selects and shortens what the set already holds. The page works with its script off (a tile links to `#<idea id>`, the idea's sheet shows while it is the address's target).

**Tech Stack:** Node 24, ES modules, no framework, no bundler, no new dependency. `node --test`. Plain CSS. Thumbnails loaded from `i.ytimg.com`.

**Spec:** `docs/superpowers/specs/2026-12-02-idea-lab-at-a-glance-design.md`. Research: `reports/Picture led idea site design.md`.

**Status on 2 December 2026:** Tasks 1 to 6 are built (the draft) and ticked. Tasks 7 to 9 each wait on one of the owner's open choices in the spec and are not started.

**Since then (2 and 3 December 2026):** the site went live, its navigation was rebuilt as tabs that are pages, the All Out games were moved to lead the SSundee tab, and its pictures and caching were made lighter. The tasks below describe the first draft. What the site is now is in the note at the top of the spec and in the README's "At a glance" section.

**No git in this project:** where a task would say "commit", run `node --test` (no folder argument) and expect every test to pass.

## Global Constraints

- No network and no AI call in the build. No new dependency.
- No figure is worked out or typed in `lib/glance.mjs`, `lib/glance-render.mjs` or `glance/`. Every value printed is a field of the set, or a field passed through the main site's own formatters (`views`, `times` from `lib/compile.mjs`; `LEVEL`, `BUILD`, `reachFact`, `viralChips` from `lib/render.mjs`; `GRADE_NAME`, `STAYING_NAME` from `lib/topics.mjs`; `weekTitle` from `lib/set.mjs`).
- A warning in the set is never the thing cut to make a tile or sheet shorter.
- The build writes to `dist-glance/` only. `npm run deploy` and the weekly run are not changed by tasks 1 to 6.
- Nothing is put online without the owner's go-ahead. Never run a `netlify` command by hand.
- Read-only towards `sets/`, `data/`, `research/` and every source project.
- Every built text file passes `leaksIn` (`lib/private.mjs`). Pages carry `<meta name="robots" content="noindex, nofollow">` and `<meta name="referrer" content="no-referrer">`.
- No line anywhere about who can open the site. No running countdown and no machine-readable event time on this site: a dated event is words on its own group.
- Thumbnails are other creators' pictures: loaded from YouTube, not copied, not cropped beyond the black bars of the 640 file, each named and linked to its video.
- Sizes: `MAX_FACTS = 4` chips on a sheet, `MAX_NAMES = 5` names on a "left out" line, a tile's one line is at most two sentences.
- Ports: the main site is 5195, this site is 5196.
- Text in plain words (the project's house style): no jargon, no em dashes.

## Review Focus

1. **A thinner or older set** (an idea with only an id and a title, no number, no pictures, no topic): the page must still print, with no "undefined", "null" or "NaN" on it. Test in Task 3.
2. **A video with no 1,280-wide thumbnail:** YouTube answers with a 120-wide grey picture and no error, so the reader would see a grey tile. The script must drop to the 640 file. Unit test of the list change in Task 4, and the browser check in Task 6 names the idea to open.
3. **One id printed twice** (the same idea listed in two sections, or an idea named `t-rex` beside one named `rex`, whose tile is `t-rex`): a sheet is opened by id, so the second could never be opened. The build must stop and name the id. Test in Task 2, gate in Task 5.
4. **The main site renames a card's anchor:** every "Full card" button would land at the top of a long page with no error. The build must list the lost links. Test in Task 2, check in Task 5.
5. **A private name or path inside a set's text:** the build must refuse to finish, as the main build does. Test in Task 1.

---

### Task 1: One privacy gate for both builds

**Files:**
- Create: `lib/private.mjs`
- Modify: `tools/build.mjs` (import the gate instead of defining it)
- Test: `test/glance-render.test.mjs`

**Interfaces:**
- Produces: `VAULT: RegExp`, `PRIVATE: RegExp`, `scrub(text: string): string`, `walk(dir: string): string[]`, `leaksIn(dir: string): string[]` (text files under `dir` that match `PRIVATE`; `[]` means it may go out).

- [x] **Step 1:** Record the main build's fingerprint: run `npm run build`, then hash every file in `dist/` in path order into one SHA-1.
- [x] **Step 2:** Move the regexes, `scrub` and `walk` out of `tools/build.mjs` into `lib/private.mjs` unchanged, add `leaksIn`, import them back.
- [x] **Step 3:** Run `npm run build` and hash again. Expected: the same fingerprint (it was `cf61903a…`, 81 files, both times).
- [x] **Step 4:** Write the test `the shared gate finds a built file that names something private, and passes a clean folder`: a temp folder with a clean page gives `[]`; add `week/index.html` holding a local user path and a `.png` holding the same text; expect exactly `['week/index.html']`.
- [x] **Step 5:** `node --test`. Expected: all pass.

### Task 2: The page as data

**Files:**
- Create: `lib/glance.mjs`
- Modify: `lib/render.mjs` (add `export` to the existing `LEVEL` and `BUILD` tables and to `viralChips`; lift the tone rule for the 30-day reach chip out of it into `export function reachFact(reach): { tone, text } | null`. The main build's output must not change: fingerprint `dist/` before and after)
- Test: `test/glance.test.mjs`, `test/glance-render.test.mjs`

**Interfaces:**
- Consumes: a compiled set. Sections have `id`, `kind` (`lane`, `spotlight`, `games`, `gallery`), `name`, `title`, and `ideas` or `picks`. The fields read from an idea are listed in the spec's tile table.
- Produces:
  - `glanceModel(set, { main = '' }): { week, title, main, groups: Group[], first: Tile[], order: string[] }`
  - `Group = { id, kind, name, title, line, event: { when, label, source } | null, lessons: { title, count, of }[], tiles: Tile[], notes: { label, names: string[], more: number }[], href }`
  - `Tile = { id, kind: 'idea' | 'pick', group, first: boolean, flag, fresh, kicker, topic, title, game, line, pitch, contest, number: { value, label, full, tone, also } | null, pictures: { id, url, title, caption, short, multiple }[], facts: { tone, text }[], warn, thumbnail, alt_titles: string[], when, caution, href, game_href }`
  - `mainLinks(model): { who, path, anchor }[]`, `pageIds(model): string[]` (every id the page prints: `start-h`, `s-<id>`, `g-<group>`, `gh-<group>`, and `<id>`, `t-<id>`, `h-<id>` per tile), `repeatedIds(model): string[]` (the ones in `pageIds` more than once)
  - `firstSentence(text)`, `opening(text, min = 60)`, `checkFirst(caution)`, `shortName(name)`, `MAX_FACTS`, `MAX_NAMES`

Rules the signatures do not settle:
- Group order: every `games` section first, then the rest in the set's order. A section with no tiles makes no group.
- Tile order inside a group: `priority === 'first'` ideas, then the rest, both in the set's order.
- Pictures: a topic idea (a `games` idea with `topic.grade`) uses `topic.reading.thumbs`; any other idea uses `lead` then `proof`; each video once.
- Number: a topic idea uses `latch_big`, else `video_big`, else `big`; any other idea uses `big`. `label` is `"a video on it, against its channel's normal"` for `latch_big`; otherwise `shortName` of the set's label (only a bracket that ends the label is dropped, so "Dodgeball! (UPD), the nearest game" keeps its name) with the `", posted …"` tail removed. `full` is the set's label untouched. `also` is `"<views30> views in 30 days"` for `latch_big` only.
- Facts: all chips in reading order (for a lane idea: the evidence level, then chips whose `tone` is `down`, then the rest), cut to `MAX_FACTS` by keeping the `down` ones first and then the others in order. For a topic idea the reach chip is `reachFact(idea.virality?.reach)` and the chance chip is shown only when the idea has `virality`, as on the main site's card; "Rising now" is left out when `viralChips` already says it.
- `warn`: the text of the first chip whose `tone` is `down`, before the cut, without its trailing bracket; `''` when there is none and for a pick. The evidence level `against` counts as one ("Numbers lean against").
- A lane's and a spotlight's group line opens with "First picks lead, then the ideas with the strongest backing.", because that is the set's order and the number on the tile does not show it.
- `fresh` is `"New <weekday>"` when `idea.added` is after the set's Monday.
- `when` is blank for "Play today".
- `href`: a topic idea links to `/week/<week>/ssundee/#latch-<id>` when the set has an `ssundee` section, and its `game_href` to `/week/<week>/<section>/#<id>`; any other idea to `/week/<week>/<section>/#<id>`; a pick to `/week/<week>/<section>/#v-<video id>`. All prefixed with `main`.
- A spotlight's `overview.countdown` becomes `event` with `when`, `label`, `source` only. The `to` moment is not carried.

- [x] **Step 1:** Write `test/glance.test.mjs` with a fixture set of one section of each kind. Tests, by name: group order and first picks; a topic tile's fields (number `{ value: '1.42x', label: "a video on it, against its channel's normal", tone: 'up', also: '34M views in 30 days' }`, three pictures, both links); a lane tile; `a warning is never the chip that gets cut`; `what the set marks as pointing down is said on the tile itself, not only behind the click` (a falling-players chip, `against`, a chance marked down on an All Out idea, the bracket dropped, `''` when there is none); the check-first line loses its "above/below/see" aside; `New Thursday`; the event carries words and no moment; a pick tile and the lessons; the "left out" notes cut to five with `more`; an idea with no videos; order and unique ids; the four text helpers; `the cut to four keeps a chip that points down wherever it sits, and a bracket inside a label is left alone` (a games idea with no topic whose fifth chip is the `down` one: facts `['A', 'B', 'C', 'E: stayed small']`, `warn` set; a lane label ending in a range loses only the range).
- [x] **Step 2:** Run it. Expected: fails, `lib/glance.mjs` does not exist.
- [x] **Step 3:** Write `lib/glance.mjs` to the interfaces and rules above.
- [x] **Step 4:** Add to `test/glance-render.test.mjs`: `every link into the main site is listed as a page and an anchor on it` and `an id used by two ideas is caught before a page is written` (two lanes each holding an idea `same` gives `['same', 't-same', 'h-same']`; ideas `rex` and `t-rex` give `['t-rex']`; and the ids found in the rendered page equal `pageIds(model)`, so a new kind of id cannot slip past the gate).
- [x] **Step 5:** `node --test`. Expected: all pass.

### Task 3: The page as HTML

**Files:**
- Create: `lib/glance-render.mjs`
- Test: `test/glance-render.test.mjs`

**Interfaces:**
- Consumes: `glanceModel`'s result; `esc`, `md` from `lib/render.mjs`.
- Produces:
  - `tile(t, { at = 't', mosaic = false, hero = false, eager = false }): string`, an `<a class="tile" href="#<id>" id="<at>-<id>">`
  - `sheet(t, { prev, next, at, of, group }): string`, an `<article class="sheet <g>" id="<id>" role="dialog">` whose shade and close link go to `#t-<id>`
  - `glancePage(model, { weeks = [], home = './' }): string`, the whole document; `home` prefixes `style.css`, `app.js` and week links so the same page works at `/` and at `/week/<monday>/`

Markup the tests pin:
- Every `<img>` has `src` = the 320 file, `srcset` = `mqdefault.jpg 320w, sddefault.jpg 640w, maxresdefault.jpg 1280w`, a `sizes` for its slot, `width="1280" height="720"`, and `loading="lazy"` unless `eager`, which gives `fetchpriority="high"`. Tile pictures have empty `alt`; sheet pictures carry the video's title.
- Group class letters: `g` games, `l` lane or unknown kind, `p` the `ssundee-plus` section, `s` spotlight, `t` gallery.
- "Start here" lists `model.first` with `at: 's'`, the first as `hero` and as a mosaic when it has more than one picture; the first three are `eager`.
- Sheets are printed once each in `model.order`; previous and next go round at both ends.

- [x] **Step 1:** Write the tests: a tile is one link with one picture, the number, its warning between the number and the line when it has one, and the line; three pictures make a mosaic and none makes a brief; text from the set is escaped in tile and sheet (a title holding `<b>`, quotes and `&`); a sheet names its place, steps both ways and closes onto its tile; the page has one sheet per tile, first picks on top, All Out before the lanes, the right `home` prefix, `noindex`, earlier weeks, and no `undefined`, `NaN` or `[object Object]`; the event is one line of words with no moment and no "countdown"; every `<img src>` is a YouTube thumbnail; an empty week still makes a page; `markup typed into any field of the set reaches the page as text` (a tag, quotes and `&` in the lane name, title, left-out name, idea title, game, when, contest, thumbnail brief, alternate title, number, label, down chip, video title, channel, age, event, lesson, pick group and note: none reaches the page as markup; `caution` is markdown by design and is not part of it); `a lead tile with one picture asks for the lead tile's size, not a small tile's`.
- [x] **Step 2:** Run. Expected: fails, no `lib/glance-render.mjs`.
- [x] **Step 3:** Write `lib/glance-render.mjs`.
- [x] **Step 4 (Review Focus 1):** Add `a thin set from an older week, or a section kind this page has not met, still prints cleanly`: ideas holding only `id` and `title` in a lane and a games section, an unknown kind with one idea, a pick holding only a video id. Expect order `['old-game', 'bare', 'blip', 'v-kkkkkkkkkkk']`, `number === null`, and a page with none of `undefined`, `NaN`, `null`, `[object Object]`.
- [x] **Step 5:** `node --test`. Expected: all pass.

### Task 4: The look and the script

**Files:**
- Create: `glance/style.css`, `glance/app.js`
- Test: `test/glance-render.test.mjs`

**Interfaces:**
- Produces from `glance/app.js` (importable in Node, everything else runs only where `document` exists): `neighbour(ids: string[], id: string, step: number): string | null` (goes round at both ends; `null` for an unknown id or an empty list), `without(srcset: string, size: string): string` (the list without the entry for that file name, `maxresdefault` or `sddefault`), `idIn(hash: string): string` (the id in an address's `#…` part, decoded; a stray `%` gives the raw text back and never throws).

What the stylesheet must do (values from the spec):
- The main site's palette and type as custom properties; light at `:root`, dark for `:root[data-theme="dark"]` and always for `.sheet`.
- `.sheet { display: none; position: fixed; inset: 0 }`, `.sheet:target { display: block }`, `html:has(.sheet:target) { overflow: hidden }`, `html { scrollbar-gutter: stable }` so the page does not shift when a sheet opens. `.panel { pointer-events: none }` with `.panel > * { pointer-events: auto }`, so a click on the dark area beside the content reaches the shade link and closes the sheet.
- `.warn` is never clamped. On a touch screen (`hover: none`) every picture's caption is shown, the small reference tiles' in 10.5px.
- `.pic { aspect-ratio: 16 / 9 }`; `.pic.mosaic { aspect-ratio: 8 / 3 }` as a two-column (2fr 1fr), two-row grid with the first picture spanning both rows.
- Grids: `.wide` 2 columns, `.std` 3, `.picks` 5; `.podium` 10 columns with the hero spanning 6 by 2 rows.
- Breakpoints 1000, 900, 760, 560 px as in the spec; the bar is `position: static` at 760 and under.
- `prefers-reduced-motion` turns off the hover lift and smooth scrolling.

What the script adds (all optional to the page):
- Arrow keys, Page Up and Down, Escape and a sideways swipe on an open sheet. Stepping uses `location.replace`.
- On open: remember the scroll position and the tile, set `inert` on `.bar` and `main`, focus the sheet's `.panel`. On close: clear `inert`. If the reader stepped and then closed onto the last idea's tile (the address is `#t-<last>`), focus that tile and leave the scroll to the browser; otherwise (closing on the idea that was opened, or the browser's Back after stepping) focus the opener and restore the scroll position.
- The light and dark button: unhide it, name it for what it switches to ("Dark" or "Light", no pressed state), switch `data-theme` on `<html>`, keep the choice in `localStorage` under `glance-theme`. An inline script in `<head>` applies a saved choice before first paint.
- The picture fallback: for an image whose `currentSrc` is a `maxresdefault` or `sddefault` file, load it again off-screen and, if its `naturalWidth` is 120 or less, set `srcset` to `without(srcset, <that size>)`.

- [x] **Step 1 (Review Focus 2):** Write the test `stepping goes round at both ends, a missing picture size drops out of the list, and a stray % does not break the address` (`idIn('#a%20b') === 'a b'`, `idIn('#50%') === '50%'`).
- [x] **Step 2:** Run. Expected: fails, no `glance/app.js`.
- [x] **Step 3:** Write `glance/app.js` and `glance/style.css`.
- [x] **Step 4:** `node --test`. Expected: all pass.

### Task 5: The build and its gates

**Files:**
- Create: `tools/build-glance.mjs`
- Modify: `package.json` (scripts `glance`, `glance:dev`), `.gitignore` (`dist-glance/`), `D:\Claude\.claude\launch.json` (entry `idea-lab-glance`, port 5196, `tools/serve.mjs dist-glance 5196`)

**Interfaces:**
- Consumes: `glanceModel`, `mainLinks`, `repeatedIds`, `glancePage`, `leaksIn`; `ROOT`, `config` from `lib/ledger.mjs`.
- Produces: `node tools/build-glance.mjs [--main <address>]`. `--main` defaults to `https://<config.site.name>.netlify.app`; a trailing slash is dropped. Output: `dist-glance/index.html` (newest week, `home: './'`), `dist-glance/week/<monday>/index.html` for every published set (`home: '../../'`), `style.css`, `app.js`.

Order of work in the script, each failure printing one plain line and exiting 1:
1. No published set: stop.
2. Empty `dist-glance/`, copy the two files from `glance/`.
3. Build every model; **(Review Focus 3)** stop if `repeatedIds` is not empty, naming the ids.
4. Write the pages.
5. **(Review Focus 5)** `leaksIn('dist-glance')`: on any hit, list the files, delete the folder, stop.
6. **(Review Focus 4)** If `dist/` exists, read each page a `mainLinks` entry names and warn (do not stop) for every missing page or `id="<anchor>"`. Otherwise say nothing.
7. Print one line: pages, weeks, tiles, pictures, and where the full cards point.

- [x] **Step 1:** Write the script and the two npm scripts.
- [x] **Step 2:** Run `npm run build` then `npm run glance -- --main http://localhost:5195`. Expected: "Every link to a full card lands on one (checked against dist/)." and "Built 2 pages into dist-glance/ (1 week). Latest: week of 2026-11-30, 66 tiles, 117 pictures."
- [x] **Step 3:** `node --test`. Expected: 153 pass.

### Task 6: Look at it, and write it down

**Files:**
- Modify: `README.md` (commands, a section "At a glance", the folders table, the test count)

- [x] **Step 1:** Start the preview `idea-lab-glance` and open `http://localhost:5196` at 1440 by 900. Check: the bar is one row; "Start here" shows five first picks with the All Out one largest; All Out leads the groups; no horizontal scrollbar; the console has no error other than a "not found" for a missing 1,280 picture.
- [x] **Step 2:** Click a tile in the All Out group. Check: the page behind does not move (`scrollY` the same before and after); Right, Right, Left steps and the position reads "N of 66"; Escape on another idea lands on that idea's tile; Escape on the opening idea returns to the exact spot; the browser's history grew by two entries (open, close), not by one per step.
- [x] **Step 3 (Review Focus 2):** Open `http://localhost:5196/#ao-dino-town`. Check: the large picture is the 640 file (its `srcset` has two entries), not a grey box.
- [x] **Step 4:** Switch to dark and reload: the page stays dark. Clear `glance-theme` afterwards.
- [x] **Step 5:** At 375 by 812: one column, no sideways scroll (`document.documentElement.scrollWidth === innerWidth`), the bar scrolls away, a sheet stacks pictures over text and its controls stay at the top.
- [x] **Step 6:** Open and close a sheet from the keyboard. Check: focus is inside the sheet while open, `.bar` and `main` are `inert`, and focus returns to the tile that opened it.
- [x] **Step 7:** Write the README section. `node --test`.
- [x] **Step 8 (after the review):** Open a sheet and click the dark area beside its content. Check: `document.elementFromPoint` there is the `.shade` link, the sheet closes onto its tile, and a picture or the "Full card" button under the pointer still gets its own click.
- [x] **Step 9 (after the review):** Open a tile, step Right twice, press the browser's Back. Check: no sheet is open, focus is on the tile that was opened and `scrollY` is what it was. Then open, step twice, Escape. Check: focus is on the last idea's tile and that tile is on screen.
- [x] **Step 10 (after the review):** At 375 by 812 every `.warn` shows whole (`scrollHeight <= clientHeight`, 12 of them this week, the longest two lines), and each reference tile's caption is visible inside its tile.

## What the review of the finished draft changed

One fresh reviewer read the whole draft against the spec. Fifteen findings, none serious, all acted on:

1. A label was cut at its first bracket, so "Dodgeball! (UPD), the nearest game" lost its name. Now only a bracket that ends the label goes (`shortName`).
2. The id gate looked at idea ids only, so `rex` beside `t-rex` passed. Now `pageIds` lists every id the page prints.
3. A stray `%` in the address stopped the script. Now `idIn` falls back to the raw text.
4. The All Out group's line described an order the set does not use. Reworded to the set's order.
5. A long warning was clipped at two lines on a tile. Never clipped now.
6. The reference tiles' captions were hidden on phones, and the footer said every picture named its channel. Captions show on touch screens; the footer says what is true.
7. A lead tile with one picture asked for a small tile's picture size. Fixed.
8. The rules for which way a chip points were copied from the main site. Now shared (`reachFact`, `viralChips`), and the chance chip follows the card's rule.
9. The light and dark button claimed a pressed state it did not have. It is a plain button named for what it switches to.
10. A click on the dark area beside the content did nothing. It closes the sheet.
11. Back after stepping left the keyboard on a tile off screen. It returns to the opener and its spot.
12. to 15. Four tests proved less than their names said (the cut, escaping, the id gate, the fallback). Each now pins the case its name describes.

## What the owner's first look changed (2 Dec 2026): the navigation was rebuilt

The owner, on the live site: "Make this more clear to navigate you made it too confusing". Tasks 3 and 4 above describe the first version (one long page, a pop-up sheet per tile, jump links and "One at a time" in the bar). That is replaced; findings 2, 3, 10 and 11 above no longer apply because the things they fixed are gone. The design doc's note at its top says what was confusing and what it is now. What was done:

- [x] `lib/glance.mjs`: `weekPath`, `groupPath`, `ideaPath` (root-absolute addresses) and `unusableIds` (an id is a folder in an address: plain, and once a week). `mainLinks` no longer lists thumbnail references, which open their video. `pageIds` and `repeatedIds` removed.
- [x] `lib/glance-render.mjs`: `topPage`, `groupPage`, `ideaPage`, `glancePages` (returns `{ path, html }` for every page of a week). One shared frame: logo, tabs with `aria-current="page"`, the week. `sheet` and `glancePage` removed.
- [x] `glance/app.js`: only `without` is exported. The pop-up code (keyboard trap, swipe, return to the opener) is gone with the pop-up.
- [x] `glance/style.css`: the bar stays in view at every width; a `:target` card is outlined and stops clear of the bar.
- [x] `tools/build-glance.mjs`: writes each page to `<path>index.html` and the newest week's top picks again at `/`; stops on `unusableIds`.
- [x] `tools/deploy-glance.mjs`: the checks follow the new pages (tabs on the front page, every section's page answers, an idea's page has its way back and its full-card link, no built page links to this computer).
- [x] `test/glance-render.test.mjs` rewritten: 20 tests. `node --test`: 157 pass.
- [x] By eye and by measurement at 1,440 by 900 and 375 by 812, light and dark: front page 1.4 screens (was 11.3), 5 cards and 5 doors; Back lands on its card, outlined, below the bar; the arrow keys step; no sideways scroll on a phone; smallest tap target 44 px; no console errors.
- [x] Main site untouched: `dist/` fingerprint the same as before, 81 files. Published with `npm run glance:deploy -- --prod`; the live address passed its checks.
- [x] Then, on the owner's word ("SSundee is First, SSundee Plus is Second, and top picks are third"): `LEAD` and `model.lead` in `lib/glance.mjs` put those two sections first; the tabs put Top picks after them; `homePath(model)` is a week's first tab and the build writes the newest week's at `/`; earlier-week links and the publish checks follow it. `node --test`: 158 pass. Published and checked the same way.

---

## Later tasks, each waiting on one of the owner's choices

> **Choice 1 was made on 2 Dec 2026: this is its own site, independent of the main one, built off the main site's sets.** Task 7 below is therefore not to be done (it was started and taken out again the same evening; the main build is byte-identical to before, 81 files). If the owner wants it online, the path is Task 7-alt, and nothing in `tools/build.mjs`, `tools/deploy.mjs` or the main site's header changes for it.

### Task 7, NOT CHOSEN (choice 1, "a folder inside the main site's address"): serve it at `/glance/`

How the main site is built today: `tools/week.mjs publish` and Netlify (through `netlify.toml`) both run `tools/build.mjs`, and `tools/deploy.mjs` checks a short list of pages on the preview and on the live address. So the one place to add this is the end of `tools/build.mjs`: then the weekly run, a hand build and Netlify all make the same folder, and choice 2 (the weekly run) is answered by this task.

**Files:**
- Modify: `tools/build-glance.mjs` (add `--into <folder>`, default `dist-glance`; the folder is resolved inside `ROOT` and anything outside it is refused; an empty `--main ""` is allowed and is not replaced by the default), `tools/build.mjs` (last step, after its own leak gate: run `tools/build-glance.mjs --into dist/glance --main ""`, and fail the build if it fails), `tools/deploy.mjs` (add `/glance/` and `/glance/style.css` to the paths `openHolds` fetches, and to the locked check's list), `lib/render.mjs` (one link "At a glance" in the main site's header, to `/glance/`), `README.md`, `WEEKLY.md`
- Test: `test/glance-render.test.mjs`

**Interfaces:**
- Consumes: `glanceModel(set, { main: '' })`. With `main` empty every link into the main site is root-relative (`/week/<week>/<section>/#<id>`), which is what a folder of the same site needs. `home` stays relative, so no page changes.

- [ ] **Step 1:** Test `with no main address the links are root-relative`: `glanceModel(set(), {}).groups[0].tiles[0].href` starts with `/week/2026-11-30/`, and `glancePage` of that model contains `<a class="full" href="/">`.
- [ ] **Step 2:** Add `--into`. Run `npm run build`. Expected: the main build's line, then the glance build's two lines, and `dist/glance/index.html` exists. The link check runs against the `dist/` just built.
- [ ] **Step 3:** Add the header link and the two paths to the deploy checks. `node --test`. Then `npm run deploy` (a preview only). Expected: "Preview is up and passed its checks", and the preview's `/glance/` opens with pictures.
- [ ] **Step 4:** Stop. Publishing (`npm run deploy -- --prod`) is the owner's word.

### Task 7-alt (choice 1, "its own address"): DONE on 2 Dec 2026, in a different shape

The owner said "Yes, put it online" and asked for a name like idealabssummarized. Because the site is to be independent of the main one, `tools/deploy.mjs` was not given a `--site` switch as written below. What was built:

- `tools/deploy-glance.mjs` (`npm run glance:deploy`, `-- --prod` to publish): its own script. It runs the Netlify tool from `glance/` with `--site`, `--dir dist-glance` and `--no-build`, so the main site's build, settings and lock are never involved.
- `glance/.siteid`, `glance/.netlify/state.json`: the site's own link. `glance/netlify.toml` is empty on purpose, because the Netlify tool walks up to the nearest `netlify.toml` and would otherwise read the main site's.
- `tools/build-glance.mjs` writes `dist-glance/_headers` (do not list, no referrer), so the headers travel with the folder.
- Checks before anything is sent (the built front page shows this week, links to the live main site and not to this computer), on the preview and again on the live address (front page, `style.css`, `app.js`, the week's own address, the do-not-list header), and every full-card link against the live main site. A live address that fails is rolled back by itself.
- It refuses to publish while the main site is locked, because this site has no lock.
- Run: `--setup --name idealab-summarized` (same team as the main site), a preview, then `--prod`. Result: https://idealab-summarized.netlify.app, all 84 full-card links land on a card on the live main site, the live page is byte-identical to the local build, and the main site's build is byte-identical to before (81 files).

The steps as first written, kept for the record:

Creating a Netlify site is an account action: do not start without the owner's go-ahead in chat.

**Files:**
- Modify: `tools/deploy.mjs` (a `--site glance` switch: reads `.siteid-glance`, publishes `dist-glance`, checks `/`, `/style.css` and `/week/<newest>/`; with no switch nothing changes), `README.md` (the Netlify link trap applies to this second site too)

- [ ] **Step 1:** With the owner's go-ahead: `node tools/deploy.mjs --site glance --setup <team-slug> --name <the name they choose>`.
- [ ] **Step 2:** `npm run glance` (its links default to the live main site), then `node tools/deploy.mjs --site glance` for a preview. Expected: the preview passes its checks.
- [ ] **Step 3:** Stop. `--prod` is the owner's word.

### Task 8 (choice 2, only with its own address): build and publish it in the weekly run

**Files:**
- Modify: `tools/week.mjs` (after line 98, where `publish` runs `tools/build.mjs`, run `tools/build-glance.mjs`; a failure prints a warning and does not stop the main site's publish), `WEEKLY.md` (step 7 says both are rebuilt; step 9 adds `node tools/deploy.mjs --site glance --prod` after the main deploy; the Thursday update the same)

- [ ] **Step 1:** Make the change. Run `npm run week:publish` on the current draft. Expected: both builds report.
- [ ] **Step 2:** `node --test`.

### Small choices (3, 4 and 6): one edit each

- **The name:** the logo's `<em>` and the `<title>` in `glancePage`, and the README heading.
- **Dark by default:** swap the two blocks of custom properties at the top of `glance/style.css` and the button's first label in `glance/app.js`.
- **Fewer sections:** a `--only <section ids>` list on `tools/build-glance.mjs` that filters `set.sections` before `glanceModel`. A test: with `--only all-out-games,ssundee` the model has two groups and `first` holds only their ideas.

### Task 9 (choice 5): our own mock-up thumbnails

**Files:**
- Create: `assets/glance/<monday>/<idea id>.jpg` (made by whoever the owner names; 1280 by 720)
- Modify: `lib/glance.mjs` (`glanceModel(set, { main, own = [] })`, where `own` is the list of idea ids that have a file; a tile gains `own_picture: string | ''`), `lib/glance-render.mjs` (the mock-up leads the tile and the sheet, marked "Mock-up", with the winning thumbnails after it), `tools/build-glance.mjs` (list the folder, copy the files to `dist-glance/own/<monday>/`)
- Test: `test/glance.test.mjs`, `test/glance-render.test.mjs`

- [ ] **Step 1:** Tests: an id in `own` gives `own_picture: 'own/2026-11-30/<id>.jpg'` and the tile's first `<img>` is that file, marked "Mock-up"; an id not in `own` is unchanged; the "every picture is a YouTube thumbnail" test allows `own/` paths.
- [ ] **Step 2:** Implement, `node --test`, look at one in the browser.
