# More SSundee videos, 4 December 2026: notes

`ideas.json` holds 13 finished ideas for the main channel, best first, all `"priority": "more"`. This file gives the reasoning for each, the decisions made along the way, and every candidate that was dropped.

## Status of the YouTube count

`tools/screen.mjs` was run **once**, on 4 December, with the 22 questions in `candidates.json`. YouTube refused nothing. It is **finished**: nothing of mine is reading YouTube and no second run will be made (`screen-status.txt` says the same). The tool saved its own reads to `data/pulls/2026-12-04/searches.json` (145 searches, 13,216 dated videos), which is its normal behaviour. The printed result is kept in the scratch folder as `screen-1.txt`.

What it showed, in channels with a video past 10,000 views in the last 30 days:

| Candidate | Channels | Videos | Outcome |
|---|---|---|---|
| Suzy Says | 78 | 89 | Dropped: one-player scare play-throughs, 377 playing on Roblox |
| Hyper Realistic Ragdoll | 66 | 85 | Dropped: crash damage on bodies, not for this channel |
| Minecraft lucky blocks | 37 | 96 | Kept (`lucky-block-switch`) |
| Pool Loop | 26 | 43 | Dropped: 28 playing |
| Realistic Plane Crashing | 25 | 99 | Kept (`plane-landing`) |
| Be a Natural Disaster | 23 | 87 | Dropped: 306 playing |
| Secret cheater in a Minecraft build battle | 13 | 43 | Kept (`mc-secret-cheater`) |
| Barber Empire, driving test, Throw An Egg Into Space, Towers of Fortune, Block PVP, Who is the Liar, Grow Wings, chess with abilities, Draw Your Cart, Minecraft prison escape, old Minecraft mods, Pour a Perfect Glass, TROLL Hug Glass Bridge, Candy Elimination, Sling Sled | 0 | 0 to 93 | Dropped: nothing past 10,000 views |

"Old Minecraft mods brought back" read 0 because the search found one video only. That idea rests on the saved panel and his own record, not on the count.

## How each candidate was tested

1. **Why did the source do well?** Each source was read against its own channel's normal in the saved panel of 19,678 videos (`data/model/2026-12-04/scan-residuals.json`), and the same title pattern was read across every other channel that used it. One channel above normal is a creator; many unrelated channels above normal is a topic.
2. **Strike what does not carry over:** the other creator's audience or personality, a one-off event that has passed, a collab he cannot get, a mod or map he does not have, a first-look-only game he has already covered.
3. **Keep it only if what is left is repeatable this week:** the game has players today, the format is a contest with a winner, and his own record (`catalog-residuals.json`, each video against his normal at the time) does not argue against it.

Live player counts were read on 4 December from Roblox's public games API (`https://games.roblox.com/v1/games?universeIds=...`, found through `https://apis.roblox.com/search-api/omni-search`) and Steam's public news API (`https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=960090`). No `/users/*` address was called and `allout.game` was never fetched.

**One source was stopped.** `https://minecraft.wiki/w/Commands/summon` returned 403 to one request. That source was not tried again and no idea links to it.

## Dry check

A scratch script (`dry-check.mjs` in the scratch folder) loads the draft, adds the 13 ideas to the `ssundee` section in memory, and runs the project's own `compileSet`, `checkSet` and `addressProblems` on the result, the same calls `tools/week.mjs check` makes. It writes one file, a merged copy of the draft, into the scratch folder. Nothing was written into `sets/` or `data/` by it.

Result on the final file: **0 problems** named by the project's compile and check for the new ideas, 0 for the rest of the set, and none of my own shape checks failed (ids unique in the week, formats unique in the week, no lead already leading another idea, two alt titles, three to five beats, at most three proof videos, every pattern compiles, no digit in `why_now` or `caution` outside a token or a link). Every lead, proof video and token is in the ledger with a usable multiple. The first run named one problem, a title too close to one of his own posted titles, and the idea was retitled.

What it cannot show: the market read for these topics (`week:evidence`) has not been run for them, so the estimates below use only what was already saved.

## The project's own reading, and why the order here differs

