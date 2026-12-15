# Ragdoll Videos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Ragdoll Shorts tab with a Ragdoll videos tab: eight full-length video ideas for Ragdoll Lab, each a count that climbs, each backed by research on full-length videos, and each built to sell the game.

**Architecture:** The tab becomes a `spotlight` section (`ragdoll-videos`) with a new optional `showcase` block that names the game and its toys. A new module, `lib/showcase.mjs`, refuses an idea that does not sell the game (name in a title, the game named in the opening, at least two of the game's real toys, a closing line that sends the viewer to play). Each idea keeps the count ladder the Shorts ideas had, drawn on the ordinary idea card. The old tab's address is sent on to the new one.

**Tech Stack:** Node 24 ESM, no framework, one dependency (`marked`). Tests are `node:test` (`npm test`, 166 passing before this plan). YouTube is read through the project's own paced tools and `py -m yt_dlp` (2026.06.09).

**Spec:** There is no separate design document. The spec is the owner's request and answers, quoted in "What was asked" below. Decisions marked "ours" are this plan's interpretation, not the owner's words.

---

## What was asked

The owner's request, 3 Dec 2026: "Look at the two idea prompts (Summarized and full idea lab). Please optimize ragdoll shorts then combine the two". Corrected straight after: "Ragdoll videos not shorts".

Their answers to three questions:

| Question | Answer |
|---|---|
| What happens to the Ragdoll tab? | "Videos only" (the eight Shorts ideas come off the site) |
| What does "optimize" mean here? | "Stronger ideas and proof" and "Sell the game" |
| How are the two sites combined? | Covered by the second plan, `2026-12-03-one-site-two-views.md` |

The format the ideas follow was set when the tab was first asked for: a count that climbs (1, then 10, then 1,000), borrowing from creators outside gaming where that helps. Crushing 1, then 10, then 1,000 is already planned, so it is not pitched again.

Decisions that are ours:

- The tab is a `spotlight` section, because that kind already has an overview (what it is, what is being posted, lessons) and ideas with estimates.
- "Sell the game" is checked by code, not left to the writer: see Task 2.
- "Stronger proof" means three things were skipped last time and are done here: searches for full-length ragdoll videos, a look at the frames of the lead videos, and a list of what Ragdoll Lab really has.
- The `shorts` section kind, its code and its tests stay. Only this week's Shorts section is removed, and a copy is kept in `research_notes/`.

## Global Constraints

- **No git.** `D:\Claude\idea-lab-site` is not a git repository. There are no commit steps. A code task is done when `npm test` is green.
- **Git Bash commands start with** `cd "D:/Claude/idea-lab-site"`. `node --test` takes no folder argument on Node 24: use `npm test`.
- **Never use a Bash heredoc to write or patch a file** (it halves backslashes). Use the Write and Edit tools.
- **Other sessions may edit this project.** Re-read a file before editing it.
- **One YouTube-reading tool at a time.** Stop if YouTube refuses three requests in a row and report it. yt-dlp: never `--cookies-from-browser`; stay far under 300 extractions an hour; never restart a pull that is working.
- **Never fetch `allout.game`** for this work. Never call `/users/*` or `allout.game/api/*`. A 403 from any site means stop: do not retry or work around it. Never delete a STOP file.
- **Inputs are read-only:** `D:\Claude\ssundee-idea-lab`, `outlier-trends`, `reports`, `research_notes` (the workspace one), `allout-genres`. This project's own `research_notes\` is where notes go. Nothing goes under `research\` (that folder is published).
- **Numbers are never typed.** Use the tokens: `{v:ID}`, `{m:ID}`, `{f:id}`, `{ao:GAME_ID}`, `{pop:ID}`, `{s:ID}`, `{n:trait}`.
- **House rules for every idea:** a contest between friends with a winner, playable today, family-friendly, slapstick only (no blood, pain or gore), nothing hell or occult, no roleplay or story, no two ideas the same format, original.
- **Never put on the site, in a set, in tool output or in a project doc:** a note about who can open the site; anyone's private notes, name, role or reasons; a quote from a team chat.
- **Never print or record the site password** (`.site-pin`). Never change `site.locked`. Keys are typed by the owner at `tools\set-key.cmd`: never ask for one in chat.
- **Deploy only through `npm run deploy`.** Never a `netlify` command by hand, never `--setup` or `--rename`.
- **`npm run week:confirm` only when the owner says, in their own words, that they looked and it is right.**
- **This is not Roblox game work,** so the LihFolk vault steps do not apply.

## Review Focus

Give these extra attention in review, because they are the likeliest places for a quiet mistake:

1. **Toy names.** `sells.toys` is matched to the toy list whatever the capitals or stray spaces. A typo must be named, not silently accepted.
2. **Counts such as "1K", "$1M", "1,000" and "100%".** `rungCount` must read each as its real number, and must not read "10 Minutes" as ten million.
3. **A Short as a lead.** A video idea must borrow from a full-length video. The check reads `lead.short` on the compiled idea.
4. **The old address.** `/week/2026-11-30/ragdoll-shorts/` and any address under it must land on the new tab.
5. **An empty toy list.** A showcase with no toys gives one clear message and does not crash.
6. **Unchecked toys.** A do-first idea may only use toys checked in the game. Any idea using an unchecked toy must carry a caution.

---

## File map

| File | Change | What it is for |
|---|---|---|
| `lib/shorts.mjs` | modify | `rungCount`: reads "1K" and "$1M"; neutral ladder wording |
| `lib/showcase.mjs` | create | the "sell the game" rules for a showcase section |
| `lib/set.mjs` | modify | calls the showcase rules; `was` and `movedSections` |
| `lib/render.mjs` | modify | ladder and "how it sells the game" on the idea card; showcase headings |
| `site/style.css` | modify | styles for the two new blocks |
| `tools/build.mjs` | modify | writes `dist/_redirects` for a renamed section |
| `test/shorts.test.mjs` | modify | tests for `rungCount` |
| `test/showcase.test.mjs` | create | tests for the showcase rules, `was`, and the card blocks |
| `research_notes/Ragdoll videos 2026-12-03/` | create | toys, searches, frames, the removed Shorts section |
| `sets/drafts/2026-11-30.json` | modify | the new section replaces the old one |
| `WEEKLY.md`, `README.md` | modify | the new fields, written down |

---

### Task 1: Counts like "1K" and "$1M" read as their real numbers

**Files:**
- Modify: `lib/shorts.mjs` (`ladderProblems`, lines 44 to 65)
- Test: `test/shorts.test.mjs`

**Interfaces:**
- Consumes: nothing new.
- Produces: `rungCount(text) -> number | null`, exported from `lib/shorts.mjs`. `ladderProblems(idea)` keeps its signature. Task 2 calls `ladderProblems`.

- [ ] **Step 1: Write the failing tests**

Add to the import line at the top of `test/shorts.test.mjs`: `rungCount` (so it reads `import { angleRow, ladderProblems, rungCount, shortRow, shownNumber, shownViews } from '../lib/shorts.mjs';`).

Add these tests after the test named `a ladder that reads as hurt or gore is refused: slapstick only`:

```js
test('a rung\'s count is read as its real number', () => {
  assert.equal(rungCount('1'), 1);
  assert.equal(rungCount('1,000'), 1000);
  assert.equal(rungCount('1K'), 1000);
  assert.equal(rungCount('1.5k'), 1500);
  assert.equal(rungCount('$1M'), 1000000);
  assert.equal(rungCount('$1 Million'), 1000000);
  assert.equal(rungCount('1 billion'), 1000000000);
  assert.equal(rungCount('100%'), 100);
  assert.equal(rungCount('1st'), 1);
  assert.equal(rungCount('10 Minutes'), 10);        // "M" here starts a word: it is not millions
  assert.equal(rungCount('Small'), null);            // a size or a name has no count
  assert.equal(rungCount(''), null);
});

test('a ladder written with K and M climbs, and one that only looks as if it climbs is refused', () => {
  const rungs = (...ns) => ns.map((n, k) => ({ n, text: `step ${k + 1}` }));
  assert.deepEqual(ladderProblems(idea({ ladder: rungs('1', '1K', '1M') })), []);
  assert.deepEqual(ladderProblems(idea({ ladder: rungs('$1', '$1,000', '$1M') })), []);
  // 900 then 1K then 2K climbs; 1K then 900 does not.
  assert.deepEqual(ladderProblems(idea({ ladder: rungs('900', '1K', '2K') })), []);
  assert.ok(ladderProblems(idea({ ladder: rungs('1K', '900', '2K') })).some((p) => /do not grow/.test(p)));
});
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. The message names `rungCount` as not exported from `../lib/shorts.mjs`.

- [ ] **Step 3: Write the code**

In `lib/shorts.mjs`, add above `export const MIN_RUNGS = 3;`:

```js
/**
 * A rung's count as a number: "1" is 1, "1,000" and "1K" are 1000, "$1M" is 1000000, "100%" is 100.
 * Null when the rung has no number in it (a size, a name). A letter only multiplies when it ends the
 * word: "10 Minutes" is 10.
 */
export function rungCount(text) {
  const m = /(\d[\d,]*(?:\.\d+)?)(?:\s*(thousand|million|billion|[kmb])(?![a-z]))?/i.exec(String(text ?? ''));
  if (!m) return null;
  const value = Number(m[1].replace(/,/g, ''));
  const unit = String(m[2] || '').toLowerCase();
  const mult = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, billion: 1e9 }[unit] || 1;
  return Number.isFinite(value) ? value * mult : null;
}
```

In `ladderProblems`, replace these two lines:

```js
    const value = Number(String(r.n).replace(/[^\d.]/g, ''));
    counts.push(Number.isFinite(value) && /\d/.test(r.n) ? value : null);
