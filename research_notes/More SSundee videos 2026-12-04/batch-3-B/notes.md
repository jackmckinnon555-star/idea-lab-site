# More SSundee videos, 4 December 2026, batch 3, lane B: notes

Lane B again: **formats and games from his own back catalogue, brought back**. `ideas.json` holds 6 ideas, best first, all `"priority": "more"`, each with the two new fields (`detail`, `options`). One is the cops-and-robbers idea that was asked for. Five of the six are thin and say so on the card; the last one is read **against** by the model and says that too.

## What was read, and what was not

- **No YouTube read of any kind**: no screen or pull tools, no yt-dlp, no fetch of youtube.com or ytimg. No browser tool. Every lead, proof and token id was already in the saved data.
- Sources: `data/model/2026-12-04/catalog-residuals.json` (his uploads against his normal at the time), the labelled list in `model.json`, `scan-residuals.json` (other channels), and the draft `sets/drafts/2026-11-30.json` (29 SSundee ideas, read for ids, games, formats and leads).
- Public reads, paced, no 403:
  - Roblox games API, Jailbreak: **6,238** playing at about 19:40 UTC and **6,053** at about 20:35 UTC on 4 December (two reads). The description says "Coming December: A New Robbery!".
  - Steam, one read each: ShellShock Live **293** playing, RISK: Global Domination **2,302**, Monopoly Plus **34**.
  - Modrinth search, one request: Cobblemon is there (a Pokemon mod, updated 27 October 2026).