From the dry compile on 4 December, before any market read for these topics:

| Idea | Evidence | Expected | His record | Other channels on the topic |
|---|---|---|---|---|
| lucky-block-switch | strong | 1.4x (0.96 to 2.03) | 1.39x on 156 videos | 1.07x on 21 videos |
| mc-trap-words | some | 1.15x | 1.23x on 8 | 2.23x on 14 videos, 9 channels |
| mc-secret-cheater | some | 1.09x | 1.07x on 22 | 1.13x on 61 videos, 48 channels |
| ragdoll-soccer-cup | some | 1.09x | 1.0x on 8 | 0.9x on 17 videos, 10 channels |
| chess-partners | some | 1.08x | 1.49x on 10 | 0.44x on 6 videos, 4 channels |
| stay-the-night-haul | open | 0.99x | none | not enough yet (2 videos) |
| plane-landing | open | 0.98x | 1.07x on 11 | 1.51x on 7 videos, 5 channels |
| dead-games-roulette | open | 0.96x | none | 1.19x on 18 videos, 16 channels |
| anomaly-train | open | 0.95x | none | 1.0x on 91 videos, 50 channels |
| btd6-mod-off | open | 0.94x | 1.27x on 34 | not enough yet (1 video) |
| jupiter-two-crews | open | 0.93x | none | 1.68x on 36 videos, 18 channels |
| street-view-hunt | open | 0.90x | 1 video | 1.17x on 42 videos, 14 channels |
| crash-gauntlet | open | 0.85x | none | 2.74x on 6 videos, 6 channels |

The model leans hard on his own record, so anything he has never played reads "open" and near his normal. The order in `ideas.json` follows the model for the top three, then puts the Jupiter and crash ideas higher than the model does, because other channels' results on those two topics are the strongest in the saved data and the market read has not been run for them yet. If that read comes back flat, move them down.

## The 13 ideas

### 1. lucky-block-switch
- **Why the sources did well, and what carries over:** old Minecraft mods are being revisited, and viewers who grew up on them click. Skippy T's video works partly because it is his own childhood, which is his audience's memory and does not carry over. What does carry is that the same thing has already happened on this channel: his September return to OG lucky blocks ran at about five times his normal at the time and the follow-up at more than twice. Repeatable this week with the mod he used then.
- **Source outlier:** `-bU9kp4610M` (Skippy T, about 5.4x his normal by the panel). Backing: `PKfRiwdG2x8` (WILDCAT, about 1.9x), `0KBiFIv94yw` (WelcominTV).
- **His record:** 156 Minecraft lucky block videos at 1.39x; `Mzf8Y7rc6xs` 5.04x and `j0MF8hE1u7M` 2.28x in September; the old Switching Loot video `uVrzxIyX-QI` 1.88x; brought-back and OG titles 2.45x on 4 videos.
- **Most likely to fail on:** being a third helping. The second September video ran at less than half the first, and other channels' lucky block videos are at their normal, so the lift is his audience's alone and may be used up. The switched-loot rule has to be the title.

### 2. mc-secret-cheater
- **Why the sources did well, and what carries over:** the viewer is in on a secret the table is not. It is above normal on unrelated channels in different games, so it is the hook, not a creator. Struck: Mongo's versions lean on a trending monster in the build and on commands made for the video; the tournament versions are other games. Kept: one hidden cheater with WorldEdit, a free tool that exists, and a vote.
- **Source outlier:** `NDBgltDcN1g` (Mongo, about 1.9x). Backing: `-o1jqL7FZw0` (EYstreem), `Ouqwhd76WT8` (Jeffrey Bui, about 2.6x), `z-5Yl8tksyQ` (alexfn, about 1.9x). The count found 13 channels past 10,000 views on it this month.
- **His record:** 22 cheating videos, 14 above his normal, median 1.12x; `EQBSLKlhi8k` 1.93x and `OBQAt4R80rA` 1.59x.
- **Most likely to fail on:** the secret. If the draw is not really hidden the votes are staged. His four build battle titles ran a little under his normal, so the title should lead on CHEATING, not on build battle.

