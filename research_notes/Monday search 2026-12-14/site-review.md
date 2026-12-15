# Site review: week of 14 Dec 2026 (20 ideas a section)

Read from the built files in `dist/` (built 14 Dec 12:59, after `sets/2026-12-14.json` at 12:58), with
`lib/backed.mjs`, `lib/shelves.mjs`, `lib/glance.mjs` and `lib/glance-render.mjs` run against the
compiled set to check the counts. No server, no browser, nothing edited apart from this file.

## What a reader sees

| Tab (version) | Shown | In "Not backed yet" | Shelves |
|---|---|---|---|
| SSundee, summary: All Out games part | 7 (2 Build first) | 13 | none |
| SSundee, summary: videos part | 7 (2 Do first) | 13 | none |
| SSundee Plus, summary | **1** | **19** | none |
| SSundee, in-depth | 7 games + 7 videos | 13 videos (`#not-backed`) | none |
| SSundee Plus, in-depth | 1 | 19 | none |
| All Out games, in-depth | 7 | 13 | n/a (games) |
| Top picks (summary) | 4: Derby Day, Wall Walkers, Trapped Tomb, Strongest Sword | none | n/a |

What passed: there are no broken internal links or `#` anchors in the 24 pages checked (front page,
summary week, both tabs, 15 idea pages, the 3 in-depth tabs, Past weeks). No image is empty and every
picture is a YouTube thumbnail. No page has a leftover `undefined`, `NaN`, `null`, `{v:`/`{m:`/`{f:`
or a lone `?`. The Top picks page follows its rules: the games' first picks come first, then
SSundee's, and SSundee Plus has none.

## Issues, most important first

### 1. SSundee Plus shows 1 idea out of 20, and 18 of the folded ones have the same 57% reason
- **Where:** `/summary/week/2026-12-14/ssundee-plus/` and `/week/2026-12-14/ssundee-plus/`. The tab is
  one card followed by a fold of 19. Each of 18 lines reads "No clear read yet: a 57% chance it beats
  his normal". GTA 6 is the 19th at 7%.
- **Why:** `plusEstimate` (`lib/score.mjs`) puts every new-game Plus idea in the same group of the
  channel's videos (7 videos at 1.02x). The market read is not counted (`market_used: false`), so
  every new game ends up on the same 57%. Under this model, no Plus idea on a new game can reach the
  bar.
- **Smallest fix:** the owner's bar stays as it is.
  - Draft: replace held Plus ideas with ones that have a read on this channel (its series and the
    kinds it has already posted), as `feedback_idea_lab_clear_reads` says ("research to replace").
  - Code, so the fold reads honestly: in `heldWhy` (`lib/backed.mjs`), when an idea's estimate is
    only the channel-wide group with no market (`!estimate.market_used` and
    `estimate.his.videos` is the group size), print "No read on this channel yet: SSundee Plus's
    videos like it run 1.02x (7 videos)" in place of the same "57%" 18 times.
  - Whether the market read should count for Plus is a question for the owner.
- **Related:** the one Plus card shown (Sky Factory 7) has the warning "Falling: views on new videos
  down 90% on the month before" on its tile. `feedback_faded_games_dropped` says faded games are
  dropped, not kept with a caution. The owner decides. If it is dropped, the tab is left with only
  its "nothing backed" line and the fold.

### 2. Shelves never appear at this volume, and Plus has none to fall back on
- **Where:** all tabs. `shelvesOf` runs after `withBar`, so it sees 7, 1 and 7 ideas, all at or under
  `SHELF_MIN` (12). The folds are flat grids of picture cards: 13 on each SSundee part and 19 on Plus,
  about 7 rows on a desktop.
- **Plus:** the draft has no `shelves`. If 13 or more Plus ideas ever clear the bar, the fallback
  shelves (first tag) would be "Minecraft" with 2 ideas and "Other games" with 17, which is no
  grouping at all.
- **Smallest fix:**
  - Draft: add `shelves` to `ssundee-plus` and a `shelf` to each idea, for example "Racing and
    driving" (Dirt Town, Assetto Corsa EVO, Quickdrive, BeamNG, GTA 6), "Sports and party" (Rocket
    League, FC 27, just volleyball, Put Out The Sun, Towers of Babble), "Survival and building"
    (Sky Factory, Rust, ARK, Citystate, Minecraft Hardcore) and "Skill and shooters" (Geometry Dash,
    Silksong, Chess, Overwatch, Prop Hunt).
  - Optional code: shelve a fold of more than 12 the same way. The fold is the `held` block in
    `groupPage` (`lib/glance-render.mjs`) and `heldBlock` (`lib/render.mjs`).