```

with:

```js
    counts.push(rungCount(r.n));
```

In the same function, replace the first message so it reads right for a video idea as well as a Short:

```js
  if (!Array.isArray(rungs) || rungs.length < MIN_RUNGS) return [`needs a ladder of at least ${MIN_RUNGS} rungs (each { n, text })`];
```

Update the two comments above `ladderProblems` that say "a Shorts idea": change "What is wrong with a Shorts idea's ladder" to "What is wrong with an idea's ladder".

- [ ] **Step 4: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, 168 tests. The older test that matches `/at least 3 rungs/` still passes.

---

### Task 2: The "sell the game" rules

**Files:**
- Create: `lib/showcase.mjs`
- Create: `test/showcase.test.mjs`

**Interfaces:**
- Consumes: `ladderProblems(idea)` from `lib/shorts.mjs` (Task 1); `bannedTheme(text)` from `lib/themes.mjs` (returns the theme's name, or a falsy value).
- Produces: `showcaseToys(section) -> [{ name, confirmed }]`, `showcaseProblems(section) -> string[]`, `MIN_TOYS = 2`, `MAX_PLAY_IT = 110`. Task 3 calls `showcaseProblems`. Task 4 reads `section.showcase.game` and `idea.sells`.

The data shape the rules read:

```json
{
  "id": "ragdoll-videos",
  "kind": "spotlight",
  "showcase": { "game": "Ragdoll Lab", "ao": "6b0c7b8c2745d86e702bf363", "toys": "The toys" },
  "overview": { "whats_new": [ { "group": "The toys", "title": "Fan", "text": "...", "source": "https://...", "confirmed": true } ] },
  "ideas": [ { "game": "Ragdoll Lab", "ladder": [ { "n": "1", "text": "..." } ], "payoff": "...", "sells": { "toys": ["Fan", "Trampoline"], "play_it": "..." } } ]
}
```

`showcase.toys` names the `overview.whats_new` group whose items are the game's toys. On a toy, `confirmed: true` means it was checked in the game itself.

- [ ] **Step 1: Write the failing tests**

Create `test/showcase.test.mjs`:

```js
// A showcase: a spotlight about one of our own games. Every idea on it has to sell the game: the
// game's name in a title and in the opening, its real toys on screen, and a last line that sends the
// viewer to play. Added 3 Dec 2026 with the Ragdoll videos tab.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PLAY_IT, showcaseProblems, showcaseToys } from '../lib/showcase.mjs';

const toy = (title, confirmed = true) => ({ group: 'The toys', title, text: 'What it does.', source: 'https://example.com/toy', confirmed });
const idea = (over = {}) => ({
  id: 'rv-fan', priority: 'more', game: 'Ragdoll Lab', family_friendly: true,
  title: '1 Fan vs 1,000 Fans in Ragdoll Lab', alt_titles: ['The Fan Got Out Of Hand'],
  beats: ['Open in Ragdoll Lab: one fan, one dummy each.', 'Ten fans. The floor is a trampoline now.', 'A wall of fans. Last dummy on the platform wins.'],
  ladder: [{ n: '1', text: 'One fan. The dummy leans.' }, { n: '10', text: 'Ten fans. He slides.' }, { n: '1,000', text: 'A wall of fans. He leaves the map.' }],
  payoff: 'The winner stands alone in an empty lab.',
  sells: { toys: ['Fan', 'Trampoline'], play_it: 'Ragdoll Lab is free on All Out: go and beat our score.' },
  lead: { video_id: 'aaaaaaaaaaa', short: false },
  ...over,
});
const section = (ideas = [idea()], over = {}) => ({
  id: 'ragdoll-videos', kind: 'spotlight',
  showcase: { game: 'Ragdoll Lab', ao: '6b0c7b8c2745d86e702bf363', toys: 'The toys' },
  overview: { what: 'A lab.', whats_new: [toy('Fan'), toy('Trampoline'), toy('Cannon', false), { group: 'Updates', title: 'New map', text: 'x', source: 'https://example.com/u', confirmed: true }] },
  ideas, ...over,
});
const has = (problems, re) => problems.some((p) => re.test(p));

test('the toy list is the named group of the overview, and nothing else', () => {
  assert.deepEqual(showcaseToys(section()), [{ name: 'Fan', confirmed: true }, { name: 'Trampoline', confirmed: true }, { name: 'Cannon', confirmed: false }]);
  assert.deepEqual(showcaseToys({ id: 'x' }), []);
});

test('an idea that sells the game passes', () => {
  assert.deepEqual(showcaseProblems(section()), []);
});

test('a section that is not a showcase is left alone', () => {
  assert.deepEqual(showcaseProblems({ id: 'fortnite-infinite', kind: 'spotlight', ideas: [{ id: 'a' }] }), []);
});

test('a showcase with no toys says so once and does not crash', () => {
  const none = showcaseProblems(section([idea()], { overview: { what: 'A lab.', whats_new: [] } }));
  assert.equal(none.length, 1);
  assert.match(none[0], /lists the game's toys/);
  assert.equal(showcaseProblems(section([idea()], { overview: undefined })).length, 1);
});

test('a showcase names its game and gives its All Out id', () => {
  assert.ok(has(showcaseProblems(section([idea()], { showcase: { game: '', ao: '6b0c7b8c2745d86e702bf363', toys: 'The toys' } })), /names its game/));
  assert.ok(has(showcaseProblems(section([idea()], { showcase: { game: 'Ragdoll Lab', ao: 'nope', toys: 'The toys' } })), /All Out id/));
});

test('toy names match whatever the capitals, and a toy that is not on the list is named', () => {
  assert.deepEqual(showcaseProblems(section([idea({ sells: { toys: ['fan', ' TRAMPOLINE '], play_it: 'Play Ragdoll Lab on All Out.' } })])), []);
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampolene'], play_it: 'Play Ragdoll Lab on All Out.' } })])), /"Trampolene" is not on the game's toy list/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan'], play_it: 'Play Ragdoll Lab on All Out.' } })])), /fewer than 2 of the game's toys/));
});

test('the game is named in a title, in the opening and in the closing line', () => {
  // The main title may leave the name out when another title carries it.
  assert.deepEqual(showcaseProblems(section([idea({ title: '1 Fan vs 1,000 Fans', alt_titles: ['RAGDOLL LAB: 1,000 Fans'] })])), []);
  assert.ok(has(showcaseProblems(section([idea({ title: '1 Fan vs 1,000 Fans', alt_titles: ['Too Many Fans'] })])), /no title names Ragdoll Lab/));
  assert.ok(has(showcaseProblems(section([idea({ beats: ['One fan, one dummy.', 'Ten fans.', 'A wall of fans.'] })])), /first beat does not name Ragdoll Lab/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampoline'], play_it: '' } })])), /no closing line/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampoline'], play_it: 'Go and beat our score.' } })])), /closing line does not name Ragdoll Lab/));
  assert.ok(has(showcaseProblems(section([idea({ sells: { toys: ['Fan', 'Trampoline'], play_it: `Ragdoll Lab ${'x'.repeat(MAX_PLAY_IT)}` } })])), /closing line is \d+ characters/));
});

test('a do-first idea uses only toys checked in the game, and any idea on an unchecked toy carries a caution', () => {
  const cannon = { toys: ['Fan', 'Cannon'], play_it: 'Play Ragdoll Lab on All Out.' };
  assert.ok(has(showcaseProblems(section([idea({ priority: 'first', sells: cannon, caution: 'Check the cannon is in the game.' })])), /do-first idea uses "Cannon", which has not been checked/));
  assert.ok(has(showcaseProblems(section([idea({ sells: cannon })])), /uses "Cannon", which has not been checked in the game, and has no caution/));
  assert.ok(!has(showcaseProblems(section([idea({ sells: cannon, caution: 'Check the cannon is in the game.' })])), /Cannon/));
});