### 3. mc-trap-words
- **Why the sources did well, and what carries over:** a rule anyone understands in one line, and the wait for the slip. Fourteen videos on nine channels run at about 2.2x. Struck: every source uses a voice mod written for the video, and two are built on swearing. Kept: the hook, with rivals doing the listening and a command already in the game as the penalty. That is a real loss, so it sits third and not first.
- **Source outlier:** `Dx8UfDaunyo` (Cash, about 2.0x). Backing: `n9vT3S-cuRU` (imKaiL00L, about 1.7x), `Lv966azdfyw` (KohlPowered, about 5.8x), `AhFvtQnNC-4` (Mikey Friend, about 5.0x).
- **His record:** 8 say-the-word and no-talking videos at 1.23x; "Minecraft, but" titles 1.09x on 11; TNT and explosion titles 0.87x on 49.
- **Most likely to fail on:** the missing mod. Without a mod reacting by itself, the payoff depends on friends calling every slip and on the edit showing each word.

### 4. jupiter-two-crews
- **Why the sources did well, and what carries over:** the topic. Thirty-six videos on 18 channels run at about 1.7x, on channels with nothing else in common, so no creator has to be struck. The first-look test applies the other way round: he has not covered it. Kept: the biggest Roblox version, which had about 14,000 playing on 4 December and runs its mission for one to four players, raced by two crews.
- **Source outlier:** `ASN616teUEk` (Milo 2, about 4.6x). Backing: `f1uXu8NsTbo` (steak, 2.3x), `gaRCRrpoSRg` (GOOBERS, 2.5x), `OdCFHBoPcog` (RICHLEV, about 3.2x).
- **His record:** none on the topic. Escape titles 0.98x on 38, scary titles 1.06x on 38.
- **Most likely to fail on:** time and tone. The meme is days old, the mission is scripted and ends one way, and the game has flashing lights and a last stand with guns. Roblox rates it at its lowest maturity level, but one run should be watched before it goes on the main channel.

### 5. chess-partners
- **Why the sources did well, and what carries over:** the world championship and a streamer match. All of that is struck: chess channels' own audiences, an event, and a collab. What is left is only his own record, and the idea is here on that alone, with the championship as timing.
- **Source outlier:** `o9uGG13zFVw` (gmhikaru, 5.1x). Backing: `MNZTnbugFHo` (3.2x), `fF3pKBWheJs` and `xYT0QvOvHNI` (agadmator, 9.3x and 4.7x).
- **His record:** 10 chess videos, 7 above his normal, median 1.63x; the ability tournament `jg_hQyNoHIA` 2.09x; 2v2 and team titles 1.31x on 37.
- **Most likely to fail on:** plain pieces. Every chess video he made had guns or abilities, and non-chess channels posting chess run well under their normal (0.44x on 6 videos). "Chess with abilities" was the first choice and was dropped when the count found nothing on it.

### 6. stay-the-night-haul
- **Why the sources did well, and what carries over:** a new game with a clean loop, haul by day and be home by dark, above normal on channels of three different sizes. Nothing creator-specific to strike, and he has not played it.
- **Source outlier:** `gssBKfwD5KI` (More Techy, about 1.9x). Backing: `12fKRjRLCl8` (Yasi_, about 4.9x), `iPbVz6QoElE` (eXn, about 1.4x).
- **His record:** none on the game. Night and dark titles 1.14x on 19, greediest and richest titles 1.19x on 10.
- **Most likely to fail on:** the rules being a guess. The rent and survivor details come from the game's own description, and whether friends on one server compete for the same furniture was not checked in play.

### 7. crash-gauntlet
- **Why the sources did well, and what carries over:** soft-body crash physics is new on Roblox and it is a spectacle. By my own read of the panel it is 47 videos on 25 channels at a median of about 2.5x, the widest lift found. FT Playz's 75x is a tiny channel's one hit and is discounted. Kept: Crash Engine, with about 42,000 playing, whose page lists placed obstacles, thrown cars, rewinds and private servers.
- **Source outlier:** `bvQEBMpn4pQ` (Milo 2, about 3.0x). Backing: `f4nQwJdfuRA` (FT Playz), `FGj550t3udk` (Pancake Yummy, about 6.8x), `_lDQEazfZVg` (CaylusBlox, about 1.3x).
- **His record:** none on crash games. Cars and driving titles 0.87x on 16. The model's lowest reading of the 13.
- **Most likely to fail on:** his audience. Nothing in his record says his viewers come for cars, and the obstacle menu was read from the page, not tried.