- `allout.game` never fetched, no `/users/` address called. Nothing written outside `batch-3-B` and the scratch folder `C:\Users\you\AppData\Local\Temp\claude\s\478829339827\scratchpad\more-ideas-B\`. No heredoc.

## Dry check

Run against the draft as it is now (29 SSundee ideas plus these 6): **0 problems** for the new ideas, 0 for the rest, no shape check failed. My copy of the dry check also holds the two new fields to the brief: `detail` 2 or 3 paragraphs, `options` 3 to 5 with unique names of two to four words, no digit, token or link in either. The project's own code does not check those fields yet.

| Idea | Evidence | Expected | His record on the topic | Other channels |
|---|---|---|---|---|
| cops-robbers-swap | open | 0.94x (0.59 to 1.50) | 1.84x on 11 | none measured |
| pixelmon-one-hour | some | 1.15x (0.70 to 1.88) | 1.23x on 55 | 0.90x on 25 videos, 5 channels |
| tnt-wars-back | some | 1.08x (0.72 to 1.61) | 1.32x on 5 | none |
| storage-wars-blind-bids | some | 1.09x (0.64 to 1.86) | 0.81x on 9 | 1.07x on 10 videos, 8 channels |
| risk-race-for-president | open | 0.98x (0.65 to 1.48) | 1.15x on 3 | none |
| shellshock-last-place-ruler | **against** | 0.78x (0.51 to 1.19) | 1.24x on 14 | one video |

## The 6 ideas

### 1. cops-robbers-swap (solid on his record, thin on today's evidence)
- **Game chosen: Roblox Jailbreak.** Each time he made cops and robbers it was in the game his channel was on (Minecraft, then Fortnite, then Among Us). Today that is Roblox, and Jailbreak is the game built for it. Its players held between two reads today (6,238 and 6,053) and an update is announced for this month. It is not in today's saved Roblox chart, so it is a steady old game, not a rising one. A public Minecraft map could not be confirmed without a web read, and a Fortnite island would belong on the Fortnite tab; both are offered as an option on the card.
- **Why the old ones did well, and what carries over:** the first Minecraft ones were collabs with the biggest creators of the day, and the Fortnite ones came at the height of custom Fortnite maps. Neither carries. What carries is the frame, which held across three games.
- **Source videos:** `4acJl68sAOs` (Fortnite, 2.97x), `N0edfYewR1A` (Fortnite, 2.85x), `3HDL-AAAiV8` (Minecraft, 4.37x), `nLHvygwyVMU` (Among Us, 1.56x).
- **His record:** 11 titles, 9 above his normal, median 1.84x, the last about 1,620 uploads back. No recent reading at all. His wider prison and police titles run under his normal (0.89x on 118), and that hook is on the card.
- **Most likely to fail on:** nothing outside pulling it. Roblox cops-and-robbers and heist videos on other channels run under their normal, and he has never posted Jailbreak. The model reads it just under his normal.
- **Format:** two crews swap badges at half time, points for robberies and arrests. Not the same as `beast-turns` or `murder-run-back` (one hunter against the rest).

### 2. pixelmon-one-hour (thin)
- **Why the old ones did well, and what carries over:** a long daily series at the height of Pokemon in Minecraft. The series and its audience do not carry. What carries is the catch-then-battle contest, which was still above his normal at the end of the run.
- **Source videos:** `DgH4o3lDzFQ` (three-way battle, 1.45x), `HKfqqmpO10s` (the final battle, 1.46x), `2TwrTHYMsDU` (2.40x; his best Pixelmon title is 2.78x). Outside: `zNpRsX99Inw` (Acenix), `0JEZcspTrtk` (Bionic), both by views only.
- **His record:** 55 Pixelmon titles, 38 above his normal, median 1.15x, none for about 2,660 uploads. Since then: two Pokemon mods in Among Us above his normal, and one Pokemon video in Minecraft at 0.49x.
- **Most likely to fail on:** that 0.49x. It was a pay-to-win video, not a contest, but it is his latest reading in Minecraft. Other channels' Pokemon-in-Minecraft videos run at about their normal.
- **Mod:** Cobblemon is public and current. The mod he used (Pixelmon) was not checked. The earlier notes dropped Pokemon and Cobblemon only for want of an outlier, which is a thin-idea reason, so it is reopened.

### 3. tnt-wars-back (thin)
- **Why the old ones did well, and what carries over:** new custom TNT each time, in his Minecraft minigame years. What carries is the game mode and the modded TNT he used again in April.
- **Source videos:** `Re-rb8NOWvM` (the last one, 2.05x), `c8vn_cY89-E` (1.66x), `4uQIQpvrGQ4` (1.53x). Precedent for an old Minecraft format coming back: `Mzf8Y7rc6xs` (5.04x), which already backs `murder-run-back`.
- **His record:** 5 TNT Wars titles, 4 above his normal. His TNT titles as a whole: 22, median 0.89x, and April's ran at 0.75x.
- **Most likely to fail on:** the TNT hook itself, which has run under his normal for years, and leaning on the same single precedent as Murder Run.

### 4. storage-wars-blind-bids (thin, and his recent record is against it)
- **Why the old ones did well, and what carries over:** in Fortnite it was friends bidding against each other for loot, with a host. Since then the videos were sold on what was in the lockers. The bet is that the contest was the part that worked.
- **Source videos:** `DaaJFhELZmY` (3.69x), `YrfaC-D6gLE` (2.44x); recent: `IvBo3g4ceD4` (1.18x), `kAPCdg2MgVM` (0.94x, the Minecraft minigame).
- **His record:** 9 storage titles. The three Fortnite gameshow ones ran 2.44x, 3.69x and 1.56x; the last Fortnite one 0.54x; the five "abandoned" ones 0.85x, 0.53x, 0.35x, 1.18x and 0.94x. The model's reading of the family is 0.81x.
- **Most likely to fail on:** exactly that record. The one outside sign is that other channels' titles with "abandoned" in them run at 1.41x on 32 videos, 24 channels, but those are mostly not auctions.

### 5. risk-race-for-president (thin)
- **Source videos:** `eaYYo7hOBII` (April, 1.11x), `UqjB6DtwFak` (2.07x), `NGzhNqlw07w` (0.91x).
- **His record:** three videos, two above his normal, April's only just. The game is free and has players (2,302 on Steam).
- **Most likely to fail on:** pace. A board game on a map is slow, and nobody else in the saved data posts it. It sits on the same shelf as `flip-7`.

### 6. shellshock-last-place-ruler (his record says yes, the model says no)
- **Why the old ones did well, and what carries over:** the cheat. All 9 of his ShellShock videos that beat his normal were ruler, aimbot or cheating videos; the plain ones did not. April's return ran at 1.59x.
- **Source videos:** `OBQAt4R80rA` (April, 1.59x), `OWwIWtvBCZc` (2.44x), `JxTLZtTJREM` (1.92x), `V6-vePEkJ0g` (1.64x). Three cheat videos ran under his normal (0.65x, 0.65x, 0.66x).
- **His record:** 14 titles, 9 above, median 1.36x.
- **Most likely to fail on:** two things. It takes the secret out of the cheat, so there is no reveal. And the model reads it **against** (0.78x), because it marks down a PC game outside Roblox and Minecraft; April's video is the counter-example. 293 on Steam. If it is used, `mc-secret-cheater` is the nearest idea in the set.

## Overlaps for the coordinator to settle

- `shellshock-last-place-ruler` and `mc-secret-cheater`: the same hook (a cheat), open here and hidden there.
- `tnt-wars-back` and `murder-run-back`: both lean on the September lucky block return, and both are old Minecraft game modes.
- `risk-race-for-president` and `flip-7` (and the Plus board game night): different games, same shelf.
- `pixelmon-one-hour` and `snipe-animals` / `fishermon-bingo`: all three involve catching, but this one ends in a tournament, not a collection count.
- `cops-robbers-swap` and `egg-heist`: both have stealing in them; the contests differ (two crews with a swap against a free-for-all).
- `storage-wars-blind-bids`: one of its options is a Fortnite version, which would belong to the Fortnite tab.

## To verify before any of this is published

- **Jailbreak page claim**: the card says the game's page announces a new robbery this month. Read from the public API description today; check the page itself.
- **Jailbreak private server**: that one can be had, and that six fit.
- **Cobblemon link** (`https://modrinth.com/mod/cobblemon`) was built from the search result's slug, not opened.
- **Pixelmon**: whether the mod he used still loads was not checked.
- **TNT mod**: "the modded TNT he already used in April" rests on the title of his 30 April video only.
- **Storage Wars minigame**: that the December 2025 video was a Minecraft minigame rests on the labelled list in the model file.
- **"Is BACK" in two alt titles and one title** (cops, Pixelmon, TNT Wars): true by upload order; no dates were read.
- **ShellShock "aimbot"**: the title says AIMBOT but the beats use a real ruler on the screen. If that feels like a mismatch, use the ruler alt title.