- **Minor:** the SSundee draft lists "On All Out" and "Roblox: cars, planes and crashes" with no ideas
  on them. The build hides empty shelves, so this is harmless.

### 3. The "Not aligned with evidence from ViewStats" caution is on no card in either version
- **Where:**
  - Summary: only on the idea's own page, under "Check first". Neither the tab card nor the Top picks
    card shows it.
  - In-depth: at the foot of the closed "Why now, how it runs and what backs it" fold
    (`ideaCard`, `lib/render.mjs` line 337; `gameCard`, line 539).
  - `WEEKLY.md` and the three intros say these ideas "say so on the card".
- **Affected:** 10 ideas.
  - Shown: **mc-sword-forge (a Do first pick and a Top pick)**, ao-flop-fight, sf-first-nether.
  - Folded: fn-winterfest-cabin-loot, dandys-world-deepest-floor, rust-raid-race,
    volleyball-king-court, quickdrive-last-car, ao-junk-tower, ao-cable-clash.
- **Smallest fix (code):**
  - In `ideaTile` (`lib/glance.mjs`), add
    `viewstats: !String(idea.caution || '').startsWith(NOT_VIEWSTATS)`, importing it from
    `lib/set.mjs`.
  - In `tile()` (`lib/glance-render.mjs`), print a short muted tag next to the `warn` line, such as
    "Not from ViewStats".
  - Put the same tag in the visible head of `ideaCard`, `latchCard` and `gameCard` in
    `lib/render.mjs`.

### 4. On the summary, the real "Check first" is lost for those 10 ideas
- **Where:** idea pages, for example `/summary/week/2026-12-14/ssundee/mc-sword-forge/`.
  `checkFirst` keeps only the first sentence, which here is the ViewStats disclaimer. The real check
  is dropped: for the sword idea, "Set the duel rules before the start (armour or not, potions or
  not)". The same happens on ao-flop-fight and sf-first-nether.
- **Smallest fix (code):** in `checkFirst` (`lib/glance.mjs`), when the caution starts with
  `NOT_VIEWSTATS`, skip that sentence and return the next one. Do this together with fix 3, so the
  flag still appears.

### 5. "Check first. Make The Logo!" is cut at the game's own "!"
- **Where:** `/summary/week/2026-12-14/ssundee/logo-memory-bracket/`. The caution is "Make The Logo! is
  a small game, so the bet is...". `firstSentence` (`lib/glance.mjs`) ends a sentence at any `.`, `!`
  or `?` followed by a space.
- **Smallest fix:**
  - Code: end a sentence only before a capital, quote, digit or the end of the text, for example
    `/^(.*?[.!?])(?=\s+["'(A-Z0-9]|\s*$)/s`.
  - Or draft: reword the caution so it does not open on the game's name.

### 6. Topic numbers are mislabelled when the topic is not read yet
- **Where:** SSundee summary tab, in the games fold:
  - ao-ban-hammer shows "**61.4M** a video on it, against its channel's normal" and then "61.4M views
    in 30 days".
  - ao-cable-clash shows "**84K** a video on it, against its channel's normal".
  - The value is the 30-day views (`latch_big` from `lib/compile.mjs`, made when `virality.level` is
    `unread`), but `numberOf` (`lib/glance.mjs`) always uses the "x its channel's normal" label for
    `latch_big`.
- **Smallest fix (code):** in `numberOf`, set `latch = isTopic && b === idea.latch_big &&
  idea.virality?.lift?.lift != null`, so an unread topic keeps its own label. Also skip `also` when
  the number is already the 30-day views.

### 7. Two folds on the SSundee summary tab have the same label
- **Where:** `/summary/week/2026-12-14/ssundee/`. "Not backed yet · 13 ideas" appears twice. The first
  sits between the games and "Videos on other people's games", so it reads as if it belongs to the
  videos.
- **Smallest fix (code):** in `groupPage` (`lib/glance-render.mjs`), when the tab has more than one
  part (`split`), name the fold after the part: "Games not backed yet" and "Videos not backed yet".

### 8. The same idea shown twice, and near-repeats on one page
- **ao-trap-party and ao-flop-fight are both shown.** The trap-party caution itself says "make one of
  the two" (same ragdoll wave, shared video). Draft: move ao-flop-fight to `dropped`, or give it a
  shelf in the fold. It is also the weaker of the two: it is not from ViewStats and has a 56% chance.
