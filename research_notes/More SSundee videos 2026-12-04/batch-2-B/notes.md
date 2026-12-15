# More SSundee videos, 4 December 2026, batch 2, lane B: notes

Lane B is **formats from his own back catalogue, brought back**. `ideas.json` holds 6 ideas for the main channel, best first, all `"priority": "more"`. Two are solid on his record, four are thin and say so in their `caution`.

## What was read, and what was not

- **No YouTube read of any kind.** No `tools/screen.mjs`, no `tools/pull-*.mjs`, no yt-dlp, no fetch of youtube.com or ytimg. Every lead, proof video and token was already in the saved data (checked with a copy of `ledger-check.mjs`).
- Main source: `data/model/2026-12-04/catalog-residuals.json` (3,628 of his uploads, each against his normal at the time) and the labelled list of his last 247 uploads inside `data/model/2026-12-04/model.json` (`fit.videos`, which names the game behind each recent title). Outside read: `scan-residuals.json` (19,678 videos on other channels).
- Player counts, read once each on 4 December, paced, no 403 anywhere:
  - Steam's public store and player-count API: Perfect Heist 2 **35** playing, ROUNDS **754**, FPS Chess **361**, Who's Your Daddy?! **76**.
  - Roblox's public games API (one request): Jailbreak **6,238** playing, Prison Life **6,370**.
  - All Out figures come from the saved `data/pulls/2026-12-04/allout-games.json` only. `allout.game` was never fetched. No `/users/` address was called.
