# Brief 4 for the idea writers, 14 Dec 2026 (reach 20 per section)

Read BRIEF.md, BRIEF-2.md and BRIEF-3.md in this folder and follow them, with this change. These rules win
where they differ.

The owner: "keep going until we have 20. If you are not able to find credible ideas via ViewStats, you
can further analyze other sites, but ViewStats is just the top dog in terms of credibility and should be
treated as such."

**Sources, most credible first.** Use the first one that has something on the game, and say on the card
which it was.
1. ViewStats outliers (`vs30-snapshot/rows.json` here, the full month in
   `D:\Claude\outlier-trends\data\2026-12-14-month\rows.json`, the 7-day sweep, the topics check): cite
   two or more with `{v:ID}, {m:ID} its channel's normal on ViewStats`. Always look here first.
2. Our dated YouTube searches (`data/pulls/*/searches.json`: each saved question lists videos with id,
   title, channel, views and upload day). Cite their videos with `{v:ID}` (views only; there is no
   outlier score). Two or more channels in the last 30 days.
3. Roblox's own numbers: the chart reads (`data/pulls/*/roblox-charts.json`, `data/radar/*-risers.json`),
   our daily player log (`data/players-log/`), and Roblox's public games API for a count now (a link
   around the number).
4. Steam: the store page and its current-players API (a link around the number).
5. News, trackers and wikis: only to confirm a fact (a date, what the game is), never as the proof.
When the case rests on 2 to 4, say in one plain line that ViewStats shows no outlier on it yet.

**Still rising** (BRIEF-3) applies whatever the source: recent videos, players level or up. An idea that
came out earlier today only for having no ViewStats outlier may come back on a credible other source;
one that came out for fading, for its theme, for its audience, for being on All Out already, or for a
downswing may not. The list of what came out and why is in `downswing-review.md`, the `*.removed.json`
files and the left_out / already / dropped lists of `sets/drafts/2026-12-14.json`.

Write only your two output files. Reply with each idea's id, title, which source backs it, and its
direction.

**Flag it on the card** (owner, 14 Dec 2026: "it should be noted if the idea was not aligned with
viewstats", corrected to "aligned with evidence from view stats"). Every idea that does not cite two or more ViewStats outliers starts its `caution` with
exactly: `Not aligned with evidence from ViewStats: ` followed by what it rests on instead, in a few words (for
example "Not aligned with evidence from ViewStats: it shows no outlier on this game; the case is our YouTube searches
and the game's player count."). An idea that does cite them never carries that line.