## Schema notes

- `detail` has three paragraphs on every idea; `options` has five on every idea. Numbers in them are written as words.
- `players.roblox` on the cops idea is the place id (606849621), as the draft's other Roblox ideas do it.
- `"big": "estimate"` on the four ideas led by an old video; not on the two led by an April 2026 video.
- A character with an accent sits in two patterns on the Pixelmon idea (`pok[eé]mon`). It compiled.

## Reopened, and still rejected

Reopened from the batch-2 list because the only reason was thinness: Pokemon in Minecraft, TNT Wars, Storage Wars, Risk, ShellShock Live, cops and robbers.

Still out:
- **Monopoly** (8 videos, 6 above, the team one at 2.24x): 34 playing on Steam and one video in the saved panel. A faded game by the same test that removed Perfect Heist 2.
- **UNO** (2.09x last November): the same format as `flip-7`, a card game between friends, and that idea's backing already counts it.
- **Floor is lava / rising lava** (4 of 4 above, three in other games): last one standing, which `in-this-world` has.
- **Lucky Block Pillars**: other channels' pillars videos run at 1.21x on 29 videos, 19 channels, which is a real outside sign, but it is last one standing with lucky block loot, between two ideas already in the set. Worth a look if either of those is dropped.
- **Stick Fight two against two**: the same weaknesses that held out `rounds-two-teams`.
- **Capture the flag with lucky blocks** (3 of 4 above, all very old): a variant of `lucky-block-switch`.
- **Bloons TD Battles** (9 titles, median 1.08x, the last at 0.49x): and two tower defence ideas are already in.
- **Squid Game and red light, green light**: other channels run at 1.22x on 34 videos, but his own six have a median of 0.99x and the latest ran at 0.58x. Lane A's kind of idea, not this lane's.
- **dads-vs-babies, rounds-two-teams, mc-gun-ladder**: held out in batch 2, no new reason found.
- Everything else on the batch-2 rejected list stands as written there.
