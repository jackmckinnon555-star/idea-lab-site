# Daily report: design

Status: draft for the owner's approval, 2026-12-14. Reviewed by a builder check and a skeptic read; calls made from those reviews are marked "(our call)".
House rules here are stated plainly, with no attribution (see the project's private-notes rule).

## Intent

The Idea Lab site stops being a weekly set of 60 scored ideas and becomes a short daily report of what is taking off right now, and what we could make from it.

The reader skims, decides in a minute or two, and is quick to dismiss anything weak. So the report must hold nothing weak: few items, each with proof that can be checked at a glance, one verdict line saying what to make, and nothing to decode. An empty section is better than a filler item.

The working method the report serves: spot a new game, meme or character that is taking off, pair it with a format that has already worked, and be first to market with it.

## What the report covers

Four "what's taking off" sections. Each card carries its own pitch.

1. **Roblox games taking off on YouTube.** A new or newly rising Roblox game where several channels each beat their own normal on it.
2. **Roblox Short concepts.** A Short format that beat its channel's normal and could be reused on our channels, such as "I turned every animal in [game] into candy". Needs a ViewStats Shorts sweep (new).
3. **Trends to build around.** Characters, memes and subcultures (past examples: Huss Huss, the Jupiter Incident, brainrot, Skibidi).
4. **Other games taking off.** New games popping outside Roblox (past examples: Untangle the Internet, Meccha Chameleon).

Pitches go to three audiences, each tagged on the pitch line:
- SSundee videos (tagged "Plus" when it suits SSundee Plus better),
- All Out games (an original game of our own, built on the trend),
- All Out YouTube channel videos (prior art: the Snipe a Dino videos).

Pitches appear once, on their source card. There is no separate pitch block (our call: nothing shown twice).

## Goals

- Every item is something we can act on today: SSundee can play it now, we can build it on All Out, or the All Out channel can make it.
- Every card says why it is for us in one verdict line, for example "Build it: nothing like it on All Out yet", or "Video: he can play it today, 4 channels in so far".
- Proof is the actual videos behind it, each badge reading "3.2x their normal". A one-line legend sits at the top of the page: "3.2x their normal = 3.2 times that channel's usual views."
- A card face reads in about five seconds: section label, headline, "Found <date> · day <n>", proof strip, verdict line, pitch line. Around 25 words of text at most.
- The four sections would have caught the past examples if they were taking off that day, and refuse the kinds of cards already rejected (see Acceptance).

## Non-goals

- No schedule. A report is made when the owner asks for one in a session, expected daily. The old scheduled weekly task is off (14 Dec 2026) and is to be deleted.
- No 20-per-section target, no projections, ranges, percentages, plays-a-day, "proven kind" tags or model scores on the page. Numbers still decide what makes the cut, behind the scenes.
- No change to the deploy, the lock, or the forwarding of the old summarized site. The `summary` and `summary_first` switches in `config.json` are not changed.

## Anti-goals (it fails even if it works)

- A list that feels like ViewStats, with the sorting left to the reader.
- Any card about something we cannot act on: trailers, update announcements, official publisher channels, mods of niche games, tutorials, guides and codes videos ("how to rob the bank in GTA 6"), news, reviews.
- Established games riding an update (Mario Kart World's Knockout Tour, Bee Swarm Simulator, Bloons TD 6) shown as "taking off", or any All Out game pitched as someone else's game.
- A wall of text, on the face or behind the tap. No "every few seconds / inside a minute / one more go" style loop text.
- A pitch that is the source title with one word swapped. Each pitch shows its own twist.
- Anything faded, or already made by SSundee or the All Out channel, shown as new.

## House rules carried over

ViewStats first. No GTA on the main channel or the All Out games; on Plus at most one GTA idea, only with 3+ outliers. Nothing satanic or hellish in any SSundee idea. Plain voice, no AI tells. Every number links to its source. Video ideas can be done by getting on the game and playing.

Sections 1, 2 and 4 use ViewStats evidence only (our call). Only section 3 may rest on other sources, because memes often rise off YouTube first; such a card carries the line "Not aligned with evidence from ViewStats: " in its tap view, and a small "Outside ViewStats" tag on the face.

## Rules for each item

- **"Beats their normal"** means an outlier score of 2x or more (our call; the sweeps' floor).
- **Newness gate (sections 1 and 4).** The game was released or first appeared in our sweeps within the last 90 days, or its player count has risen sharply over the last 30 days (a real re-rise, not an update bump). A long-running game or franchise riding an update is out. A hand-kept "not new" list in `config/` catches what the test misses (our call; tune on the replay).
- **Multiple proof.**
  - Section 1: 3 or more different channels beating their normal on it within the window. Cards are ordered by how many channels.
  - Section 2: the same format in 2 or more Shorts, or one Short at 5x or more.
  - Section 3: 2 or more outlier videos, or a sourced rise elsewhere, flagged.
  - Section 4: 2 or more channels, or one video at 5x or more backed by a sourced rise in players or followers (Steam, Twitch). Outside games rarely gather several YouTube outliers in their first days.
- **Still rising.** Long videos: outliers posted in the last 5 days. Shorts: the last 3 days (our call; very young multiples are unreliable on long videos). If none, it drops.
- **Exclusion filter.** Trailers, announcements, official publisher channels, mods, tutorials, guides, codes videos, news and reviews are removed before curation, by title words, channel type and a read of the title. Music videos are kept for section 3 only. Each report's removed list is saved in the research notes.
- **Actionability check.** Each item passes one of: SSundee can play it today; we can build an original game on it in All Out; the All Out channel can make it. Otherwise it is out.
- **First-to-market check.** Each card says "N channels have posted on it" (from a YouTube search for the subject in the window, not just the outliers). For game pitches, the existing All Out catalogue pull and a Roblox search confirm nothing like it exists yet; if one does, the verdict line says so or the pitch is cut.
- **"Not for us" list.** A kept list of kinds the team has rejected (seeded with: established-game update cards, publisher trailers, mobile-ad puzzle games). Items matching it never appear. The owner adds to it when a card is rejected.

## Proven formats

A format bank, kept in `data/`, holds formats that have worked, each with its proof videos:
- SSundee's own outlier videos (from his back catalogue),
- the All Out channel's best uploads, including the Snipe a Dino videos,
- recurring formats from the Shorts and long sweeps.

A format is a pattern with slots ("I turned every [X] in [game] into [Y]", "Last one standing on [hazard] wins"). Claude groups titles into formats by reading them, the way Outlier Trends groups concepts, and the bank records which videos match. Each pitch names one format from the bank and links its proof. A pitch with no proven format is not made.

## Carry-over

- Each card shows "Found <d Mon> · day <n>" or "New today". The day count, and the 10 and 14 day limits, run from the first report that held the item, never from when its videos were posted.
- It drops on the first report where it is no longer rising, whatever its age.
- 10 days is the normal ceiling. Days 11 to 14 only when it is still rising.
- Past 14 days only with new outliers in the rising window, several channels still beating their normal, and a one-line reason on the card. It is re-judged every report.
- When SSundee or the All Out channel posts on it, it leaves and moves to a short "Already made" line at the foot.
- If the source item drops, its pitches drop.

## The page

```
Idea Lab                                   Wed 16 Dec        Past reports
3.2x their normal = 3.2 times that channel's usual views

ROBLOX GAMES TAKING OFF
 DONT SLIP · found 9 Dec · day 8 · 9 channels have posted on it
 [3.2x their normal] [2.6x] [2.1x] [2.0x]
 Build it: nothing like it on All Out yet
 All Out game: Wall Walkers, last one on the pool walls wins

ROBLOX SHORT CONCEPTS
 "I turned every animal into [thing]" · new today · 3 Shorts
 [5.1x their normal] [3.4x] [2.2x]
 Video: fits his Steal-a-X run
 SSundee: (pitch with its own twist)

TRENDS TO BUILD AROUND
 Nothing new worth chasing today.

OTHER GAMES TAKING OFF
 ...

Already made: ...
```

- The front page is the newest report. The report is the page served at the site's front, and at `/summary` (the address the team already uses).
- The tap view is fixed to five parts: the proof videos (up to 6), why now (one line), the proven format with its proof (one line and links), the pitch (title and one line), carry history (one line). Nothing else.
- "Past reports" lists each daily report, newest first, with a one-line headline of the day's best find.
- The three old weekly sets leave the list and all navigation. Their pages stay at their old addresses, with their Summary and In-Depth views as they are, so links already sent keep working. The Research archive and one-off tabs leave the main navigation (our call); their pages stay up.

## How it gets built (owner-decided)

- Built inside this site, not as a new site and not in Outlier Trends.
- The report replaces the weekly set as what the site shows.
- The report's code is kept separate from the weekly-set code inside the site, so the old parts can be removed later.

## Making a report

On the owner's request, in a session:
1. A fresh long-video sweep and a fresh Shorts sweep, run in the signed-in browser pane (about 15 to 30 minutes each). Whether an item is rising today is judged only on the fresh sweeps. Earlier sweeps and pulls may be used where relevant: the format bank, "rising since" dates, how a game or format did before, and proof that a wave is building. If ViewStats is signed out, the owner is asked to sign in.
2. Exclusion filter, then the gates, then curation, then pitches against the format bank.
3. Checks, then a skeptic cold read of the built page, fixes.
4. Deploy (`npm run deploy -- --prod`, which checks a preview and the live address itself), then the owner is told plainly it is live and asked to look. The owner sends it to the team.

## Data sources

- ViewStats Outliers, long videos (existing collector in `D:\Claude\outlier-trends`).
- ViewStats Outliers, Shorts (same collector, `isShort=true`; window, view floor and keywords left to the builder).
- Existing pulls in this site: his uploads, the All Out channel's uploads, the All Out catalogue, Roblox charts, player counts, YouTube search, Steam, Twitch.
- Section 3 only, beyond YouTube: Google Trends and similar public sources, flagged.

## Acceptance

- **Replay, positive.** Over the 2026-12-14 sweeps (`-ssundee`, `-month`, `-topics`) and 2026-12-02: DONT SLIP appears in section 1 if it clears 3 channels; the Jupiter Incident in section 3. Untangle the Internet and Meccha Chameleon appear in section 4 only if their evidence clears the section 4 rule; the replay reports what it found either way. Steal an Egg is not required (most of its outliers are codes and update videos, which the filter removes).
- **Replay, negative.** These never appear: Mario Kart World (Knockout Tour), Bee Swarm Simulator, Bloons TD 6, the mobile-ad puzzle games, any publisher trailer, any GTA guide.
- **Shorts.** The first Shorts sweep is checked by hand for "turn every X into Y" style formats, and section 2 shows at least the clear ones.
- **Cold read.** A fresh reader, told the reader is a skeptic and shown the four rejected card kinds, reads the built page and lists everything they would pick at. Each finding is fixed or cut before the report goes live.
- **Mechanical.** Tests, the link check and the deploy checks pass. New checks enforce: the proof minimums, the newness gate, the exclusion and "not for us" lists, the carry ages, badge wording, the word caps on face and tap view, and that a date's weekday is right.

## Left to the builder

- Shorts sweep settings, within ViewStats-first.
- How the exclusion filter and the newness test are built, as long as removals are kept for review.
- The data shape of a report and of the format bank, and where they are stored.
- How "Already made" is detected (the existing upload pulls).

