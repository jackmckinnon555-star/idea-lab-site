# Batch 2, lane C: games on the rise he has not played

Written 4 December 2026. Three ideas, in `ideas.json` beside this file, best first. Five were asked for. Three is what the lane holds after the first pass took its strongest games; the reasons are in the rejected list below.

## How this was done

Same three questions as the first pass: why did the source do well (read against its own channel's normal; one channel is a creator, several unrelated channels is a topic), what would not carry over, and can he repeat what is left this week with friends.

All of it came from saved data: the 19,678-video panel (`data/model/2026-12-04/scan-residuals.json`), his own catalogue readings, the saved searches of 2 to 4 December and the saved Roblox charts. No YouTube read of any kind was made and no browser tool was used.

Outside reads, all HTTP 200, no 403:
- Roblox's public search, one paced run of 8 queries, to find universe ids.
- Roblox's public games read, one request for 8 games: players, server size, opening date, description.
- Steam's public store search, app details and current-player count for three games (How They Built the Pyramids, Mimic Party, Secret Neighbor): 9 requests, paced.

Scripts are in the scratch folder `more-ideas-C` (copies of the first pass's scripts plus `chart-cross.mjs`, `chart-new.mjs`, `phrases-rbx.mjs`, `show.mjs`, `groups.mjs`, `queries.mjs`, `steam.mjs`).

Two things about the numbers:
- None of the outside source videos used here has a ViewStats multiple in the saved data, so no `{m:...}` token is used for them. "Above normal" is said in words, from the panel reading. The only `{m:...}` tokens are on his own uploads.
- The two Steam player counts were read today from Steam's public count and sit inside links to the store pages. They are not in the saved player data, so the compile shows no player reading for those two ideas.

Dry check on `ideas.json`: 0 problems.

## The ideas

### 1. bloxng-last-to-brake (BloxNG). Solid on evidence, but the third idea from one wave

- Why the sources did well: the game, not a creator. 27 videos on 13 channels in 45 days, median 2.28x their channels' normal, 18 of them at 1.5x or more. The channels are unrelated and mostly small: car channels, a character-voice channel, a guide channel. The common part is the wreck: soft-body cars that fold where they are hit.
- What does not carry over: nothing to strike on personality or collab. The guide video's number is players searching for a money method, not viewers.
- Source videos: `1SVsDkP65g4` mower2, 64k, 5.0x (lead). `8bCc5wUAgpM` JAMES 444, 72k, 11.8x. `Zhf1AJdSP-c` Elitelupus, 67k, 2.5x. `By_8fyVd7tw` Benana, 184k, 74.7x (a money guide). Also seen: GambPlay `fuU8vBV7VM4` 86k at 14.2x, ShadBlox `nxLYFnveMWE` 78k at 1.0x.
- Game: 27,443 playing on 4 Dec, 10 to a server, opened 13 Oct, lowest maturity level. Its page lists the damage model only: no word on obstacles, police, private servers or repairs.
- His record on the nearest thing: nothing on crash games. Car and driving titles 0.87x on 16. The compile gives 0.9x expected.
- Most likely to fail on: being the third crash-physics idea on the page (after `crash-gauntlet` and `plane-landing`). It is offered as the low-setup alternative to the road-building idea, not as an addition. Second risk: six rounds of driving at a wall can look the same, so the edit needs the misses.
- The two channel names with digits in them (mower2, JAMES 444) are described, not named, in `why_now`, because a digit outside a token or link fails the check.

### 2. pyramid-pharaoh-shifts (How They Built the Pyramids, Steam). Thin

- Why the sources did well: a job far too big done by hand, the same pull as Drink the Ocean and Moon Sweepers. Sigils's best one adds a boss-and-crew setup in the title ("I Forced My Friends to Build a REAL Pyramid").
- What does not carry over: nothing personal. What is missing is breadth: two channels above normal, one of them twice.
- Source videos: `834VNms03Zo` Sigils, 131k, 4.7x (lead). `Uvc9OgMPk_8` Sigils, 50k, 2.2x. `bURb9-iGYB8` Dr_Horse, 101k, 1.4x. Also seen: `2UcFZN7Sufc` Juste une run, 5k, 0.9x. Not this game: NicoBlox `RpGsWzRWcyg` (a Roblox pyramid game, older than this release).
- Game: appid 5458210, out 13 Nov, online co-op for 1 to 8, 5,697 playing on 4 Dec, about six dollars. Its page describes making bricks, carrying and throwing them, hired helpers, and automation later on.
- His record on the nearest thing: "I Cleaned The Moon in Roblox" (8 Nov) at 0.90x. One old pyramid title at 0.66x. The compile gives 0.93x expected.
- Most likely to fail on: the boss rule is a house rule and needs a brick count on screen, which the page does not promise. And it is the Drink the Ocean idea's cousin, so the page should carry one of the two.
- The first pass set this family aside as "the Drink the Ocean format again". It is here because the contest is different (turns as boss, scored by shift) and because the game is three weeks old with players. It should not run alongside `drink-the-ocean`.

### 3. mimic-party-copy-the-sound (Mimic Party, Steam). Thin

- Why the sources did well: a party game where everyone copies a sound out loud and the game scores it. It worked in Hindi, Spanish, French, Tamil, Indonesian and Filipino within weeks of each other, so it is the game and not a creator.
- What does not carry over: each video leans on local memes and family members, which is theirs. What is left is the scored noise-making, which needs no language.
- Source videos: `qwoTAVPdNr8` RoxiCake Gamer, 2.7M, 1.9x, 60 days old (lead). `aWN63qhMZVc` Karim Juega, 1.14M, 2.1x. `IGa1yav2LJc` Live Insaan, 9.28M, no panel reading. `p3dcQikyiCk` SQUEEZIE GAMING, 1.74M, no panel reading. `4Vfhi858cWU` steak, 953k, "ROBLOX MAKE THAT SOUND!!", no panel reading. In the last 45 days: The Savage Square `ldydCi9ivzI` 1.02M at 1.1x, and two at 1.2x and 0.8x on one Tamil channel.
- Game: appid 5053820, out 27 Aug, 1 to 5 players online, about seven dollars, 359 playing on 4 Dec. Its page describes one-take recordings, scoring on melody and rhythm, a wheel of bonuses and sabotages, ten-minute games and player-made sound packs. The Roblox version, Mimic Battle (place 107361936242892), had 4,208 playing, 7 to a server, and says voice chat is required. It is not certain the Roblox game is by the same people; the idea is written for the Steam game.
- His record on the nearest thing: "No Laughing Mod in Among Us" 2.59x. Guess The Sound: 3.95x, 1.11x, 0.48x. Laugh titles 1.49x on 17, all older. The compile gives 1.0x expected.
- Most likely to fail on: timing. The wave peaked about two months ago and recent videos are at normal. The public player count is small. Under the rule that a game which has lost its players comes out, this one is arguable: it is kept because a paid party game is played in private lobbies and does not need strangers, but that is a judgement and it is flagged in the `caution`.

## Looked at and rejected

Same wave as something already on the page, or the same format:
- Sell Fries! [Anomaly] (Roblox): four unrelated channels above normal a month ago (CaylusBlox 1.3x, Johnny and Marty 1.7x, Biffle 2.4x, JJ & Mikey TV 3.3x), but 6,483 playing against 134 million visits since September: faded. The natural contest, most money before a dangerous night, is the Stay the Night idea's.
- Shoot Arrows For Animals: 10 channels at 1.64x, but 7,982 playing and it is Snipe For Animals again.
- Volley Bomb: 16,819 playing, but the count of "channels above normal" is script and tiny channels. On real channels it is under normal (RoBros 264k at 0.8x, JD Blox 0.8x, Lucas Clash ON 0.9x). It is also the game behind the All Out tab's bomb-volleyball topic.
- Steal with Spider Arms, Break and Steal an Egg, Steal an Anime Pack, Steal a Superpower: steal contests; he posted Spider Arms on 19 Nov at 0.78x.
- Throw a Friend for Monsters: Throw Food For Animals again, at 0.91x.
- TDS and other tower defence: two tower defence ideas already on the page.
- Stop the Tsunami: 25 channels at 1.37x, but already dropped from this week's set.

Not enough players, or faded:
- Secret Neighbor (the multiplayer where one friend is the Neighbor): "playing as the Neighbor" is above normal on six unrelated channels this month (TimTim 4.9x, Neighbor Plays 2.7x, Gaming with ACK 2.6x, Lyt 16.5x), but those are mods of the one-player game, Secret Neighbor had 10 playing on Steam, and he has played it (0.91x). Noted for the hooks lane.
- Become the Potato 485, Catch a Plane 148, Who's Lying? 383, Make That Sound 54, He Ate Them 1,406, Sandworm Playground 3,240, Mechs vs Kaiju's Ragdoll 6,782, +1 Scary Evolution 5,620.

Players but no video result to stand on:
- Half Punch 52,602, Throw An Egg Into Space 46,383, Lifeguard Sim 36,817, Realistic Ragdoll Traps 33,540, Build Outdoor Houses, Voxel Wars, Turbo Soccer, Hide & Block, DON'T TRUST YOUR FRIENDS, Name Them All, Slap Volleyball, Basketball Duels, Realistic Bike Crashes, Ragdoll Trampoline Park: nothing saved with real views, so no source to read and no lead.

At or under normal:
- untitled monkey game (49,765 playing, rated above the lowest level, 0.94x), Clean The Ballpit (19 channels at 0.93x), Realistic Ragdoll MMA 0.72x, Make Cards 0.36x, Pico Park 0.90x (his 0.85x), Escape Simulator 1.14x (his 0.77x), Game of Life 0.72x (his nine at 0.91x), Rat Game (SMii7Yplus at 1.0x), Beellionaire (1.5x then 1.0x on one channel), R.E.P.O. 0.85x, RV There Yet 0.47x, Gang Beasts, Super Battle Golf, Content Warning, Lockdown Protocol, Fall Guys and Stumble Guys.

One creator, or specialists:
- Jujutsu Shenanigans (111,178 playing) and The Strongest Battlegrounds: three specialist channels reacting to an update; his battlegrounds video ran at 0.69x.
- FERAL Animal Survival, Anime Champions X, Operation Z-Day, Backyard Power Tycoon, STAND OUT, Blox Fruits, Huss Valley ranked videos, Drive a Bed Downhill, Guess the Slapper, Watching Paint Dry, Just Volleyball, the BaronVonGames zombie defence game, Can Em All: one channel or one creator each, or one-player.

He has played it, or it belongs to another lane:
- Don't Swim (he posted on 16 Apr at 0.86x), Bombanana (two videos), MOUSE, Huss Valley.
- Who's Your Daddy: 7 channels at 1.37x and his three old videos ran at a median of 1.60x. That is the back-catalogue lane, and the theme is a baby in danger.
- Mario Party Jamboree, Krillion, We're All In, Rust: already on the Plus tab.
- Rob Run: a wipe-survival crime game, and that slot is on the Plus tab.

Theme or audience:
- Hyper Realistic Ragdoll (109,859 playing, 14 channels at 1.78x): injury detail, rated above the lowest level.
- One Block Horrors But Gun, Silent Killer Simulator, Fatal Baboons, Scary Baboon, Lethal Ape, He Ate Them: horror or hitman themes.
- Fake Sick: a one-player story about skipping school.
- Squishy Dumpling Prison Run, fidget trading, Slay or Nay: trends for younger girls.
- Hello Neighbor character mods: one-player, and each needs a mod.