- Two other public reads, one request each, to settle whether Murder Run can be played today: Modrinth's search (nothing relevant) and GitHub's repository search, which found `PulseBeat02/MurderRun`, a Minecraft plugin last pushed on 4 December 2026. Its page was not opened.
- No browser tool. Nothing written under `sets/`, `data/`, `lib/`, `tools/`, `test/`, `research/` or `dist/`. Scratch files are in `C:\Users\you\AppData\Local\Temp\claude\s\478829339827\scratchpad\more-ideas-B\`.

## Method

1. List every upload of his that ran well above his normal at the time, by era, and group them into families by title pattern (about 150 patterns, `pats-1.json` to `pats-3.json` in the scratch folder).
2. For each family: how many ran above his normal, the median, when he last made one, and how the **last few** ran. A family whose recent entries fell under his normal is out or says so.
3. Say why the old ones did well, and strike what cannot be repeated: a dead game, a collab, a one-off event, a mod that would have to be written.
4. Keep it only if the game has players or an audience now, the video is a contest with a winner, and the format is not already in the week.
5. Before finishing, the figures in these notes and the claims in the ideas were read back against the catalogue (`verify-1.txt` to `verify-3.txt` in the scratch folder). That pass changed seven things in `ideas.json`: which Murder Run video was the first and which the best, two title patterns that were catching the wrong videos, and four sentences that claimed a little more than the record shows.

The honest summary of this lane: most of what beat his normal in the past sat on things that are gone (Among Us mods, Fortnite custom modes at Fortnite's peak, long modded-Minecraft series). What is left is short. Six ideas came out of it, not eight, and no filler was added to reach eight.

Dates: the catalogue has no upload date for his older videos, only their order. Years given for old videos are worked out from that order and are approximate.

## Dry check

`dry-check.mjs` (copied to the scratch folder, original untouched) compiles the draft plus these six in memory with the project's own `compileSet`, `checkSet` and `addressProblems`. Result on the final file: **0 problems** for the new ideas, 0 for the rest of the set, no shape check failed. The draft held 21 `ssundee` ideas when it ran.

The project's own reading (these figures are weighted toward his recent uploads, so they can differ from a plain median):

| Idea | Evidence | Expected | His record on the topic | Other channels on the topic |
|---|---|---|---|---|
| murder-run-back | good | 1.26x (0.89 to 1.78) | 1.41x on 36 | none on Murder Run; one-killer videos 0.94x on 47 videos, 33 channels |
| fps-chess-sudden | good | 1.19x (0.83 to 1.70) | 1.55x on 8 | none |
| mc-gun-ladder | some | 1.16x (0.81 to 1.65) | 1.15x on 23 | 0.97x on 25 videos, 18 channels |
| fishermon-bingo | some | 1.13x (0.68 to 1.90) | 2.01x on 5 | 0.99x on 69 videos, 35 channels |
| dads-vs-babies | open | 0.88x (0.57 to 1.36) | 1.89x on 3 | 1.29x on 18 videos, 8 channels |
| rounds-two-teams | open | 0.99x (0.59 to 1.67) | 1.25x on 9 | none |

## The 6 ideas

### 1. murder-run-back (solid on his record; one thing to test)
- **Why the old videos did well, and what carries over:** one killer against the rest on a small map, with a new themed map each time tied to whatever was big that month (Five Nights at Freddy's, the IT clown, SpongeBob, Fortnite). The themes and the audience of that time do not carry. What carries is the shape, and the fact that his present audience turned up for another format of that era in September.
- **Source videos:** `XAl2hxfKNTU` (the best, 2.37x at the time), `o7NlGCZw62k` (the first, 2.20x), `9RNbeyEEqMo` (2.13x), `zIHLpUnMqf8` (one of the last, 1.64x). The September precedent: `Mzf8Y7rc6xs` (5.04x) and `j0MF8hE1u7M` (2.28x).
- **His record in the family:** 36 Murder Run videos, **33 above his normal**, median 1.40x. The last was a Fortnite version about 2,150 uploads back; the last in Minecraft is about 2,270 back. The trend at the end was not down: the last dozen ran between 0.99x and 1.64x.
- **How much the September precedent is worth:** the card's "brought back" hook reads 2.3x on 11 titles, but that is the two lucky block videos, weighted because they are recent. The nine older titles with those words sit at about his normal. It is one test, passed strongly, and the `caution` says so.
- **Most likely to fail on:** the mode itself. The earlier notes dropped Murder Run because the map could not be confirmed. That doubt is now smaller, not gone: a public plugin of the same name exists and was updated today, but it was not tried and its page was not read. Its one-line description calls it a spin-off of Dead by Daylight, so it may not play like his original. Second risk: the title leans on a memory most of today's viewers do not have.
- **Overlap to know about:** batch 2-A has `beast-turns` (Flee the Facility, "take turns as the hunter"). It is the same kind of game. This idea first used the same turn-taking contest; it was changed to a points table so the two formats differ. If only one is wanted, this one has his record and that one has a live Roblox game.
- **The "8 Years" in the title** is worked out from upload order and the themes of his last ones (2018), not from a saved date. Check it against the real date before it is used.

### 2. fps-chess-sudden (solid on his record; no outside read)
- **Why the old videos did well, and what carries over:** chess where a capture is a fight is a one-line premise, and it was new when he first played it. The novelty is gone; what carries is that he went back three times this year and all three ran above his normal.
- **Source videos:** `6IGENILj6Dc` (FPS Chess, July, 1.63x), `hKsu5WG_x24` (the launch of Chess Shooter on All Out, September, 1.56x), `8s_lp9xxADE` (piece abilities, in a different chess game, May, 1.58x), `jg_hQyNoHIA` (ability tournament, 2.09x), `1lcd5VeB_78` (3.18x) and `JGe7fInlJaM` (2.75x) from the first run.
- **His record in the family:** 8 chess titles with guns, boxing or abilities, 6 above his normal. The two under it were both FPS chess rebuilt inside Minecraft (0.79x, 0.86x). Outside the family: a chess mod in Among Us ran at 3.07x (an Among Us video) and a video with custom pieces and no fights ran at 0.82x.
- **Two things that weaken the read:** September's video was the launch of the game, so part of its pull was the launch. And the three this year were three different games, so it is the premise that held, not one game.
- **Most likely to fail on:** being a second chess idea beside `chess-partners`. Take one. This is the better-backed of the two, since `chess-partners` is plain pieces. Also: no other channel in the saved data posts FPS chess, and Chess Shooter is small (763 plays in the last day by the saved All Out data).
- **Game choice:** written for Chess Shooter, his own All Out game. The same rule works in FPS Chess on Steam (free, 361 playing). To switch: `game` "FPS Chess", `attrs.platform` "Other game", add `"players": { "steam": 2021910 }`, drop the `{ao:...}` sentence.

### 3. mc-gun-ladder (thin: one video with the mod)
- **Why the source did well, and what carries over:** September's "everything is a gun" video ran at 1.77x on an absurd premise, with a mod he already has. The premise is used once; a second video needs a new reason to click, and the ladder (every kill gives you a worse gun) is that reason.
- **Source videos:** `EkeNjAq89r8` (1.77x). Backing: `nstCUTOL2bU` (1.58x), `AMKUEEJ7XwQ` (1.32x). The ladder rule: `AO2ZRNoWwuw` (4.30x), `bgMCTYwoWjg` (3.18x), `2ZPNHsIi_d0` (3.88x), all Fortnite, about 2018. Outside: `L08ty_UG1Xo` (7.3M views, about 0.7x of that channel's normal, and the idea says it is under).
- **His record in the family:** guns in Minecraft, 23 titles, 13 above his normal, median 1.13x; of the 7 in his last 500 uploads, 5 ran above. Gun-game titles: 15, median 0.94x, none in his last 1,650 uploads. After the first four, 8 of 11 ran at or under his normal, so the ladder is not a draw by itself.
- **Most likely to fail on:** being a second helping. His second lucky block video ran at less than half the first.

### 4. fishermon-bingo (thin on what carries; strong on record)
- **Why the old videos did well, and what carries over:** each Fishermon video was sold on one new monster or zone from a game update ("I Caught a MOSASAURUS"). A new monster needs his developers, so it is struck. What carries is a busy game of his own (55,278 plays in the last day, 25.8M in all, by the saved All Out data) and an audience that has come back for it three times this year.
- **Source videos:** `cdwBqVUEsKc` (March, 1.54x), `TtY4eAarW-o` (June, 1.58x), `aR5LzJgLaXw` (August, 1.97x). The labelled list confirms all three are Fishermon. Bingo: `NDASM62hRxg` (Fortnite, 1.80x).
- **His record in the family:** 5 sea-monster catch titles, all above his normal. The `own` pattern counts two from 2025 with the same kind of title (`_-9KUAtpvPE` at 3.07x, `6Dl6pgyIrXk` at 2.75x); the saved data does not say which game those two are, so they are counted but not cited in the text. His plain fishing titles are a different story: 28, only 4 above his normal.
- **Most likely to fail on:** having no new creature. Also the nearest thing in this batch to a repeat: it sits beside `snipe-animals` (collection race) and the bingo race on the Fortnite tab. A plain "biggest catch wins" derby was dropped for that reason and the bingo card is what makes it a different contest. If a Fishermon update is coming anyway, the better video is the new monster, with this as its contest.

### 5. dads-vs-babies (thin, and a theme call)
- **Why the old videos did well, and what carries over:** a two-sided slapstick game anyone understands in a second. Nothing creator-specific to strike in his own three. The outside read is real but narrow: 18 videos on 8 channels in the last month at about 1.3x of their own normal, mostly Spanish-language family channels, several of them one friend group.
- **Source videos:** his `99Swg4-wRb4` (2.00x), `7lV_oWgZoCE` (1.60x), `BXy5YcpJY98` (1.11x). Outside: `mdGxM0mJl6Q` (Lyna, about 1.3x of that channel's normal by the saved scan), `YgTosW5jEL8` (Karim Juega, about 2.0x), `I5AYLy_T-Zg` (Chocoblox, about 2.4x). None of the outside ones has a ViewStats multiple, so the idea cites them by views only.
- **His record in the family:** three videos, all above his normal, the last about 1,100 uploads back (2022). Nothing since.
- **Most likely to fail on:** theme. The baby's aim in the game is to hurt itself. It is a cartoon with no blood, kids' channels play it and he has posted it on the main channel before, but this is a judgement for whoever approves the set. The model also reads it under his normal (0.88x), mostly because it is a PC game he has not posted in years. Steam shows 76 players; the store page lists cross-platform play.
- The title cannot contain the game's name: any title with "Who's Your Daddy" in it scores 1.00 against his 2022 title and fails the repeat check.

### 6. rounds-two-teams (thin)
- **Why the old videos did well, and what carries over:** ROUNDS stacks cards on the loser, so matches swing. His best one was carried by a themed card pack made for it (the Thanos gauntlet), which is struck. What carries is the base game with the mods he already has, and the team framing he has dropped: he has 14 two-against-two titles, 10 above his normal, median 1.52x, and the last is about 1,770 uploads back.
- **Source videos:** `4esnDmU12ag` (1.97x), `avSi3LOrhHA` (last year, 1.37x). Team framing: `9n6dSGwjFK8` (Stick Fight, 1.88x), `nGRCyHalSCc` (Monopoly, 2.24x).
- **His record in the family:** 9 ROUNDS videos, 7 above his normal, median 1.26x. The four before last year's ran 0.90x, 1.19x, 1.07x and 0.96x: about his normal.
- **Most likely to fail on:** nothing pulling it. The model expects about a normal video (0.99x) and no other channel in the saved data posts the game. It also feels close to `rivals-ladder` (the loser gets a pick). First to drop.

## If only some are used

- `murder-run-back` and `fps-chess-sudden` are the two with a record behind them.
- `fps-chess-sudden` or `chess-partners`, not both.
- `murder-run-back` or batch 2-A's `beast-turns`, unless Murder Run is run for the return.
- `rounds-two-teams` drops first, then `dads-vs-babies` if the theme is not wanted.

## What this lane's record says about two of batch 2-A's ideas

Batch 2-A changed while this was being written. Two of its ideas now touch families measured here:

- `jailbreak-clean-getaway` (cops against robbers, Jailbreak). His own record for that framing: 11 "cops and robbers" titles, 9 above his normal, median 1.84x, the last about 1,620 uploads back. The best were collabs with other creators in his early years or custom Fortnite maps. This lane left it out for want of an outside signal and because a prison-escape idea had been rejected earlier; that idea's own notes say what it found. Jailbreak had 6,238 playing when read.
- `ai-picks-bed-wars` (Bed Wars). His Bed Wars titles: 8 in his last 500 uploads, 6 above his normal. This year's All Out ones went up and down: 1.34x, 0.86x, 1.46x, 0.78x.

## Decisions and schema doubts

- **Every lead is one of his own videos**, since the lane is his own record. `"big": "estimate"` is set on the three led by an old video with a large view count (`murder-run-back`, `dads-vs-babies`, `rounds-two-teams`) and left off the three led by a video from this year.
- **`{ao:GAME_ID}` is used inside two lane ideas** (`fps-chess-sudden`, `fishermon-bingo`). It compiled and reads well, but the examples only show it in the games section.
- **`attrs.platform` is "All Out"** on those two.
- **`players`**: `{ "steam": 427730, "note": ... }` on `dads-vs-babies`, `{ "steam": 1557740 }` on `rounds-two-teams`, none on the All Out and Minecraft ideas.
- **A link that is not a game page**: `murder-run-back` links a GitHub repository, with the date inside the link text, to show the mode can be loaded.
- **Proof videos with no ViewStats multiple** (four, all other channels') are cited with `{v:...}` only. The compile raised nothing.
- **`trend_match` on `mc-gun-ladder` uses lookaheads** (`^(?=.*minecraft)(?=.*\bguns?\b)`). It compiled.
- **`attrs.format`**: `modded-or-custom-rules` for Murder Run and the gun ladder, `versus` for the chess, ROUNDS and the dads, `collection-hunt` for the bingo.
- **Murder Run was rejected in the earlier notes and is put forward here on purpose.** The earlier reason was one unknown (does the mode still exist). A public plugin was found, so the unknown became a test to run, and the record behind it (33 of 36 above his normal) is the strongest in this lane.
- **Hooks are the true ingredients**, including the ones that read under his normal ("every time" titles 0.85x, tournament titles 0.94x, fishing titles 0.87x).
- **A digit sits in one thumbnail text** ("THEY LOST 4 TIMES") and in several titles. The checks raised nothing.
- One scratch script (`edit-1.mjs`) was written with a shell heredoc before the instruction was re-read. It holds no backslashes and its output was read back and re-checked. Every later file was written with the Write or Edit tool.

## Rejected

Dropped because the game has gone:
- **Perfect Heist 2**: 11 videos, 8 above his normal, median 1.44x, the last (2025) at 1.44x. But 35 playing on Steam, and other channels' videos on it run at 0.57x. Out as a faded game.
- **Among Us formats** (random-roles titles: 16, 14 above, median 1.64x, nearly all Among Us; the mod videos): out with the game.
- **Ultimate Chicken Horse** (1.88x, 1.11x): the sequel video last December ran at 0.56x.
- **Fall Guys**: 2.03x at the peak, 0.55x for his last video in the game.
- **Paper.io and the .io games**: 3.44x and 2.00x, then 0.36x; his last .io video ran at 0.66x.
- **Clash Royale**: 14 videos, 11 above, but his last three ran 0.49x, 0.38x and 0.49x.

Dropped because the reason it worked does not carry over:
- **Cops and robbers** as a format: figures above. Left out here; batch 2-A has since written one.
- **ShellShock Live**: 14 videos, 9 above, and April's return ran at 1.59x. All nine that beat his normal were aimbot, ruler or cheating videos. The hook is the secret cheat, which `mc-secret-cheater` already uses.
- **Stick Fight** (6 videos, 5 above): four of the five had couples, a mod or cheating as the hook.
- **Bopl Battle and Bowmaster tournaments** (1.54x, 1.76x): "tournament" titles as a whole have a median of 0.81x on 19, the latest at 0.73x in October.
- **All Out Bed Wars with a new monster class**: each needed a class built for it, and this year's went 1.34x, 0.86x, 1.46x, 0.78x.
- **Custom hearts, banned weapons, legendary items, "I Turned Into" videos**: each is a mod or a role made for one video. Of this year's five "I Turned Into" titles, one ran above his normal.
- **Storage Wars for loot** (3.69x and 2.44x in Fortnite): he already moved it into Minecraft, and the two latest storage videos ran 1.18x and 0.94x.
- **Gun game by itself**: figures under idea 3. **Rock paper scissors**: the first two flew (3.18x, 3.88x), the last ran at 0.55x.
- **Videos with his son** (9 titles, 4 above his normal, from 3.95x down to 0.48x): not a friend-group session.
- **"Going X MPH" and the other Roblox number sims**: 2.87x in 2022, 0.85x in July, and no contest in them.
- **Paying to win**: this year's three ran 0.81x, 0.78x and 1.01x.

Dropped as already covered by the week:
- **UNO** (2.09x last November), **Exploding Kittens** (6 videos, 3 above, the last at 0.92x), **Monopoly** (8 videos, 6 above, the team one at 2.24x): `flip-7` covers card and board games and its backing already counts these videos. Nothing outside either.
- **Floor is lava** (4 of 4 above his normal, last in about 2022; two were Among Us mods and one a Fortnite limited-time mode): it would be a third shrinking-space, last-one-standing idea, and his October shrinking-map video ran at 0.79x.
- **Lucky Block Pillars** (2.66x): ruled a variant of `lucky-block-switch` in the earlier notes. The pillar videos around it ran 1.17x, 0.95x and 0.89x.
- **Murder mystery, death runs, for-LOOT games, gameshow wheels**: Fortnite formats, and the Fortnite tab has them.
- **Quiz and guess formats** (35 guess titles, median 1.09x, none in his last 500): SSundee Plus has the trivia idea.
- **A "biggest catch" fishing derby on Fishermon**: the collection race again. Turned into the bingo card.
- **Sky Factory**: belongs to SSundee Plus.

Dropped on shape or theme:
- **Try not to laugh and reaction videos** (18 titles, 13 above, median 1.39x, none by title in his last 500): not a game he gets on and plays. May's comment-reaction video ran at 0.55x.
- **100 Days videos, the strictest school, job ladders**: stories.
- **Phasmophobia** (2.60x): the game is built on the occult.
- **Hide the Body, I SUED My Friends**: theme, or a story.
- **TNT Wars** (two by title, both above, a long way back): his TNT titles as a whole have a median of 0.89x on 22 and April's ran at 0.75x.
- **Risk**: April's return ran at 1.11x, about his normal.
- **Random Roles on All Out**: 0.76x to 0.99x this year.

Not redone (decided in the earlier notes): UHC, death swap, manhunt, prop hunt, golf, Poppy Playtime chapters, Pokemon and Cobblemon, Minecraft prison escape, drawing games.
