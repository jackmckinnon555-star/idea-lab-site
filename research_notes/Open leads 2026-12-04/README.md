# Open leads, 4 December 2026

The first use of the two new lists (`npm run week:risers`, `npm run week:idea-lab`) to write video
ideas for the SSundee page of the week of 30 Nov. Asked for by the owner on 4 Dec ("Yes, write
them"), after the lists were built the same day.

## The short version

The lists found **rising games, not proven video topics**. Twenty games were weighed. Three
became ideas, and all three are open bets: an estimate of about his normal with a wide range, and
thin backing that each card states. One idea was written and held back. Sixteen games were turned
down. Three more were left for Monday. Nothing found here is a strong pick, and the page says so.

## Written (in the set, marked new, under "more")

| Idea | Game | Estimate | What backs it | What does not |
|---|---|---|---|---|
| `sonic-pico-blame` | SONIC PICO PARK (Steam, out 12 Nov) | 1x (0.65 to 1.54) | Channels a search finds posting the new version run above their normal; he has two older videos on Pico Park | His own video on the old game ran a little under his normal at the time (0.85x); neither title hook has a record; the large channels we follow are about at their normal on it |
| `feral-grow-up-race` | FERAL Animal Survival (Roblox) | 1.01x (0.63 to 1.62) | Views on new videos about it are several times the month before; a few channels run well above their normal on it | Those channels post it again and again; the largest video anywhere is under 300K views; the one large general channel that tried it ran a little under its normal |
| `egg-space-one-throw` | Throw An Egg Into Space (Roblox) | 1x (0.65 to 1.54) | The game nearly doubled its players in two days; two "one throw" videos stand far above their channels' normal | Almost nobody has posted the game; its family (Throw Food For Animals) now runs a little under normal on the channels we follow (0.83x, 77 videos on 58 channels); it rides the same wave as the Snipe For Animals idea, so make one of the two |

## Held back

**Half Punch** (`half-punch-crowd`, whole in `held-out.json`). About 52,700 playing, and every
video on it is small: after a fresh search, 34 videos on 23 channels, the largest with 52,653
views at about half its channel's normal (bunhat), nothing past 100K. His own boxing videos run
under his normal (0.86x) and other channels' under theirs (0.64x). The estimate was 0.95x.

**The riser list makes it look stronger than that**, and will again on Monday: it prints "34 on
23 channels in 30 days, middle one at 7.09x its channel's normal". That middle is very small
channels, where a few thousand views is tens or hundreds of times normal (one guide with 29,429
views reads 271x). It does show people searching for the game. It does not show a channel of any
size getting a lift from it: the one that tried ran at half its normal.

The first draft looked better than this because its `own.match` was the word "boxing", so the
backing read boxing titles, not the game. Set to the game's own name, the case fell away.

It is **not** in `config/passed-games.json`, on purpose: it will show again on Monday's riser
list. Look again when a video on the game passes its channel's normal on a channel of real size.

## Turned down (all in `config/passed-games.json`)

For good, by a standing rule in `WEEKLY.md` (not his kind of video; the classroom games):

- Fake Sick!
- Cheat During The Test
- Finals Week

For 30 days:

- **Moon Sweepers**: a cleaning game; cleaning-game videos run under normal, and his own Roblox
  moon-cleaning video ran about his normal.
- **Lifeguard Sim**: no video anywhere; his job videos run under his normal.
- **Backseat Offroad**: the saved hook (blind driver, navigator) is not in the game. Its page
  describes an off-road sandbox with no timer and no race. Three vehicle ideas are already in.
- **Steal with Spider Arms**: the steal format is crowded; two steal ideas are already in.
- **Can You Pass A Driving Test?**: one very small video; the saved pitch is a roleplay.
- **Moo Who?**: its large video is from early September; almost nobody was playing on 1 Dec.
- **Baby Kings**: the one large video ran under its channel's normal.
- **Who's Cheating?**: a gambling theme.
- **Barber Empire**: videos run under their channels' normal.
- **Throw a Friend for Monsters**: same family as the egg idea; one is enough.
- **100 Miles Down the River**: 41 videos on 38 channels at 0.58x. Crowded and under normal.
- **Dummy Lab**: a ragdoll sandbox; the ragdoll tab is full.
- **Realistic Ragdoll MMA**: cheat showcases and small channels under their normal.

## Left open on purpose (look again on Monday)

- **Half Punch**: above.
- **Build Outdoor Houses!**: up 159% in a day, 17 days old, no video anywhere yet. Its page
  describes a solo, cosy grind, so it needs a contest invented for it and a reason to believe.
- **Draw My Avatar**: not read closely this time.
- **Meltdown Crew**: releases on 10 Dec. A pitch is banked. A candidate for the set of 7 Dec.

## Corrections to what was said earlier the same day

- **Fake Sick! was named as a strong lead. It is ruled out** by a standing rule, and so are the
  classroom games. The lists do not know the rules: check them before naming a lead.
- "Half Punch: 4 videos on 4 channels at 2.55x" overstated it. Those were very small channels and
  cheat showcases, read before the fresh search.
- "FERAL: 6 videos on 4 channels at 1.4x" was read before the fresh search. After it: 58 videos on
  15 channels, a middle multiple of 1.26, and one channel (AndyBlox) holding about a quarter of
  the views.

## Lessons (also in `WEEKLY.md`, step 1)

1. A game large on Roblox can have no video doing well. Read the game's own videos before writing.
2. `own.match` is the game's name. A wider word tests the wrong thing.
3. A saved pitch can describe a game that is not what its page describes (Backseat Offroad). Read
   the page.
4. `{m:ID}` on his own older video is what it did against his normal at the time. A video with
   millions of views can still read under 1x, and the card has to say what the number says.
5. Whether a game allows private servers could not be read from its page data (the field came
   back false for every game, including one whose page mentions them). Cautions say "check in play".

## What was read

- Game page data for six games in two requests (`game-pages.json`): Half Punch, FERAL, Throw An
  Egg Into Space, Backseat Offroad, Build Outdoor Houses!, SONIC PICO PARK.
- Four new YouTube search questions (197 saved in all for the day), the channel feeds of the
  channels they found, and player counts for 29 games. Nothing was refused.
- Everything else came from data already saved.