- **Near-identical titles on the SSundee page:** ao-derby-day "Whoever Catches The BIGGEST Fish
  Wins" and fischmas-big-catch "Whoever Catches The BIGGEST Fischmas Fish Wins" (the second is
  folded).
- **Same topic twice on the same page** (game card shown, video folded): DONT SLIP (Wall Walkers and
  dont-slip-count), The Hob (Lights Out and hob-last-hidden), Dirt Town (Dig Duel and
  dirt-town-jump).
- **Dirt Town three times in the week**, the third being dirt-town-track-off on Plus.
- **Smallest fix (draft):** retitle fischmas-big-catch. Otherwise these are acceptable while the
  video sits in the fold.

### 9. An idea the numbers lean against is still in the set
- **Where:** gta6-car-hunt-race, in the Plus fold: 0.84x expected, a 7% chance, "Numbers lean
  against". The owner's rule (7 Dec) is "There is no reason to add ideas you were against". The
  week's summary also says the GTA 6 waves came out.
- **Smallest fix (draft):** move it to the section's `dropped`.

### 10. Odd lead numbers on folded cards
- **quickdrive-last-car (Plus fold):** the lead video has **96 views**, so the card's big number
  reads "96 views on the lead video". Draft: change the `lead` or drop the idea.
- **ao-bumper-goal (SSundee fold):** the warning reads "728 views in 30 days, 1.53M the 30 before"
  (only 6 videos found in 30 days).
- **ao-troll-run:** "19K views in 30 days" (2 videos).
- These are thin topic searches. The cards are folded, so this is low, but the figures look broken to
  a reader.

### 11. Do first pick with no ViewStats outlier
- **Where:** mc-sword-forge, carried from 7 Dec. It is a "Do first" and the fourth Top pick, yet
  "ViewStats shows no outlier on this game". With the owner's "ViewStats first" (14 Dec), it is
  questionable as a first pick.
- **Smallest fix (draft):** `priority: "more"`, or keep it and let fix 3 show the flag.

### 12. The SSundee videos shown are 6 Minecraft and 1 Roblox
- **Where:** summary and in-depth SSundee. Every other Roblox, Fortnite and PC idea is in the fold
  (the 31 to 59% chances).
- `feedback_idea_lab_varied_fresh_ideas` asks for variety. This is a content point for the next
  research pass, not a rendering fault.

### 13. Text that runs long
- **Titles over 70 characters:**
  - Shown: cobblemon-eyes-starter (73).
  - Folded: acevo-sprint-series (76), rivals-gun-game (72), volleyball-king-court (71).
  - mc-trap-tomb-raid is exactly 70.
- **`contest` lines over 150 characters** (the only sentence on a closed card):
  - Shown: mc-chunk-makeover (162).
  - Folded: basement-key pitch opening (193), quickdrive-last-car (193), blox-gacha-brawl (180),
    fn-winterfest-cabin-loot (180), hob-last-hidden (174), ow-new-hero-ffa (173), ao-troll-run (167),
    acevo-sprint-series (167), dirt-town-track-off (164).
- **Smallest fix (draft):** trim the titles and contest lines.

### 14. Small wording mismatches
- **Plus subheading:** it reads "First picks lead, then the ideas with the strongest backing.", but
  the tab has no first pick and one idea. Fix in `glanceModel` (`lib/glance.mjs`): use `HEADING.lane`'s
  line only when the part has a first pick, else nothing.
- **Games order:** the in-depth games heading says "the most viral first: the big number is...",
  but the cards are ordered by the size of the 30-day wave within "trending" (1.23x, 1.97x, 1.24x,
  1.88x, 2.01x, 1.73x, 2.15x). Fix the sentence in `lib/render.mjs`: "the biggest wave first".
- **Idea page label:** an idea page says "7 of 7 · Other games", but the part's heading is "Videos on
  other people's games" (`OTHER.name` in `lib/glance.mjs`). Either word works; using one would be
  tidier.
- **Folded summary cards open the in-depth version.** This is on purpose (comment in `glanceModel`),
  but nothing on the card says the click switches version.

### 15. Content points noticed in passing (not rendering)
- **ao-derby-day (Build first):** its own card says "All Out: nearest is Fishermon, 77,438 plays a
  day". This is worth a look against the "not a game All Out already has" rule, even though the
  search by name ("Fisch") found nothing.
- **All Out games intro:** it names "Wall Walkers (DONT SLIP) and Derby Day" as the two to build
  first. The page shows Derby Day first. This is harmless.