### 8. btd6-mod-off
- **Why the source did well, and what carries over:** Bloons fans on the biggest Bloons channel reacting to an update. That audience is struck. Kept: the update itself, which on 2 December put an official Mod Editor in the game, and his own record, where the best Bloons videos were modded or one-tower challenges.
- **Source outlier:** `0jM4eGVEJVE` (ISAB, 9.1x). No proof videos: nothing else on the update was in the saved data.
- **His record:** 34 Bloons videos, 24 above his normal, median 1.27x; `S1-DKoij-2M` 4.53x, `Fe3YPHxpMXw` 3.23x, `KfR1gi9OYig` 2.35x; modded titles 1.28x on 454.
- **Most likely to fail on:** age of the record. None of his last 400 uploads is Bloons, and his last three ran at 1.00x, 0.68x and 0.49x. The editor is days old and may not allow much.

### 9. dead-games-roulette
- **Why the sources did well, and what carries over:** curiosity about an empty place, sold by the title and a "0 players" thumbnail. Two channels with nothing in common, and "abandoned" titles across 17 channels run at about 1.6x. Struck: both sources are one person wandering, which is a tour, not a contest. Kept: the hook, turned into a points game that only a crew can play because a crew fills the lobby.
- **Source outlier:** `nN88bWgCZOA` (CaylusBlox, 3.19x). Backing: `ll09wErl1kk` (Shivang Mini).
- **His record:** none on the hook. His own ABANDONED titles, about storage units, ran at 0.75x on 8.
- **Most likely to fail on:** the games. Some old games no longer load, and each needs a look before recording to check it suits the channel.

### 10. plane-landing
- **Why the sources did well, and what carries over:** the plane side of the crash-physics wave. The count found 25 channels past 10,000 views, but the videos are small. The sources are wreck showcases with no contest, so the format is new; only the game and the search carry.
- **Source outlier:** `xwmEIJ_owB8` (Jesse Gillett, about 2.7x). Backing: `kH_Vo98Kyio` (Wes, 2.7x), `ySO6biO8co0` (Neotastic).
- **His record:** plane titles 1.07x on 11; landing and flying titles 0.91x on 34.
- **Most likely to fail on:** theme. A video built on plane crashes needs care on a family channel, and the game has no landing targets of its own.

### 11. ragdoll-soccer-cup
- **Why the sources did well, and what carries over:** the two big results are a football channel playing as real players, and are struck. What is left is RoBros a little above normal and a game with about 44,000 playing. Across 10 channels the topic runs at about its channels' normal.
- **Source outlier:** `Z0leUP7IFaM` (RoBros, about 1.5x). Backing, struck as creator-specific: `h3zzasDPpFk` and `_Bx5ahPA3e4` (qerkz, about 8.5x and 7.7x).
- **His record:** 8 soccer videos at 1.0x (`-2IBCYf9vR8` 0.87x); team-against-team titles 1.28x on 63.
- **Most likely to fail on:** sport, one of his weaker areas, and thin proof. It was dropped in the first cut and brought back only because the game is large and eight friends fill a match.

### 12. anomaly-train (below the bar)
- **Why the source did well, and what carries over:** unknown. Caylus's video has many views but no multiple was collected for it, and anomaly games as a whole run at exactly their channels' normal (91 videos, 50 channels). Nothing carries but the format, a guess with a price for guessing wrong.
- **Source outlier:** `mepiJ40atKI` (Caylus). No proof videos.
- **His record:** none. Imposter titles 1.2x on 103; find-the and spot-the titles 1.01x on 6.
- **Most likely to fail on:** there being no wave at all. Also loud jumpscares, and an accusation is made by shooting a passenger.