test('a video idea borrows from a full-length video, plays in the game, is family-friendly and climbs', () => {
  assert.ok(has(showcaseProblems(section([idea({ lead: { video_id: 'aaaaaaaaaaa', short: true } })])), /lead is a Short/));
  // A Short is known by its flag, by a /shorts/ address, or by running a minute or less.
  assert.ok(has(showcaseProblems(section([idea({ lead: { video_id: 'aaaaaaaaaaa', url: 'https://www.youtube.com/shorts/aaaaaaaaaaa' } })])), /lead is a Short/));
  assert.ok(has(showcaseProblems(section([idea({ lead: { video_id: 'aaaaaaaaaaa', duration_sec: 41 } })])), /lead is a Short/));
  assert.ok(!has(showcaseProblems(section([idea({ lead: { video_id: 'aaaaaaaaaaa', url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', duration_sec: 1260 } })])), /lead is a Short/));
  assert.ok(has(showcaseProblems(section([idea({ game: 'Roblox' })])), /is played in Ragdoll Lab/));
  assert.ok(has(showcaseProblems(section([idea({ family_friendly: false })])), /family-friendly/));
  assert.ok(has(showcaseProblems(section([idea({ ladder: [{ n: '1', text: 'a' }, { n: '10', text: 'b' }] })])), /at least 3 rungs/));
  assert.ok(has(showcaseProblems(section([idea({ payoff: 'Blood everywhere.' })])), /hurt or gore/));
});

test('between them the ideas show the game\'s checked toys, not the same two every time', () => {
  const three = [idea(), idea({ id: 'rv-b' }), idea({ id: 'rv-c' })];
  const wide = { what: 'A lab.', whats_new: [toy('Fan'), toy('Trampoline'), toy('Press')] };
  assert.ok(has(showcaseProblems(section(three, { overview: wide })), /use 2 of the game's 3 checked toys/));
  const spread = [idea(), idea({ id: 'rv-b', sells: { toys: ['Press', 'Fan'], play_it: 'Play Ragdoll Lab on All Out.' } }), idea({ id: 'rv-c' })];
  assert.ok(!has(showcaseProblems(section(spread, { overview: wide })), /checked toys/));
});
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. `test/showcase.test.mjs` cannot find `../lib/showcase.mjs`.

- [ ] **Step 3: Write the code**

Create `lib/showcase.mjs`:

```js
// A showcase: a spotlight whose subject is one of our own games. Each idea on it is a video that
// also sells the game: the game's name is in a title and in the opening, its toys are on screen, and
// the last line tells the viewer they can play it. The toys are listed once, on the section, and an
// idea may only use those: a video cannot promise something the game does not have.
import { ladderProblems } from './shorts.mjs';
import { bannedTheme } from './themes.mjs';

export const MIN_TOYS = 2;
export const MAX_PLAY_IT = 110;
const AO_ID = /^[0-9a-f]{24}$/;
const norm = (s) => String(s ?? '').trim().toLowerCase();
// A Short, however the collected video says so: its own flag, a /shorts/ address, or a length of a minute or less.
const isShort = (v) => Boolean(v && typeof v === 'object' && (v.short === true || /\/shorts\//.test(`${v.url || ''} ${v.source || ''}`) || (v.duration_sec > 0 && v.duration_sec <= 60)));

/** The game's toys: the overview's news items in the group the showcase names. `confirmed` means checked in the game. */
export function showcaseToys(section) {
  const group = norm(section?.showcase?.toys);
  if (!group) return [];
  return (section.overview?.whats_new || []).filter((w) => w && norm(w.group) === group && w.title).map((w) => ({ name: String(w.title).trim(), confirmed: w.confirmed === true }));
}

/** What is wrong with a showcase section. Empty means every idea sells the game with toys the game has. */
export function showcaseProblems(section) {
  const out = [];
  const s = section?.showcase;
  if (!s || typeof s !== 'object') return out;
  const id = section.id;
  const game = typeof s.game === 'string' ? s.game.trim() : '';
  if (!game) out.push(`${id}: a showcase names its game (showcase.game)`);
  if (!AO_ID.test(s.ao || '')) out.push(`${id}: a showcase gives the game's All Out id (showcase.ao, 24 characters)`);
  const toys = showcaseToys(section);
  if (!toys.length) { out.push(`${id}: a showcase lists the game's toys (overview.whats_new items in the group named by showcase.toys)`); return out; }
  const byName = new Map(toys.map((t) => [norm(t.name), t]));
  if (byName.size !== toys.length) out.push(`${id}: a toy is listed twice`);
  const named = (text) => Boolean(game) && norm(text).includes(norm(game));
  const shown = new Set();
  const ideas = section.ideas || [];
  for (const idea of ideas) {
    const where = `${id} / ${idea.id || idea.title || 'idea'}`;
    if (game && norm(idea.game) !== norm(game)) out.push(`${where}: a showcase idea is played in ${game} (game)`);
    if (game && ![idea.title, ...(idea.alt_titles || [])].some(named)) out.push(`${where}: no title names ${game}. Put the game's name in the title or in one of the other titles`);
    if (game && !named(idea.beats?.[0])) out.push(`${where}: the first beat does not name ${game}. The game is said and shown in the opening`);
    const picked = Array.isArray(idea.sells?.toys) ? idea.sells.toys : [];
    if (picked.length < MIN_TOYS) out.push(`${where}: uses fewer than ${MIN_TOYS} of the game's toys (sells.toys)`);
    for (const name of picked) {
      const t = byName.get(norm(name));
      if (!t) { out.push(`${where}: "${name}" is not on the game's toy list`); continue; }
      if (t.confirmed) shown.add(norm(t.name));
      else if (idea.priority === 'first') out.push(`${where}: a do-first idea uses "${t.name}", which has not been checked in the game`);
      else if (!idea.caution) out.push(`${where}: uses "${t.name}", which has not been checked in the game, and has no caution saying so`);
    }
    const line = typeof idea.sells?.play_it === 'string' ? idea.sells.play_it.trim() : '';
    if (!line) out.push(`${where}: no closing line that tells the viewer they can play it (sells.play_it)`);
    else {
      if (line.length > MAX_PLAY_IT) out.push(`${where}: the closing line is ${line.length} characters (keep it under ${MAX_PLAY_IT}: it is said in one breath)`);
      if (!named(line)) out.push(`${where}: the closing line does not name ${game}`);
    }
    for (const p of ladderProblems(idea)) out.push(`${where}: ${p}`);
    for (const text of [idea.payoff, line, ...(idea.ladder || []).map((r) => r?.text)]) { const theme = bannedTheme(text); if (theme) { out.push(`${where}: uses a theme we do not build on (${theme})`); break; } }
    if (idea.family_friendly !== true) out.push(`${where}: every showcase idea must be family-friendly (family_friendly: true)`);
    if (isShort(idea.lead)) out.push(`${where}: its lead is a Short. A video idea borrows from a full-length video`);
  }
  // Selling the game means showing what it has: the ideas between them cover its checked toys.
  const checked = toys.filter((t) => t.confirmed).length;
  const need = Math.min(checked, ideas.length);
  if (shown.size < need) out.push(`${id}: the ideas use ${shown.size} of the game's ${checked} checked toys between them. Show at least ${need}`);
  return out;
}
```

- [ ] **Step 4: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, 178 tests.

If the `bannedTheme` import fails, open `lib/themes.mjs`, confirm the export's name, and match it. `lib/set.mjs` line 8 imports it under that name today.

---

### Task 3: The weekly check runs the rules, and a renamed section keeps its old address

**Files:**
- Modify: `lib/set.mjs` (`checkSet`, lines 168 to 215; new export `movedSections`)
- Test: `test/showcase.test.mjs`

**Interfaces:**
- Consumes: `showcaseProblems(section)` from Task 2.
- Produces: `movedSections(set) -> [{ from, to }]`, exported from `lib/set.mjs`. Task 5 uses it. `checkSet` keeps its signature. A section may now carry `was: ["old-id"]`.

- [ ] **Step 1: Write the failing tests**

Add to the imports of `test/showcase.test.mjs`:

```js
import { checkSet, movedSections } from '../lib/set.mjs';
```

Add at the end of the file:

```js
// checkSet on a one-section set also reports the missing lanes and other things: these tests look
// only for the lines this plan adds.
const setOf = (...sections) => ({ week: '2026-11-30', created_at: '2026-12-03T00:00:00Z', summary: 's', sections });
const named = (over = {}) => ({ ...section(), name: 'Ragdoll videos', title: 'Ragdoll videos', intro: 'Videos.', ...over });

test('the weekly check runs the showcase rules on a spotlight', () => {
  const bad = named({ ideas: [idea({ sells: { toys: ['Fan', 'Trampolene'], play_it: 'Play Ragdoll Lab on All Out.' } })] });
  assert.ok(has(checkSet(setOf(bad)), /"Trampolene" is not on the game's toy list/));
  assert.ok(!has(checkSet(setOf(named())), /toy list|closing line|checked toys/));
});

test('only a spotlight can be a showcase', () => {
  assert.ok(has(checkSet(setOf(named({ kind: 'lane' }))), /only a spotlight can be a showcase/));
});

test('a renamed section lists its old ids, and each is sent on', () => {
  assert.deepEqual(movedSections(setOf(named({ was: ['ragdoll-shorts'] }))), [{ from: 'ragdoll-shorts', to: 'ragdoll-videos' }]);
  assert.deepEqual(movedSections(setOf(named())), []);
  assert.deepEqual(movedSections(setOf(named({ was: 'ragdoll-shorts' }))), []);        // not a list: reported by the check, never sent on
  assert.ok(has(checkSet(setOf(named({ was: 'ragdoll-shorts' }))), /"was" lists the section's earlier ids/));
  assert.ok(has(checkSet(setOf(named({ was: ['Ragdoll Shorts'] }))), /"was" lists the section's earlier ids/));
  // An old id that is still a section this week would send a live page away.
  const other = { id: 'ragdoll-shorts', kind: 'lane', name: 'x', title: 'x', intro: 'x', ideas: [] };
  assert.ok(has(checkSet(setOf(named({ was: ['ragdoll-shorts'] }), other)), /"was" names ragdoll-shorts, which is a section this week/));
});
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. `movedSections` is not exported from `../lib/set.mjs`.

- [ ] **Step 3: Write the code**

In `lib/set.mjs`, add to the imports near line 8:

```js
import { showcaseProblems } from './showcase.mjs';
```

Add above `export function checkSet`:

```js
const SECTION_ID = /^[a-z0-9-]+$/;
/** Sections that changed their id inside a week, as [{ from, to }], so the old address can be sent on. */
export function movedSections(set) {
  return (set?.sections || []).flatMap((s) => (Array.isArray(s.was) ? s.was : []).filter((w) => typeof w === 'string' && SECTION_ID.test(w) && w !== s.id).map((w) => ({ from: w, to: s.id })));
}
```

In `checkSet`, change the id test on the line that reads `if (!section.id || !/^[a-z0-9-]+$/.test(section.id))` to use the new constant:

```js
    if (!section.id || !SECTION_ID.test(section.id)) { problems.push('a section has no id'); continue; }
```

Directly after the line `for (const k of ['name', 'title', 'intro']) if (!section[k]) problems.push(...)`, add:

```js
    // A section that was renamed inside the week says what it was called, so its old address is sent on.
    if (section.was != null) {
      if (!Array.isArray(section.was) || section.was.some((w) => typeof w !== 'string' || !SECTION_ID.test(w))) problems.push(`${section.id}: "was" lists the section's earlier ids (plain ids, in a list)`);
      else for (const w of section.was) if (sectionIds.includes(w)) problems.push(`${section.id}: "was" names ${w}, which is a section this week`);
    }
    if (section.showcase && section.kind !== 'spotlight') problems.push(`${section.id}: only a spotlight can be a showcase`);
```

Replace the line `if (section.kind === 'spotlight') checkOverview(section, problems);` with:

```js
    if (section.kind === 'spotlight') checkOverview(section, problems);
    if (section.kind === 'spotlight' && section.showcase) problems.push(...showcaseProblems(section));
```

- [ ] **Step 4: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, 181 tests.

- [ ] **Step 5: Confirm `showcase`, `was`, `ladder`, `payoff` and `sells` survive the compile**

`week:check` checks the compiled set, so the compiler must carry the new fields through. Run:

```bash
cd "D:/Claude/idea-lab-site" && grep -n "showcase\|\.was\b\|sells\|ladder" lib/compile.mjs | head -20
```

Expected: the compiler spreads a section's and an idea's unknown fields (`{ ...rest, ... }` near line 367 for an idea). If a section's `showcase` or `was` is dropped (the spotlight branch builds the section from named fields only), add them where the compiled section object is built: `...(section.showcase ? { showcase: section.showcase } : {}), ...(section.was ? { was: section.was } : {})`. Task 10's `week:check` is the proof either way: a dropped `showcase` shows up there as "no rules ran" (an idea with a typo in `sells.toys` would pass). Test it there with one deliberate typo, then put it right.

---

### Task 4: The card shows the ladder and how the idea sells the game

**Files:**
- Modify: `lib/render.mjs` (`ideaCard` line 223; `newsList` line 532; `lessonsBlock` line 558; `overviewBlock` line 564; `ladderStrip` line 738)
- Modify: `site/style.css`
- Test: `test/showcase.test.mjs`

**Interfaces:**
- Consumes: `section.showcase.game`, `idea.ladder`, `idea.payoff`, `idea.sells` (Task 2's shape).
- Produces, all exported from `lib/render.mjs`: `climbBlock(idea) -> string`, `sellsBlock(idea, section) -> string`, `overviewWords(section) -> { news, yes, no, lessons }`. Nothing else consumes them outside `render.mjs`.

This adds two small blocks to the ordinary idea card and changes four headings on a showcase's overview. Both follow from "Sell the game", and both are named to the owner in Task 11.

- [ ] **Step 1: Write the failing tests**

Add to the imports of `test/showcase.test.mjs`:

```js
import { climbBlock, overviewWords, sellsBlock } from '../lib/render.mjs';
```

Add at the end of the file:

```js
test('the card draws the ladder and the last shot, and nothing for an idea with no ladder', () => {
  const html = climbBlock(idea());
  assert.match(html, /<ol class="loop ladder" style="--rungs:3">/);
  assert.match(html, /<span>1,000<\/span>A wall of fans\. He leaves the map\./);
  assert.match(html, /<b>Last shot\.<\/b> The winner stands alone in an empty lab\./);
  assert.equal(climbBlock({ id: 'plain', title: 'No ladder' }), '');
  assert.equal(climbBlock({ ladder: [] }), '');
});

test('the card says how the idea sells the game, on a showcase only', () => {
  const html = sellsBlock(idea({ sells: { toys: ['Fan', '<b>Trampoline</b>'], play_it: 'Ragdoll Lab is free on All Out.' } }), section());
  assert.match(html, /<h4>How it sells Ragdoll Lab<\/h4>/);
  assert.match(html, /<li>Fan<\/li>/);
  assert.match(html, /&lt;b&gt;Trampoline&lt;\/b&gt;/);                 // typed text is never read as markup
  assert.match(html, /<b>Last line\.<\/b> Ragdoll Lab is free on All Out\./);
  assert.equal(sellsBlock(idea(), { id: 'fortnite-infinite', kind: 'spotlight' }), '');
  assert.equal(sellsBlock({ id: 'x' }, section()), '');
});

test('a showcase\'s overview is about what the game has, not about a release', () => {
  assert.deepEqual(overviewWords(section()), { news: 'What the game has', yes: 'In the game', no: 'Seen in a video, not yet checked in the game', lessons: 'What the format has shown' });
  assert.deepEqual(overviewWords({ id: 'fortnite-infinite' }), { news: 'What is new', yes: 'Confirmed', no: 'Teased or reported', lessons: 'What earlier relaunches showed' });
});
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. `climbBlock` is not exported from `../lib/render.mjs`.

- [ ] **Step 3: Write the code**

In `lib/render.mjs`, leave `ladderStrip` where it is (line 738): the new helpers only call it when a page is drawn, after the whole module has loaded. Add directly above `export function ideaCard`:

```js
/** An idea that climbs: its rungs under the title, then the last shot. Nothing for an idea with no ladder. */
export const climbBlock = (idea) => (Array.isArray(idea.ladder) && idea.ladder.length ? `${ladderStrip(idea.ladder)}${idea.payoff ? `<p class="why"><b>Last shot.</b> ${esc(idea.payoff)}</p>` : ''}` : '');
/** On a showcase: which of the game's toys are on screen, and the line that sends the viewer to play. */
export const sellsBlock = (idea, section) => (section.showcase && idea.sells ? `<div class="wide sells"><h4>How it sells ${esc(section.showcase.game)}</h4><ul class="toys">${(idea.sells.toys || []).map((t) => `<li>${esc(t)}</li>`).join('')}</ul><p><b>Last line.</b> ${esc(idea.sells.play_it)}</p></div>` : '');
/** The words an overview uses. A showcase is about what a game of ours has; any other spotlight is about a release. */
export const overviewWords = (section) => (section.showcase
  ? { news: 'What the game has', yes: 'In the game', no: 'Seen in a video, not yet checked in the game', lessons: 'What the format has shown' }
  : { news: 'What is new', yes: 'Confirmed', no: 'Teased or reported', lessons: 'What earlier relaunches showed' });
```

In `ideaCard`, after the line `<h3>${esc(idea.title)}</h3>` add a line:

```js
    ${climbBlock(idea)}
```

In `ideaCard`, inside `<div class="open">`, after the line that starts `<div>${isGame ? `<h4>The first video on it</h4>` (the thumbnail and other titles column) add a line:

```js
      ${sellsBlock(idea, section)}
```

Change `newsList` to take the words:

```js
function newsList(items, words) {
  const item = (w) => `<li><b><span class="tag ${w.confirmed ? 'yes' : 'no'}">${w.confirmed ? words.yes : words.no}</span>${esc(w.title)}</b>${md(w.text)} <a href="${esc(w.source)}" target="_blank" rel="noopener">Source</a></li>`;
```

(the rest of the function is unchanged).

Change `lessonsBlock` to take its heading:

```js
function lessonsBlock(rows, heading) {
  if (!rows?.length) return '';
  return `<h2>${esc(heading)}</h2>
```

(the rest of the function is unchanged).

In `overviewBlock`, add `const words = overviewWords(section);` after `const h = o.history;`, then change three lines:

```js
<h2>${esc(words.news)}</h2>
<div class="panel">${newsList(o.whats_new, words)}</div>
```

```js
${lessonsBlock(o.lessons, words.lessons)}
```

Check no other caller of `newsList` or `lessonsBlock` is left with the old arguments:

```bash
cd "D:/Claude/idea-lab-site" && grep -n "newsList(\|lessonsBlock(" lib/*.mjs
```

Expected: each is defined once and called once, in `overviewBlock`.

- [ ] **Step 4: Add the styles**

Append to `site/style.css`:

```css
/* A video idea that climbs, and how a showcase idea sells the game (added 3 Dec 2026). */
.idea .ladder { margin: 8px 0 6px; }
.sells .toys { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.sells .toys li { background: var(--bg); border: 1px solid var(--line); border-radius: 99px; padding: 3px 10px; font-size: 13px; }
```

- [ ] **Step 5: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, 184 tests. The Shorts page test (`<ol class="loop ladder" style="--rungs:3">`) still passes, because `shortCard` still calls `ladderStrip`.

---

### Task 5: The old tab's address lands on the new tab

**Files:**
- Modify: `tools/build.mjs`

**Interfaces:**
- Consumes: `movedSections(set)` from Task 3.
- Produces: `dist/_redirects`, one line per renamed section. The second plan (`2026-12-03-one-site-two-views.md`, Task 5) adds its own lines to the same file: it must append to these, not overwrite them.

- [ ] **Step 1: Write the code**

In `tools/build.mjs`, add an import under the `render.mjs` import:

```js
import { movedSections } from '../lib/set.mjs';
```

After the block numbered `// 1. Every week, every section.` (it ends with the `weeks/index.html` write, near line 42), add:

```js
// A section that changed its id inside a week had pages under the old one. Send them on to the
// section's page now, so a kept link still lands. (The local preview server does not read this
// file: Netlify does.)
const redirects = sets.flatMap((set) => movedSections(set).map((r) => `/week/${set.week}/${r.from}/* /week/${set.week}/${r.to}/ 302`));
if (redirects.length) writeFileSync(join(DIST, '_redirects'), `${redirects.join('\n')}\n`);
```

- [ ] **Step 2: Check the tests still pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, 184 tests. (The file itself is proved in Task 10, once the set carries `was`.)

---

### Task 6: Research: what Ragdoll Lab really has

A video cannot promise a toy the game does not have, so the toy list comes first. This task writes a note and puts one question to the owner. It does not wait for the answer.

**Files:**
- Create: `research_notes/Ragdoll videos 2026-12-03/toys.md`

**Interfaces:**
- Consumes: the saved All Out game list; `research/files/allout-shorts-format/the-ragdoll-wave.md`; the read-only corpus at `D:\Claude\research_notes\All Out sniper ragdoll video ideas\`.
- Produces: `toys.md`, a table Task 9 turns into `overview.whats_new` items. Each row has: the toy's name, what it does in one line, a source link (`https://...`), and `checked` (yes or no).

- [ ] **Step 1: Read what is saved about the game**

```bash
cd "D:/Claude/idea-lab-site" && node -e "const fs=require('fs');const path=require('path');const days=fs.readdirSync('data/pulls').sort().reverse();for(const d of days){const f=path.join('data/pulls',d,'allout-games.json');if(!fs.existsSync(f))continue;const j=JSON.parse(fs.readFileSync(f,'utf8'));const g=(j.games||[]).filter(x=>/ragdoll/i.test(x.name||''));console.log(d,JSON.stringify(g,null,1));break;}"
```

Expected: the entries for `Ragdoll Lab` (id `6b0c7b8c2745d86e702bf363`) and the other ragdoll game, with whatever the list holds (name, tags, plays, player cap). The newest day's folder may hold no `allout-games.json` (one day's folder holds only `shorts.json`): the loop walks back to the newest day that has it.

- [ ] **Step 2: List every toy there is evidence for**

Read `research/files/allout-shorts-format/the-ragdoll-wave.md` (toys seen in ragdoll games on Roblox) and search the read-only corpus for Ragdoll Lab footage:

```bash
grep -r -i -l "ragdoll lab" "D:/Claude/research_notes/All Out sniper ragdoll video ideas/" | head -20
```

For each toy, record where it was seen. A toy counts as **checked** only when it was seen in Ragdoll Lab itself: in a video of that game (link the video) or on the owner's word. A toy seen only in another ragdoll game is **not checked**.

- [ ] **Step 3: Write `toys.md`**

One table, one row a toy:

```markdown
# What Ragdoll Lab has (3 Dec 2026)

| Toy | What it does | Where it was seen | Checked in the game |
|---|---|---|---|
| Fan | Blows a dummy across the floor | https://www.youtube.com/watch?v=... | yes |
```

Under the table, two short lists: "How many can play at once" (the saved list says 8) and "What a player can do with no toy" (walk, grab, throw: only what was seen).

- [ ] **Step 4: Put the list to the owner**

Ask once, in chat, with the table: "These are the toys I can find evidence for in Ragdoll Lab. Which are really in the game today, and is anything missing?" Then carry on. When the answer comes, set `checked` from it: the owner's word outranks a video. Until it comes, the table stands as written, and Task 9's ideas marked to do first use only checked toys.

---

### Task 7: Research: full-length ragdoll videos, and count ladders outside gaming

The Shorts tab was built on Shorts searches. This runs the searches for full-length videos that were written and never run, and adds count ladders from outside gaming.

**Files:**
- Create: `research_notes/Ragdoll videos 2026-12-03/screen.json`
- Create: `research_notes/Ragdoll videos 2026-12-03/extra.json`
- Create: `research_notes/Ragdoll videos 2026-12-03/full-length.md`

**Interfaces:**
- Consumes: `tools/screen.mjs <candidates.json>` (a list of `{ name, query, match }`, last month, most viewed) and `tools/pull-search.mjs [week] --extra <file.json> --only <kind> --new` (rows of `{ kind, query, filter, id }`, where `filter` is `year`, `month` or `all`). Both save to `data/pulls/<today>/searches.json` and both are paced.
- Produces: saved searches whose queries Task 9's `overview.posting.rows[].search` name exactly; `full-length.md`, the ranked reading Task 9 picks leads from.

- [ ] **Step 1: Make sure nothing else is reading YouTube**

Check no other YouTube reader is running in this project (a `pull-*`, `screen`, `evidence` or yt-dlp process):

```powershell
Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='python.exe' OR Name='py.exe'" | Where-Object { $_.CommandLine -match 'pull-|screen\.mjs|evidence\.mjs|yt_dlp' } | Select-Object ProcessId, CommandLine
```

Expected: no rows. If there is one, wait for it to finish. Do not stop it.

- [ ] **Step 2: Write the month questions**

Create `research_notes/Ragdoll videos 2026-12-03/screen.json` (each `query` is reused word for word as a posting row's `search` in Task 9):

```json
[
 { "name": "Ragdoll games, any title", "query": "roblox ragdoll", "match": "ragdoll" },
 { "name": "Ragdoll takes: diabolical, disturbing, cursed", "query": "roblox ragdoll game diabolical", "match": "ragdoll.*(diabolical|disturb|cursed|insane|crazy)|(diabolical|disturb|cursed|insane|crazy).*ragdoll" },
 { "name": "Machines and experiments on ragdolls", "query": "ragdoll experiment machine", "match": "ragdoll.*(machine|experiment|test|lab|simulator)|(machine|experiment|test|lab|simulator).*ragdoll" },
 { "name": "Ragdoll sport", "query": "ragdoll soccer roblox", "match": "ragdoll.*(soccer|football|mma|boxing|wrestl|basketball|golf)|(soccer|football|mma|boxing|wrestl|basketball|golf).*ragdoll" },
 { "name": "A count on a ragdoll title", "query": "1000 ragdolls", "match": "\\b\\d[\\d,]*\\+?\\s*(ragdoll|dumm|npc)|(ragdoll|dumm|npc).*\\b\\d{2,}" },
 { "name": "Count ladders on Roblox videos", "query": "roblox 1 vs 100 vs 1000", "match": "\\b1\\b.*\\bvs\\b.*\\b1[0,]{2,}" },
 { "name": "Price ladders", "query": "$1 vs $1,000,000", "match": "\\$\\s?1\\b.*\\bvs\\b.*\\$\\s?[\\d,]{4,}" }
]
```

Write it with the Write tool, not a heredoc: the patterns hold backslashes.

- [ ] **Step 3: Ask the month questions**

Run: `cd "D:/Claude/idea-lab-site" && node tools/screen.mjs "research_notes/Ragdoll videos 2026-12-03/screen.json"`
Expected: a table, one row a question, with the channels and videos counted in the last 30 days. Takes a few minutes (paced). If it prints that the search pull stopped early, YouTube refused three times in a row: stop, note which questions were answered, and carry on with what was saved.

- [ ] **Step 4: Write the year and all-time questions**

Create `research_notes/Ragdoll videos 2026-12-03/extra.json`. These find the biggest full-length videos to borrow from, in gaming and outside it. The kind is `gallery` on purpose: for a gallery question the tool also reads the public feed of each channel behind the strongest results, and that is what lets a lead be set against its own channel's normal (`{m:ID}`).

```json
[
 { "kind": "gallery", "query": "roblox ragdoll", "filter": "year", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "ragdoll experiment machine", "filter": "year", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "ragdoll simulator funny moments", "filter": "year", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "1000 ragdolls", "filter": "all", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "crash test dummy experiment", "filter": "year", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "1 vs 100 vs 1000", "filter": "year", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "$1 vs $1,000,000", "filter": "year", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "1 vs 1000 layers", "filter": "year", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "1% vs 1000%", "filter": "year", "id": "ragdoll-videos" },
 { "kind": "gallery", "query": "world's largest vs world's smallest", "filter": "year", "id": "ragdoll-videos" }
]
```

- [ ] **Step 5: Ask them**

Run: `cd "D:/Claude/idea-lab-site" && node tools/pull-search.mjs 2026-11-30 --extra "research_notes/Ragdoll videos 2026-12-03/extra.json" --only gallery --new`
Expected: one line a search (`NN videos on NN channels "..." (year)`), saved into `data/pulls/<today>/searches.json`, then `read NN channel feeds...` as it reads the channels behind them. `--only gallery` keeps the run to gallery questions, and `--new` skips any question (these, or the thumbnail gallery's own) that a pull of the last three days already answered. It is paced and takes several minutes: run it in the background and wait for it. If it prints `Three refusals in a row: stopping here.`, stop and carry on with what was saved.

- [ ] **Step 6: Rank what came back and write `full-length.md`**

List the full-length videos (not Shorts, over 60 seconds) from today's saved searches, most viewed first:

```bash
cd "D:/Claude/idea-lab-site" && node -e "const fs=require('fs');const day=fs.readdirSync('data/pulls').sort().reverse().find(d=>fs.existsSync('data/pulls/'+d+'/searches.json'));const j=JSON.parse(fs.readFileSync('data/pulls/'+day+'/searches.json','utf8'));const mine=j.searches.filter(s=>(s.for||[]).some(x=>x==='ragdoll-videos'||x==='screen'));const rows=mine.flatMap(s=>(s.results||[]).map(v=>({...v,q:s.query,f:s.filter})));const seen=new Set();const long=rows.filter(v=>v.video_id&&!seen.has(v.video_id)&&seen.add(v.video_id)&&(v.duration_sec||0)>60).sort((a,b)=>b.views-a.views);for(const v of long.slice(0,60))console.log([v.views,v.duration_sec+'s',v.channel,v.title,v.video_id,'<- '+v.q+' ('+v.f+')'].join(' | '));console.log(long.length,'full-length videos from',mine.length,'searches saved on',day)"
```

The saved file holds `searches`, each with its `query`, `filter`, who it was asked `for`, its `url` and its `results`. The line above keeps the searches asked for this tab (`ragdoll-videos`) and by the screen (`screen`), from the newest day that has a `searches.json`. If a question was skipped by `--new` because an earlier day answered it, read that day's file the same way.

Write `research_notes/Ragdoll videos 2026-12-03/full-length.md` with three parts:

1. **What is being posted** (the Step 3 table, as printed).
2. **The biggest full-length videos to borrow from**: a table of the top 25, each with its video id, channel, title, the question that found it, and one line on what the video does (its contest, its ladder, its toys). Mark each "gaming" or "outside gaming".
3. **What the saved searches already held**: the 333 ragdoll-titled full-length videos from earlier pulls, led by Foltyn's "This Roblox Ragdoll Game Is DIABOLICAL.." and Milo 2's "The Best Ragdoll Simulator in Roblox". Give each its id so Task 9 can cite it with `{v:ID}`.

Every figure in the note is followed by the link it was read from (the search's URL from the saved file).

---

### Task 8: Research: the frames of the lead videos

A title and a view count do not show how a video opens, where its counter sits or when the game first appears. The frames do.

**Files:**
- Create: `research_notes/Ragdoll videos 2026-12-03/frames/` (one `.json` and a few `.jpg` per video)
- Create: `research_notes/Ragdoll videos 2026-12-03/frames.md`

**Interfaces:**
- Consumes: `full-length.md` from Task 7 (the candidate leads); `py -m yt_dlp`.
- Produces: `frames.md`, which Task 9 uses to write each idea's first beat, its thumbnail line and the overview's lessons.

- [ ] **Step 1: Pick at most ten videos**

From `full-length.md`: the six biggest gaming ragdoll videos and the four biggest count ladders from outside gaming. Ten is the limit: this stays far under YouTube's pacing limit, and Task 7's reader must have finished first (Step 1 of Task 7's check, run again).

- [ ] **Step 2: Read each video's storyboard, one at a time**

For each id, one process, then a pause of twenty seconds before the next:

```bash
cd "D:/Claude/idea-lab-site" && mkdir -p "research_notes/Ragdoll videos 2026-12-03/frames" && py -m yt_dlp --skip-download --no-warnings --dump-single-json "https://www.youtube.com/watch?v=VIDEO_ID" > "research_notes/Ragdoll videos 2026-12-03/frames/VIDEO_ID.json"
```

Expected: a JSON file of a few hundred kilobytes. If the output says "Sign in to confirm you're not a bot", that is a refusal: count it. Three in a row means stop this task, write what was read into `frames.md`, and say so in the final report. Never add `--cookies-from-browser`.

- [ ] **Step 3: Save the first minute and a spread of the rest**

The `sb0` format in the JSON lists mosaic images (three by three tiles). Print their addresses:

```bash
cd "D:/Claude/idea-lab-site" && node -e "const j=JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'));const sb=(j.formats||[]).find(f=>f.format_id==='sb0');if(!sb){console.log('no sb0 storyboard');process.exit(0)}console.log(j.title,'|',j.duration,'s |',sb.fragments.length,'mosaics,',sb.rows+'x'+sb.columns,'tiles');const pick=new Set([0,1,Math.floor(sb.fragments.length/2),sb.fragments.length-1]);[...pick].forEach(i=>console.log(i,sb.fragments[i].url))" "research_notes/Ragdoll videos 2026-12-03/frames/VIDEO_ID.json"
```

Download the mosaics it lists (the first two, the middle and the last) with `curl -s -o "research_notes/Ragdoll videos 2026-12-03/frames/VIDEO_ID-0.jpg" "<address>"`, then open each with the Read tool.

- [ ] **Step 4: Write `frames.md`**

One short block a video, answering the same five questions:

1. What is on screen in the first frames, and does it match the thumbnail?
2. Is the pay-off shown in the opening?
3. Where is the count shown (a corner label, a big number, nowhere)?
4. How many steps does the video climb through, and how long is each?
5. When does the game or the product first appear by name?

End with "What to take from them": three to five lines that hold for most of the ten. These become the overview's lessons in Task 9, each with the video it was seen in as its source.

---

### Task 9: Write the Ragdoll videos section

**Files:**
- Create: `research_notes/Ragdoll videos 2026-12-03/section.json`
- Create: `research_notes/Ragdoll videos 2026-12-03/swap-section.mjs`
- Create: `research_notes/Ragdoll videos 2026-12-03/removed-shorts-section.json` (written by the swap)
- Modify: `sets/drafts/2026-11-30.json`

**Interfaces:**
- Consumes: `toys.md` (Task 6), `full-length.md` (Task 7), `frames.md` (Task 8); the rules of Task 2; the spotlight rules in `WEEKLY.md` ("A spotlight section", line 289).
- Produces: the draft with `ragdoll-videos` in the place of `ragdoll-shorts`.

- [ ] **Step 1: Choose the eight ideas**

Start from this list (ours, a starting point: the first eight carry the old tab's ladders over as full-length contests, the last four come from full-length formats). Keep an idea only if it passes all six tests below it; replace one that fails with the next that passes.

| Working title | The contest | The ladder | Toys it wants |
|---|---|---|---|
| Last One Standing vs a Fan at 1%, 100%, 1000% in Ragdoll Lab | Everyone on one platform; the last dummy on it wins the round | 1%, 100%, 1000% | Fan, a platform |
| Tallest Ragdoll Tower Wins | Each player stacks dummies; the tallest tower still standing at the buzzer wins | 1, 10, 100, 1,000 | Spawner, a wall or floor |
| 1 vs 10 vs 100 Ragdoll Tug of War | Teams pull; the side that drags the rope over the line wins | 1, 10, 100 | Rope or grab |
| $1 vs $1,000,000 Ragdoll Machine | Each round has a budget; the machine that throws a dummy farthest wins | $1, $1,000, $1,000,000 | Cannon, Trampoline, Fan |
| 1 Trampoline vs 1,000 Trampolines: Highest Bounce Wins | The highest bounce on the height marker wins | 1, 10, 100, 1,000 | Trampoline |
| Who Can Carry The Most Ragdolls? | A race across the lab; dropped dummies do not count | 1, 10, 100 | Grab, an obstacle |
| Launch a Ragdoll Through 1, 10, 100 Walls | The most walls broken in one shot wins | 1, 10, 100 | Cannon, walls |
| Ragdoll Bowling With 10, 100 and 1,000 Pins | The most dummies knocked down with one ball wins | 10, 100, 1,000 | Giant ball, Spawner |
| Ragdoll Lab Long Jump: 1, 10, 100 Cannons | The farthest landing wins; cannons are chained | 1, 10, 100 | Cannon |
| Every Toy in Ragdoll Lab, Ranked By How Far It Sends You | One launch a toy; the farthest total wins | 1 toy, 5 toys, every toy | Every checked toy |
| Ragdoll Soccer: 1 Ball, 10 Balls, 100 Balls | The most goals in each round wins | 1, 10, 100 | Ball, goals |
| Don't Fall Off: 1, 10, 100 Wrecking Balls | The last player on the bridge wins | 1, 10, 100 | Wrecking ball |

The six tests, in order:

1. **The game has it.** Every toy the idea needs is in `toys.md`. An idea whose toys are all "checked: no" is out.
2. **A full-length video proves the shape.** There is a lead in `full-length.md` that is not a Short. Where its channel's normal is on file it ran above it: cite the lead with `{v:ID}` and `{m:ID}`. Where no normal is on file, cite it with `{v:ID}` alone and rank it below a lead that has one. Never type the figure.
3. **It is a contest with a winner the crew can play today** (up to eight players), and it reads as slapstick.
4. **No other idea in the eight has the same format** (the `format` field differs) or the same pair of toys.
5. **It does not pitch crushing 1, then 10, then 1,000**: that one is already planned.
6. **It is not a shape already turned down for this game:** a domino chain, reviving a dummy 1,000 times, zero gravity, a cute premise, or a cameo by a named creator.

All six are checked by reading. `npm run week:check` also checks the contest (test 3), the formats (test 4) and that the toys are on the list (test 1).

At least three of the eight leads come from outside gaming. Mark `priority: "first"` on the two or three with the strongest lead and only checked toys; the rest are `"more"`.

- [ ] **Step 2: Write `section.json`**

Create `research_notes/Ragdoll videos 2026-12-03/section.json`. The shape, with one idea written out in full (write all eight the same way, with real ids from `full-length.md` in place of the `LEADVIDEO01` ids shown here):

```json
{
 "id": "ragdoll-videos",
 "was": ["ragdoll-shorts"],
 "kind": "spotlight",
 "name": "Ragdoll videos",
 "title": "Ragdoll Lab videos where a number climbs",
 "intro": "Full-length videos for Ragdoll Lab, each a contest where a number climbs: 1, then 10, then 1,000. Every one names the game, uses the toys it really has and ends by sending the viewer to play it ({ao:6b0c7b8c2745d86e702bf363}). Crushing 1, then 10, then 1,000 is already planned, so it is not pitched again here. The dummies are props: they are launched, stacked and bounced, and they get back up.",
 "showcase": { "game": "Ragdoll Lab", "ao": "6b0c7b8c2745d86e702bf363", "toys": "The toys" },
 "overview": {
  "what": "Ragdoll Lab is our own game on All Out: {ao:6b0c7b8c2745d86e702bf363}. Up to eight can play at once, which is the whole crew in one lab.",
  "facts": [],
  "whats_new": [
   { "group": "The toys", "title": "Fan", "text": "Blows a dummy across the floor. The strength can be set.", "source": "https://www.youtube.com/watch?v=LEADVIDEO01", "confirmed": true }
  ],
  "posting": {
   "note": "Full-length videos only. Shorts on the same angles are left out of these counts.",
   "rows": [
    { "label": "Ragdoll games, any title", "search": "roblox ragdoll", "match": "ragdoll" },
    { "label": "Diabolical, disturbing and cursed takes", "search": "roblox ragdoll game diabolical", "match": "ragdoll.*(diabolical|disturb|cursed|insane|crazy)|(diabolical|disturb|cursed|insane|crazy).*ragdoll" },
    { "label": "Machines and experiments", "search": "ragdoll experiment machine", "match": "ragdoll.*(machine|experiment|test|lab|simulator)|(machine|experiment|test|lab|simulator).*ragdoll" },
    { "label": "Ragdoll sport", "search": "ragdoll soccer roblox", "match": "ragdoll.*(soccer|football|mma|boxing|wrestl|basketball|golf)|(soccer|football|mma|boxing|wrestl|basketball|golf).*ragdoll" },
    { "label": "A count in a ragdoll title", "search": "1000 ragdolls", "match": "\\b\\d[\\d,]*\\+?\\s*(ragdoll|dumm|npc)|(ragdoll|dumm|npc).*\\b\\d{2,}" },
    { "label": "Count ladders on Roblox videos", "search": "roblox 1 vs 100 vs 1000", "match": "\\b1\\b.*\\bvs\\b.*\\b1[0,]{2,}" },
    { "label": "Price ladders", "search": "$1 vs $1,000,000", "match": "\\$\\s?1\\b.*\\bvs\\b.*\\$\\s?[\\d,]{4,}" }
   ]
  },
  "lessons": [
   { "title": "Every step beats the last", "text": "MrBeast's leaked production handbook calls this stair stepping: each step tops the one before, and the record-size step is saved for the end.", "source": "https://www.alexanderjarvis.com/memo-how-to-succeed-in-mrbeast-production/" },
   { "title": "He has made count videos before", "text": "His own channel has run count titles: {v:HISCOUNT001} at {m:HISCOUNT001}.", "source": "https://www.youtube.com/watch?v=HISCOUNT001" }
  ]
 },
 "ideas": [
  {
   "game": "Ragdoll Lab",
   "trend_match": "ragdoll",
   "trend_label": "Ragdoll videos",
   "ready_to_play": true,
   "family_friendly": true,
   "id": "rv-fan-percent",
   "title": "Last One Standing vs a Fan at 1%, 100% and 1000% (Ragdoll Lab)",
   "alt_titles": [
    "We Turned The Ragdoll Lab Fan Up To 1000%",
    "1% Fan vs 1000% Fan"
   ],
   "priority": "first",
   "format": "last one standing against one toy turned up",
   "tags": ["Power", "Last one standing"],
   "when": "Any day: Ragdoll Lab is live on All Out",
   "why_now": "The percent ladder is the biggest version of the format we found outside gaming: {v:LEADVIDEO01} at {m:LEADVIDEO01} for its channel. Full-length ragdoll videos are being posted and watched this month: {v:LEADVIDEO02}. None of them runs a percent ladder.",
   "contest": "All of us on one platform in front of the fan. The last dummy on the platform wins the round; best of three wins the video.",
   "beats": [
    "Open in Ragdoll Lab on the fan at 1000% and one dummy leaving the map, then cut back: \"this is Ragdoll Lab, and that fan started at one percent\".",
    "1%: everyone on the platform. Nothing moves. The first to step off out of boredom loses a life.",
    "100%: the slide. Players may grab each other. Two go over the edge.",
    "A trampoline goes under the platform for the comeback rule: bounce back on and you are still in.",
    "1000%: the wall behind the platform goes. Last one standing takes the round."
   ],
   "ladder": [
    { "n": "1%", "text": "The fan clicks on. Nobody moves. We wait." },
    { "n": "100%", "text": "Everyone slides backwards, still facing the fan." },
    { "n": "1000%", "text": "The platform is empty and the wall behind it has gone." }
   ],
   "payoff": "The winner turns the dial past 1000% and leaves the map too.",
   "sells": {
    "toys": ["Fan", "Trampoline"],
    "play_it": "Ragdoll Lab is free on All Out: turn the fan up and see how long you last."
   },
   "thumbnail": "A dial at 1000%, a huge fan, four dummies flat against a cracking wall. Text: 1000%.",
   "lead": "LEADVIDEO01",
   "proof": ["LEADVIDEO02"],
   "search": ["roblox ragdoll", "1% vs 1000%"],
   "own": { "label": "Ragdoll videos", "match": "ragdoll" },
   "hooks": [
    { "label": "Count ladder titles", "match": "\\b1\\b.*\\bvs\\b.*\\b\\d{2,}|\\b\\d+ vs \\d+" },
    { "label": "Last one standing titles", "match": "last (one|to)\\b" }
   ]
  }
 ]
}
```

Rules for the file:

- `whats_new` holds one item for every row of `toys.md`, in the group "The toys": `confirmed` is `true` for a checked toy, `false` for one that is not. The `source` is the link in `toys.md`.
- `facts` stays an empty list unless a fact has a source link.
- There is no `history`, `timeline` or `countdown`: those are for a dated release.
- His own channel has no ragdoll video, so `own` will match nothing and the card will say so. The `hooks` carry his record: his catalogue holds 112 count-style titles. Pick the `lessons` example from them (find ids with `grep -i` over the newest catalogue pull, or leave that lesson out if none is cited).
- Every idea has the fields the example has. `beats[0]` names Ragdoll Lab. `sells.toys` names two or more toys exactly as `toys.md` spells them.
- An idea that uses an unchecked toy is `priority: "more"` and has a `caution` that names the toy to check.
- Write the file with the Write tool. Its patterns hold backslashes.

- [ ] **Step 3: Check the file reads as JSON and holds eight ideas**

```bash
cd "D:/Claude/idea-lab-site" && node -e "const s=JSON.parse(require('fs').readFileSync('research_notes/Ragdoll videos 2026-12-03/section.json','utf8'));console.log(s.id,s.ideas.length,'ideas;',s.overview.whats_new.length,'toys;',s.ideas.filter(i=>i.priority==='first').length,'first;',new Set(s.ideas.map(i=>i.format)).size,'formats')"
```

Expected: `ragdoll-videos 8 ideas; N toys; 2 first; 8 formats` (two or three first; formats equal to the idea count).

- [ ] **Step 4: Write the swap script**

Create `research_notes/Ragdoll videos 2026-12-03/swap-section.mjs`:

```js
// One-off, 3 Dec 2026: put the Ragdoll videos section where the Ragdoll Shorts section was in this
// week's draft, and keep a copy of what came out. Run from the project folder:
//   node "research_notes/Ragdoll videos 2026-12-03/swap-section.mjs"
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const draftFile = join(root, 'sets', 'drafts', '2026-11-30.json');
const kept = join(here, 'removed-shorts-section.json');
const draft = JSON.parse(readFileSync(draftFile, 'utf8'));
const next = JSON.parse(readFileSync(join(here, 'section.json'), 'utf8'));

const at = draft.sections.findIndex((s) => s.id === 'ragdoll-shorts');
const already = draft.sections.findIndex((s) => s.id === next.id);
if (at === -1 && already === -1) throw new Error('The draft has neither a ragdoll-shorts nor a ragdoll-videos section. Nothing was changed.');
if (at !== -1) {
  if (!existsSync(kept)) writeFileSync(kept, `${JSON.stringify(draft.sections[at], null, 1)}\n`);
  draft.sections[at] = next;
} else draft.sections[already] = next;          // run again after editing section.json: it replaces itself

const OLD = 'New on Thursday: a Ragdoll Shorts tab, Shorts ideas where a number climbs (1, then 10, then 1,000), each borrowing a ladder that is already big outside gaming.';
const NEW = 'New on Thursday: a Ragdoll videos tab, full-length video ideas for Ragdoll Lab where a number climbs (1, then 10, then 1,000). Each names the game, uses the toys it really has and ends by sending the viewer to play it.';
if (draft.summary.includes(OLD)) draft.summary = draft.summary.replace(OLD, NEW);
else if (!draft.summary.includes(NEW)) console.warn('The summary did not hold the Ragdoll Shorts sentence. Edit the summary by hand so it describes the Ragdoll videos tab.');

writeFileSync(draftFile, `${JSON.stringify(draft, null, 1)}\n`);
console.log(`Section ${next.id} is in the draft (${next.ideas.length} ideas). The old section is kept in ${kept}.`);
```

- [ ] **Step 5: Run the swap**

Re-read the top of `sets/drafts/2026-11-30.json` first, in case another session has changed it since this plan was written. Then:

Run: `cd "D:/Claude/idea-lab-site" && node "research_notes/Ragdoll videos 2026-12-03/swap-section.mjs"`
Expected: `Section ragdoll-videos is in the draft (8 ideas). The old section is kept in ...removed-shorts-section.json.` and no warning about the summary.

---

### Task 10: Gather the evidence, check, publish on this PC and look at it

**Files:**
- Modify: `sets/2026-11-30.json` and `dist/` (written by the tools)

**Interfaces:**
- Consumes: the draft from Task 9; `npm run week:evidence`, `week:check`, `week:publish`.
- Produces: the built site with the new tab, proved on this PC.

- [ ] **Step 1: Gather what the new ideas need**

Check again that no other YouTube reader is running (the command in Task 7, Step 1). Then:

Run: `cd "D:/Claude/idea-lab-site" && npm run week:evidence`
Expected: it reads the new ideas' `search` questions and refits the models. It runs for several minutes and reports any read that failed. It is long-running: start it in the background and wait for it to finish. Do not start it twice.

- [ ] **Step 2: Check, and fix until it is clean**

Run: `cd "D:/Claude/idea-lab-site" && node tools/week.mjs check 2026-11-30`
Expected, once clean: `No problems.` and one estimate line for each idea.

Likely first-run problems and what each means:

| The check says | Do this |
|---|---|
| `... lead: missing video` | The lead's id is not in the ledger. Use a video the searches of Task 7 saved, or add a question that finds it to `extra.json` and run Task 7, Step 5 again |
| `no saved search for "..."` | A posting row's `search` is not word for word one of `screen.json`'s `query` values. Make them match |
| `"X" is not on the game's toy list` | Spell the toy as `whats_new` has it, or add the toy to `toys.md` and `whats_new` with its source |
| `the ideas use N of the game's M checked toys` | Two ideas lean on the same toys. Change one to use a toy nobody has used |
| `are the same format` | Two ideas share a `format`. One of them is the weaker: replace it from the list in Task 9 |
| `{m:ID} ...` cannot be filled | That video has no channel normal on file. Cite it with `{v:ID}` only |

After a change to `section.json`, run the swap (Task 9, Step 5) again, then the check again.

- [ ] **Step 3: Prove the rules really ran**

Make one deliberate mistake: in `section.json`, misspell one toy in one idea's `sells.toys`. Run the swap and the check.
Expected: the check names the misspelt toy. If it prints `No problems.`, the compiler dropped `showcase`: go to Task 3, Step 5, fix it, and repeat this step.
Then put the spelling right.

Make a second deliberate mistake: set one idea's `lead` to `KlIHqms2IF8` (a Short the old tab borrowed from, already in the collected data). Run the swap and the check.
Expected: the check says that idea's lead is a Short. If it does not, print the compiled lead (`node -e` over the check's compiled set, or add a temporary `console.log(idea.lead)` in `showcaseProblems`) to see which field marks a Short, add that field to `isShort` in `lib/showcase.mjs` with a test for it, and repeat.
Then put the real lead back, run the swap and the check again, and see `No problems.`

- [ ] **Step 4: Publish on this PC**

Run: `cd "D:/Claude/idea-lab-site" && npm run week:publish`
Expected: it writes `sets/2026-11-30.json` and rebuilds `dist/`. Then:

```bash
cd "D:/Claude/idea-lab-site" && cat dist/_redirects && ls dist/week/2026-11-30/
```

Expected: `/week/2026-11-30/ragdoll-shorts/* /week/2026-11-30/ragdoll-videos/ 302`, a `ragdoll-videos` folder, and no `ragdoll-shorts` folder.

- [ ] **Step 5: Look at the tab**

Start the preview with the `idea-lab-site` launch entry (port 5195) and open `http://localhost:5195/week/2026-11-30/ragdoll-videos/`. Check, by reading the page and by one screenshot at 1280 wide and one at 375 wide:

- the tab reads "Ragdoll videos" and the old tab is gone;
- "What the game has" lists the toys, each tagged "In the game" or "Seen in a video, not yet checked in the game";
- "What creators are posting about it" has a row for each angle with a count and a biggest video;
- each card shows its ladder under the title, with the last shot;
- an opened card shows "How it sells Ragdoll Lab" with its toys and last line;
- nothing overflows sideways at 375 wide; the ladder stacks into one column;
- no card shows a typed number: every figure is a link.

Fix what is wrong in `section.json` or the styles, and repeat from Step 2.

- [ ] **Step 6: Run the tests one more time**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, 184 tests.

---

### Task 11: Put it online and ask the owner to look

**Files:** none (the deploy tool writes its own record).

**Interfaces:**
- Consumes: `dist/` from Task 10; `npm run deploy`.
- Produces: the live site with the Ragdoll videos tab; a question to the owner.

- [ ] **Step 1: Send a preview and read its checks**

Run: `cd "D:/Claude/idea-lab-site" && npm run deploy`
Expected: `Preview is up and passed its checks (no password): https://...` and `Not published.`

- [ ] **Step 2: Check the old address on the preview**

```bash
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" "<preview address>/week/2026-11-30/ragdoll-shorts/"
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" "<preview address>/week/2026-11-30/ragdoll-shorts/rs-fan-percent/"
```

Expected, both: `302` and an address ending `/week/2026-11-30/ragdoll-videos/`.

- [ ] **Step 3: Publish**

This is the set's ordinary way online (`WEEKLY.md`, step 9), and the change is the one the owner asked for.

Run: `cd "D:/Claude/idea-lab-site" && npm run deploy -- --prod`
Expected: `Published and checked (no password): https://the-idealab.netlify.app` and `Waiting for the owner to view it and confirm it.` If the live checks fail, the tool puts the previous version back by itself: report what it printed and stop.

- [ ] **Step 4: Ask the owner to look**

Tell the owner, in a few lines: the Ragdoll tab is now eight full-length video ideas; what was added to the page (the ladder on each card, "How it sells Ragdoll Lab", the toy list with what is checked and what is not); which toys still need their word; and the address. Give the address as a link and as a runnable block:

```bash
explorer.exe "https://the-idealab.netlify.app/week/2026-11-30/ragdoll-videos/"
```

Ask them to look and say whether it is right. Run `npm run week:confirm` only after they say, in their own words, that they looked and it is right.

---

### Task 12: Write the new fields down

**Files:**
- Modify: `WEEKLY.md` (the section "A spotlight section", line 289, and "Three extra kinds of section", line 415)
- Modify: `README.md` (the test count on line 58; the Shorts paragraph near line 268)

**Interfaces:**
- Consumes: everything above.
- Produces: the procedure the scheduled weekly task follows, with the new fields in it.

- [ ] **Step 1: Add to `WEEKLY.md`, at the end of "A spotlight section"**

```markdown
### A showcase: a spotlight about one of our own games

Add a `showcase` block to a spotlight when its subject is a game of ours and every idea should sell it:

    "showcase": { "game": "Ragdoll Lab", "ao": "<the game's All Out id>", "toys": "The toys" }

- `toys` names the `overview.whats_new` group that lists what the game has. On those items,
  `"confirmed": true` means the toy was checked in the game itself (seen in a video of that game, or
  on the owner's word). A toy seen only in someone else's game is `false`.
- Each idea then also carries:
  - `ladder`: three or more rungs `{ "n": "1", "text": "what happens" }`. The counts must grow.
    "1K", "$1M" and "100%" are read as numbers. Each rung is one line, under 110 characters.
  - `payoff`: the last shot, in one line.
  - `sells`: `{ "toys": ["Fan", "Trampoline"], "play_it": "the last line of the video" }`.
- `npm run week:check` refuses a showcase idea unless: the game's name is in the title or another
  title; the first beat names the game; it uses two or more toys from the list; a do-first idea uses
  only checked toys, and any idea on an unchecked toy has a caution; the last line names the game and
  is under 110 characters; its lead is a full-length video, not a Short; and between them the ideas
  show the game's checked toys rather than the same two every time.
- A showcase has no `history`, `timeline` or `countdown`. Its page says "What the game has" in place
  of "What is new".

### A section that changes its id inside a week

Give the section `"was": ["old-id"]`. The build then sends the old address, and anything under it,
to the section's page. Leave `was` in place for the rest of that week's life.
```

- [ ] **Step 2: Update `README.md`**

- On line 58, change `166 tests` to the number `npm test` prints now, and add to that row's list: "a showcase's rules (the game named, its toys used, a ladder that climbs)".
- After the Shorts paragraph (near line 268), add:

```markdown
- **A showcase** (`"showcase"` on a spotlight, `lib/showcase.mjs`): a spotlight about one of our own
  games, where every idea is a full-length video that also sells the game. The toys the game has are
  listed once, in the overview, and an idea may only use those. See WEEKLY.md, "A showcase".
```

- [ ] **Step 3: Run the tests a last time**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, 184 tests.

---

## Done means

- `npm test` passes with the new tests in it.
- `node tools/week.mjs check 2026-11-30` prints `No problems.`
- The live site has a Ragdoll videos tab with eight full-length video ideas, and no Ragdoll Shorts tab.
- The old tab's address lands on the new one.
- The owner has been asked to look, and `week:confirm` has been run only on their word.
- `research_notes/Ragdoll videos 2026-12-03/` holds the toy list, the searches, the frames and the removed Shorts section.