### 13. street-view-hunt (below the bar)
- **Why the sources did well, and what carries over:** PrestonGamez's are tours of strange places and Rainbolt's is a skill nobody else has. Both are struck. What is left is small: Google Maps thumbnails get clicked (42 videos on 14 channels at about 1.2x).
- **Source outlier:** `EPp5_x95hCs` (PrestonGamez, about 3.3x). Backing: `M4I-joDtRqE` (3.9x), `h7GhT8Vj-BA` (rainbolttwo, 4.3x).
- **His record:** one video. First-to and race titles 0.83x on 25.
- **Most likely to fail on:** not being a game, and one creator's series being most of the proof. Street View shows real people, so faces and number plates need blurring.

## If only some of the 13 are used

- **Take one of `crash-gauntlet` and `plane-landing`, not both.** Same wave. The car one has the bigger game and the stronger outside lift.
- **Three Minecraft ideas lead the list** and the set already leads with a Minecraft rule video. `mc-trap-words` is a second "Minecraft, but" rule title; if that is one too many, it is the one to leave out.
- **`btd6-mod-off` is a second tower defence game** beside the Toilet Tower Defense idea already in the set. Different contest, same kind of game.
- **`ragdoll-soccer-cup` is a Roblox ragdoll game** in a week that has two ragdoll tabs of its own.
- **`anomaly-train` and `street-view-hunt` are below the bar on evidence** and are the first two to drop. `ragdoll-soccer-cup` is the third.
- Three cautions name other ideas in the set (`mc-trap-words`, `btd6-mod-off`, `plane-landing`). If the idea they point at is not in the final set, trim that sentence.

## Decisions

- **Old formats of his own are not "nostalgia for an older audience".** His September lucky block videos were watched by his present audience, so the lucky block idea stays.
- **An official tool counts as play-now.** The Bloons Mod Editor and WorldEdit both exist and are free. Voice mods written for one video do not, and were struck.
- **Player numbers link the game's Roblox page**, as the ideas already in the set do. The numbers themselves were read from Roblox's games API, which is the count that page shows.
- **Empty games are the subject of `dead-games-roulette` on purpose.** The rule against faded games is about one game carrying a video. Here no single game has to.
- **First tag for games that are not Roblox or Minecraft:** "PC game" for Bloons, "Browser game" for chess and Street View. `attrs.platform` is "Other game" for all three.
- **`players` for Bloons uses `{ "steam": 960090 }`**, on the pattern of the Roblox ones.
- **`attrs.format`:** `collection-hunt` for Stay the Night (hauling and hoarding), `other` for the anomaly train (a guessing game, no hidden player), `social-deduction` for the secret cheater.
- **Hooks are the idea's true ingredients**, including ones where his record is under his normal (TNT, cars, first-to). They were not chosen to flatter the estimate.
- **`proof` is empty on two ideas** (`btd6-mod-off`, `anomaly-train`) because nothing else in the saved data backed them. No filler was added.
- **Jupiter was dropped on theme in the first cut and restored** after Roblox's own listing was read: lowest maturity rating, a mission for one to four, and a large game. The caution says what to watch for.
- **In-game features come from each game's own description**, not from play. Every idea that depends on one says so in its caution.

## Rejected

Screened on YouTube and dropped:
- Suzy Says: widest result of the count, but one-player scare play-throughs, and 377 playing on Roblox.
- Hyper Realistic Ragdoll and the Roblox ragdoll wave: crash damage on bodies, rated above the lowest maturity level; ragdoll has its own tabs this week.
- Pool Loop: 26 channels, but 28 playing.
- Be a Natural Disaster: 23 channels, but 306 playing.
- Towers of Fortune (Pillars on Roblox): about 9,900 playing, nothing past 10,000 views; last-one-standing is already in the set. Lucky block pillars in Minecraft is a variant of idea 1, not its own idea.
- Throw An Egg Into Space, Barber Empire, Block PVP, Grow Wings, the driving test game: players but no videos past 10,000 views.
- Pour a Perfect Glass, Candy Elimination, Sling Sled, TROLL Hug Glass Bridge: no videos at all.
- Who is the Liar: the search returned an anime; one channel, and the game could not be identified.
- Chess with abilities, hand-and-brain chess: nothing past 10,000 views; replaced by four-player chess.
- Draw Your Cart, Draw the Other Half, Draw a Flag: his drawing titles run at 0.67x, and the two outliers are one channel.
- Minecraft prison escape with friends: nothing found, and his escape titles run at his normal.

Dropped on the saved data:
- 100 Miles Down the River: 44 videos on 41 channels, median well under normal. Common, not working.
- Don't Splash: he posted it on 2 November at 0.82x. Chained Don't Splash had 334 playing.
- Don't Stop Driving, Don't Brake: few videos, under normal.
- Survive Your Ideas: about 12,600 playing, but the same format as In This World, and 23 channels at a median of 0.86x.
- +1 Speed Keyboard Escape: one strong video, but he has played it, keyboard titles run under normal, and a collection race is already in the set.
- A Game About Digging A Hole Together: released on 4 December with 1,430 on Steam and no outlier yet; same wave as Drink the Ocean. Worth a look next week.
- Moon Sweepers, Eat the Ice Cream, Kill Every Bug, That Damn Grass, Every Last Grain: the Drink the Ocean format again; he posted the Roblox moon one on 8 November at 0.90x.
- One Block Horrors But Gun, 13 Days to Escape, Criminal Simulator, Roblox heists, GTA 6 in Roblox: under normal.
- untitled monkey game, escape obbies, manhunt and death swap, Fake a Player, Feed a Mosquito, Slinky Escape, Venom Evolution, Stop the Train: at normal, or old.
- Half Punch, Lifeguard Sim, Backseat Rally, Bro Vs Bro, Silent Killer Simulator, Skiing, Hide & Block: nothing above a few thousand views.
- Golf, kart racing, tag, prop hunt, parkour, tycoons, zombies, fishing, tanks, racing with handicaps: at or under normal on the panel and under his own normal.
- Dumpster Gang, Fart Together, No Asteroids, CRACK, Jackbox, Big Walk: at or under normal, or nothing yet.
- Strongest Battlegrounds, 99 Nights in the Forest, Dandy's World, Forsaken: at or under normal, or story-led.
- Throw Keys For Cars, Charge Your Phone With Potatoes, Find the Boxtens, price-ladder videos: formats already in the set.
- Feral Animal Survival, How To Fish, The Cabin Game, One Chunk survival: one channel or one friend group each.
- Pokemon and Cobblemon, Clash Royale: no outlier found.
- UHC: duplicates the shrinking-map idea. Murder Run: could not confirm the map still exists.

Dropped because the reason it worked does not carry over:
- Crew against crew (RoBros vs GOOBERS, RoBros vs Techy Crew): two channels' audiences meeting. A collab, not a format.
- The Mimic and prank videos on a named creator: a collab.
- Among Us collabs: a collab, and the game is already out of the set.
- NOOB vs PRO safest builds: it is Maizen, and scripted; the shape is also the crash idea's.
- "Minecraft, but" one-off rules (FibbWare, Zud, KohlPowered, Wisp-style packs): each needs a mod written for it.
- Hosting an admin event: needs owning the game or a deal with its owner.
- A 50,000-player Minecraft war: not something a crew can start.
- GeoGuessr as a quiz: the draw is one person's skill.
- Randomizer races: an older audience's game.
- Single-player sims and The Great Build guides: one-player or guide content.
- Other copies of the Jupiter game: only the biggest is used.

Dropped on theme or audience:
- Gilla: violent, and VR.
- GTA 5 ladder videos and GTA 6 heists: not for the main channel.
- Lethal Ape, Pinkie Promise, Fake Sick, Pranking My Teacher, Cheat During The Test: theme, or classroom games.
- Poppy Playtime Chapter 6, Terrible Lizards, My Grandpa Is Thirsty, Papa's Pizzeria escape: story or escape games for one player.
- VR hide and seek: VR, and hide and seek is already in the set.
