# One Site, Two Views Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Idea Lab and its picture-led summary one site. It opens on the summary (the owner's word of 4 Dec 2026), and every week page carries an obvious switch to the full version of the same thing, and back.

**Architecture:** The summary pages (today a separate Netlify site built by `tools/build-glance.mjs`) are built by the main build into `dist/summary/`, and the summary's front page is also the site's front page, `/`. The full pages keep the addresses they have (`/week/<week>/<section>/`). A new small module, `lib/views.mjs`, prints one switch ("View: Summary | Full") that both kinds of page put in the same place, directly after the logo. One build, one deploy, one address. The old summary address forwards to the new pages, on the owner's word.

> **Read "Summary first" below before any task.** The tasks were written on 3 Dec for a site that opened on the full pages. The owner reversed that on 4 Dec. The section "Summary first: what changes in the tasks" lists, task by task, what is different; where a task's text and that section disagree, that section wins.

**Tech Stack:** Node 24 ESM, no framework, one dependency (`marked`). Tests are `node:test` (`npm test`). Netlify, through `npm run deploy` only.

**Spec:** There is no separate design document. The spec is the owner's request and answer, quoted in "What was asked" below. Decisions marked "ours" are this plan's interpretation.

---

## What was asked

The owner's request, 3 Dec 2026: "Look at the two idea prompts (Summarized and full idea lab). Please optimize ragdoll shorts then combine the two".

Asked how the two should be combined, the owner wrote: "Open to regular site with an obvious toggle to the abbreviated version".

This replaces the decision of 2 Dec 2026 that the summary is its own site and never a folder or tab of the main one. The owner's newer words win. The Ragdoll part of the request is the first plan, `2026-12-03-ragdoll-videos.md`. Either plan can be done first.

On 4 Dec 2026, while the Ragdoll plan was being carried out, the owner wrote: "make the summarized version the first one you and make sure you have adjusted accordingly". We read it as: the summarized version is the one you see first when you open the site, the full pages are behind the switch, and everything that assumed the other order is to be brought into line (this plan, the notes, and the new Ragdoll videos tab, which must read well in the summary now that it is seen first). This replaces "Open to regular site" from the day before; the obvious toggle stays.

Decisions that are ours:

- **The site's front door is the summary.** `/` shows the newest week's first summary tab (its top picks in a week with no leading section). It is the same page as `/summary/`, written to both addresses by the one build. The full pages keep their addresses, so a link to a full page that was shared before still opens that full page; the full version of the newest week starts at `/week/<week>/`.
- **The logo goes to the front door on both versions.** There is one way home, and it is the summary.
- **The words on the switch are "Summary" and "Full", in that order** (the one the site opens on comes first). They are the owner's own names for the two ("Summarized", "full idea lab"). The owner sees them on a preview before anything is published (Task 8) and can change them there.
- **The switch sits directly after the logo, on both versions,** so it does not move when you use it. It is not a tab: tabs are the week's sections.
- **The switch goes to the same thing in the other version:** a section's full page goes to that section's summary page, and an idea's summary page goes to that idea's full card.
- **Only week pages have the switch.** Research, Past weeks and the methods page have no summary, so they show none.
- **The summary lives under `/summary/`.**
- **The old address forwards** (a 302, so it can be undone). The owner decides this in Task 9; forwarding is our recommendation.
- **The code keeps the name "glance"** (`lib/glance.mjs`, the `glance/` folder). Only what a reader sees changes to "Summary". Renaming files would touch every test for no gain.

## Global Constraints

- **No git.** `D:\Claude\idea-lab-site` is not a git repository. There are no commit steps. A code task is done when `npm test` is green.
- **Git Bash commands start with** `cd "D:/Claude/idea-lab-site"`. Use `npm test`, never `node --test <folder>`.
- **Never use a Bash heredoc to write or patch a file.** Use the Write and Edit tools.
- **Other sessions may edit this project and `D:\Claude\.claude\launch.json`.** Re-read a file before editing it.
- **Deploy only through `npm run deploy`** (`-- --prod` to publish). Never a `netlify` command by hand, never `--setup` or `--rename`. The one exception is the tool Task 9 creates, which runs the Netlify CLI the same guarded way the old `deploy-glance.mjs` did.
- **Nothing in this plan goes online without the owner's yes.** Task 8 publishes the combined site only after they have seen the preview. Task 9 touches the old address only on their choice.
- **Never add a note about who can open the site** to a page, to tool output or to a reply.
- **Never print or record the site password** (`.site-pin`). Never change `site.locked`.
- **Never put on the site, in tool output or in a project doc:** anyone's private notes, name, role or reasons; a quote from a team chat.
- **`npm run week:confirm` only when the owner says, in their own words, that they looked and it is right.**
- **`PROJECTS.md` is generated.** Never hand-edit it.
- **Simple navigation is a house rule:** tabs that are pages, one way back, nothing shown twice. Adding the switch must not add a second copy of anything.

## Review Focus

1. **A full page with no summary page.** A section the summary does not show (a Shorts section, an empty one) must still get a switch, to the week's top picks, and never a dead link.
2. **An id that cannot be an address.** Today only the separate summary build refuses it, after the set is published. It must be refused by `week:check`, before.
3. **A week with no leading section** (no SSundee or SSundee Plus). The summary then opens on its top picks: `/summary/` must still be written.
4. **Every old address.** `idealab-summarized.netlify.app/<anything>` must land on the same page under `/summary/`, including an idea's page and the style sheet.
5. **The lock.** With `site.locked` on, `/summary/` must be behind the password too. Nothing in this plan turns the lock on or off.
6. **Phone width.** At 375 wide the switch is visible without scrolling sideways and is not inside the scrolling tab strip.
7. **Links that used to leave the site.** A link from a summary page to a full card is now inside the same site: it opens in the same tab and no longer says it leaves.
8. **The front door.** `/` must be the summary's front page, byte for byte the page at `/summary/`, and the full build must no longer write `/`. From `/` the switch must reach the newest week's first full page, and that full page's switch must come back to a summary page. A link to a full page shared before this change must still open the full page.
9. **A showcase tab in the summary.** The Ragdoll videos tab (a spotlight with `showcase`, `ladder`, `payoff`, `sells` and a `caution` on every idea) must have a summary tab, and each idea's summary page must show its ladder, its last shot and what to check first. A week without a showcase must build exactly as before.

---

## Summary first: what changes in the tasks (4 Dec 2026)

| Task | What is different from the task's own text |
|---|---|
| 1 | Nothing in the code. In the new test, `summaryOf(m, 'ragdoll-shorts')` stays as an example of a section the summary does not show; the fixture has no such section, so it still goes to the top picks. |
| 3 | `viewSwitch` prints **Summary first, then Full**: `part('summary', 'Summary')` before `part('full', 'Full')`. Swap the two spans in both expected strings of the first test. Nothing else in the module changes: summary pages are still recognised by an address under `/summary/`. |
| 4 | Unchanged. A full page's logo stays `href="/"`, which is now the summary's front page. |
| 5 | The summary's logo is `href="/"`, not `${BASE}/`: one way home. Every expectation of `<a class="logo" href="/summary/">` becomes `<a class="logo" href="/">`. |
| 6 | The summary build also writes the site's front page: `dist/index.html` is a copy of `dist/summary/index.html`. The test line `assert.ok(!existsSync(join(dir, 'index.html')))` becomes an equality between the two files. In `tools/build.mjs`, remove the line that wrote the full first page to `index.html` (`if (i === 0 && set === latest) write('index.html', html);`); `week/<week>/index.html` is still written. The switch check treats `/` as a summary page whose pair is the newest week's first full page. Step 8's check command should print a `Full` link for `index.html`. |
| 6a (new, before Task 7) | **A showcase idea in the summary.** In `lib/glance.mjs` carry `ladder`, `payoff` and `caution` onto an idea's tile when the idea has them; in `lib/glance-render.mjs` print the ladder (the counts as a row of steps), "Last shot" and "Check first" on the idea's summary page, under its title. Tests first, in `test/glance.test.mjs` and `test/glance-render.test.mjs`: a showcase idea's page shows the three; an ordinary idea's page is unchanged; rung text is escaped. |
| 7 | Unchanged, except that the screenshots are taken from `/` as well as from a week page. |
| 8 | The live checks read `/` as the summary: it must show the newest week, carry a switch whose link says `Full`, and that link must load a full page whose switch says `Summary`. The words to the owner (Step 4) become: the site now opens on the summary; "View: Summary / Full" after the logo goes to the full version of the same thing and back; links to full pages shared before still open them. |
| 9 | Unchanged: the old address forwards to `/summary/<the same path>`. Its front page forwards to `/`. |
| 10 | Every sentence that says the site opens on the full pages says the summary instead (the README block below, the `CLAUDE.md` row, "Done means"). Also bring the saved note about the summary into line. |

---

## File map

| File | Change | What it is for |
|---|---|---|
| `lib/glance.mjs` | modify | summary addresses move under `/summary`; `summaryOf` |
| `lib/set.mjs` | modify | `SAFE_ID` and the id rule move into the weekly check |
| `lib/views.mjs` | create | the switch: print it, read it back, check a pair of pages |
| `lib/render.mjs` | modify | full pages print the switch |
| `lib/glance-render.mjs` | modify | summary pages print the switch; same-site links |
| `lib/glance-build.mjs` | create | writes the summary into `dist/summary/`; finds dead switches |
| `tools/build.mjs` | modify | one build for both |
| `tools/build-glance.mjs` | delete | replaced by the above |
| `tools/deploy.mjs` | modify | the live checks cover the summary and the switch |
| `tools/deploy-glance.mjs` | delete | replaced by `tools/forward-summarized.mjs` |
| `tools/forward-summarized.mjs` | create | sends the old address on (run once, on the owner's word) |
| `site/style.css`, `glance/style.css` | modify | the switch's look, the same in both |
| `test/views.test.mjs` | create | tests for the switch |
| `test/glance.test.mjs`, `test/glance-render.test.mjs`, `test/shorts.test.mjs` | modify | new addresses; the switch on real pages |
| `package.json`, `README.md`, `WEEKLY.md` | modify | scripts and procedure |
| `D:\Claude\CLAUDE.md`, `D:\Claude\.claude\launch.json` | modify | the workspace's record of the two sites |

---

### Task 1: The summary's addresses move under `/summary`

**Files:**
- Modify: `lib/glance.mjs` (lines 280 to 295)
- Test: `test/glance.test.mjs`, `test/glance-render.test.mjs`

**Interfaces:**
- Consumes: nothing new.
- Produces, exported from `lib/glance.mjs`: `BASE = '/summary'`; `weekPath`, `groupPath`, `ideaPath`, `homePath`, `movedPaths` with unchanged signatures and prefixed results; `summaryOf(model, sectionId) -> string`. Every later task uses these.

- [ ] **Step 1: Write the failing tests**

In `test/glance.test.mjs`, add `summaryOf` and `BASE` to the import from `'../lib/glance.mjs'`, and add at the end of the file:

```js
test('the summary lives under /summary, and every section of the full site has a summary page to switch to', () => {
  const m = model();
  assert.equal(BASE, '/summary');
  assert.equal(summaryOf(m, 'ssundee'), '/summary/week/2026-11-30/ssundee/');
  // The All Out games are shown on the main channel's tab, so that is where their switch goes.
  assert.equal(summaryOf(m, 'all-out-games'), '/summary/week/2026-11-30/ssundee/');
  // A section the summary does not show (a Shorts section, an empty one) goes to the week's top picks.
  assert.equal(summaryOf(m, 'ragdoll-shorts'), '/summary/week/2026-11-30/');
  assert.equal(summaryOf(m, undefined), '/summary/week/2026-11-30/');
});
```

In the same file, line 60, change the expectation to the new addresses:

```js
  assert.deepEqual(movedPaths(m), [{ from: '/summary/week/2026-11-30/all-out-games/', to: '/summary/week/2026-11-30/ssundee/' }]);
```

In `test/glance-render.test.mjs`, put `/summary` in front of every address of a **summary page**. These are the lines (numbers as of 3 Dec 2026; find them again with `grep -n "/week/" test/glance-render.test.mjs`):

| Line | What it is | Change |
|---|---|---|
| 83 | a tile's link to its idea page | `\/week\/` becomes `\/summary\/week\/` |
| 145 | `homePath(m)` | `'/summary/week/2026-11-30/ssundee/'` |
| 175 | the `weeks` list handed to `topPage` | both `home` values gain `/summary` |
| 215 | the "Earlier weeks" link | `\/week\/2026-11-23` becomes `\/summary\/week\/2026-11-23` |
| 230 | tiles' links on the SSundee page | `\/week\/` becomes `\/summary\/week\/` |
| 276 to 281 | the list of every page's path | each gains `/summary` |
| 286, 290, 294, 297 | `page('...')` lookups | each gains `/summary` |
| 362 | a week with only top picks | `['/summary/week/2026-11-30/']` |

Do **not** change lines 333 to 337: those are addresses of full cards (`mainLinks`), which stay at the root.

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. `summaryOf` is not exported from `../lib/glance.mjs`.

- [ ] **Step 3: Write the code**

In `lib/glance.mjs`, replace the block from the comment line `// ---- where each page lives` down to and including the `homePath` line with:

```js
// ---- where each page lives --------------------------------------------------------------------
// The summary is part of the Idea Lab site (since 3 Dec 2026): a few plain pages a week under
// /summary. The full pages keep the root. Each week has its top picks, one page per section (the
// tabs) and one page per idea.
/** Where the summary lives on the site. Every address of a summary page starts here. */
export const BASE = '/summary';
/** The week's top picks. */
export const weekPath = (week) => `${BASE}/week/${week}/`;
/** One section of a week: a tab. */
export const groupPath = (week, groupId) => `${BASE}/week/${week}/${groupId}/`;
/** One idea's own page. A thumbnail reference has none: its tile opens the video itself. */
export const ideaPath = (week, t) => `${BASE}/week/${week}/${t.group}/${t.id}/`;
/** Where a week opens: its first tab. That is its first leading section, or its top picks in a week that has none. */
export const homePath = (model) => (model.lead ? groupPath(model.week, model.groups[0].id) : weekPath(model.week));
/**
 * The summary page that stands for a section of the full site: its own tab, or the tab its ideas are
 * shown on (the All Out games sit on the main channel's), or the week's top picks for a section the
 * summary does not show.
 */
export function summaryOf(model, sectionId) {
  const g = model.groups.find((x) => x.id === sectionId) || model.groups.find((x) => x.parts.some((p) => p.id === sectionId));
  return g ? groupPath(model.week, g.id) : weekPath(model.week);
}
```

Leave `movedPaths`, `unusableIds` and `mainLinks` as they are: they are built on the helpers above.

- [ ] **Step 4: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, one more test than before this task. If a `glance-render` test still fails on an address, it is a summary-page address the table missed: give it the `/summary` prefix.

---

### Task 2: An id that cannot be an address is refused before the set is published

**Files:**
- Modify: `lib/set.mjs` (`checkSet`), `lib/glance.mjs` (line 297)
- Test: `test/glance.test.mjs`

**Interfaces:**
- Consumes: nothing new.
- Produces: `SAFE_ID` exported from `lib/set.mjs` and imported by `lib/glance.mjs`. `checkSet` keeps its signature.

Why: an idea's id is a folder in its summary address. Today a bad one is only caught by the separate summary build, after the set is published. With one build, a bad id would stop the whole site from building. So `npm run week:check` must refuse it first.

- [ ] **Step 1: Write the failing test**

In `test/glance.test.mjs`, add `checkSet` to the imports (`import { checkSet } from '../lib/set.mjs';`) and add at the end:

```js
test('the weekly check refuses an idea id that cannot be an address', () => {
  const bad = { week: '2026-11-30', created_at: '2026-12-03T00:00:00Z', summary: 's', sections: [
    { id: 'ssundee', kind: 'lane', name: 'SSundee', title: 't', intro: 'i', ideas: [{ id: 'egg/heist', priority: 'first', title: 'A' }, { id: 'fine-id_2.0', priority: 'more', title: 'B' }] },
  ] };
  const problems = checkSet(bad);
  assert.ok(problems.some((p) => /egg\/heist: an id is part of the idea's address/.test(p)));
  assert.ok(!problems.some((p) => /fine-id_2\.0: an id is part/.test(p)));
});
```

- [ ] **Step 2: Run the test and see it fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL on the new test: no problem names `egg/heist`.

- [ ] **Step 3: Write the code**

In `lib/set.mjs`, add beside the other patterns near line 19:

```js
/** An id is a folder in a page's address and an anchor on a page: plain letters, digits, dot, dash, underscore. */
export const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
```

In `checkSet`, in the ideas loop, replace the line `if (idea.id) { if (ids.has(idea.id)) problems.push(`${idea.id}: used twice`); ids.add(idea.id); }` with:

```js
      if (idea.id) {
        if (ids.has(idea.id)) problems.push(`${idea.id}: used twice`);
        if (!SAFE_ID.test(String(idea.id))) problems.push(`${idea.id}: an id is part of the idea's address, so it is plain letters, digits, dots, dashes and underscores`);
        ids.add(idea.id);
      }
```

Make the same change to the matching line in `checkShorts` (near line 252).

In `lib/glance.mjs`, delete the line `const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;` and change the import from `./set.mjs` to `import { SAFE_ID, weekTitle } from './set.mjs';`. Keep `unusableIds`: the build still runs it as a last stop (it also catches a thumbnail picked twice).

- [ ] **Step 4: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, one more test than before this task.

---

### Task 3: The switch

**Files:**
- Create: `lib/views.mjs`
- Create: `test/views.test.mjs`

**Interfaces:**
- Consumes: nothing.
- Produces, exported from `lib/views.mjs`:
  - `viewSwitch(on, other) -> string`: `on` is `'full'` or `'summary'` (the version this page is); `other` is the address of the same thing in the other version. Returns `''` when `other` is empty.
  - `switchTo(html) -> { to, label } | null`: reads a page's switch back: where it goes and whether the link says `Full` or `Summary`.
  - `switchProblems(fullHtml, summaryHtml) -> string[]`: what is wrong with a pair of pages that should point at each other.
  - Tasks 4, 5, 6, 7 and 9 use these.

The module imports nothing, so `lib/render.mjs` and `lib/glance-render.mjs` can both import it without a circle.

- [ ] **Step 1: Write the failing tests**

Create `test/views.test.mjs`:

```js
// One site, two versions of a week's pages. The switch between them is the same two words in the
// same place on every page that has both: the one you are on is marked, the other is a plain link.
import test from 'node:test';
import assert from 'node:assert/strict';
import { switchProblems, switchTo, viewSwitch } from '../lib/views.mjs';

test('the switch names both versions in the same order, marks the one you are on and links the other', () => {
  assert.equal(viewSwitch('full', '/summary/week/2026-11-30/ssundee/'),
    '<nav class="views" aria-label="Version of this page"><span class="lbl">View</span><span aria-current="page">Full</span><a href="/summary/week/2026-11-30/ssundee/">Summary</a></nav>');
  assert.equal(viewSwitch('summary', '/week/2026-11-30/ssundee/#egg-heist'),
    '<nav class="views" aria-label="Version of this page"><span class="lbl">View</span><a href="/week/2026-11-30/ssundee/#egg-heist">Full</a><span aria-current="page">Summary</span></nav>');
});

test('a page with no other version has no switch, and an address is never read as markup', () => {
  assert.equal(viewSwitch('full', ''), '');
  assert.equal(viewSwitch('full', undefined), '');
  assert.match(viewSwitch('full', '/a"><b>'), /href="\/a&quot;&gt;&lt;b&gt;"/);
});

test('a page\'s switch can be read back', () => {
  const full = `<header>${viewSwitch('full', '/summary/week/2026-11-30/ssundee/')}</header><nav class="tabs"><a href="/weeks/">Past weeks</a></nav>`;
  assert.deepEqual(switchTo(full), { to: '/summary/week/2026-11-30/ssundee/', label: 'Summary' });
  assert.deepEqual(switchTo(viewSwitch('summary', '/week/2026-11-30/?a=1&b=2')), { to: '/week/2026-11-30/?a=1&b=2', label: 'Full' });
  assert.equal(switchTo('<nav class="tabs"><a href="/weeks/">Past weeks</a></nav>'), null);
  assert.equal(switchTo(''), null);
});

test('a pair of pages must point at each other', () => {
  const full = viewSwitch('full', '/summary/');
  const summary = viewSwitch('summary', '/');
  assert.deepEqual(switchProblems(full, summary), []);
  assert.deepEqual(switchProblems('<p>no switch</p>', summary), ['the full page has no switch to the summary']);
  assert.deepEqual(switchProblems(full, '<p>no switch</p>'), ['the summary page has no switch back to the full version']);
  // A switch that points the wrong way is as bad as none.
  assert.deepEqual(switchProblems(viewSwitch('full', '/week/2026-11-30/'), summary), ['the full page has no switch to the summary']);
  assert.deepEqual(switchProblems(full, viewSwitch('summary', '/summary/week/2026-11-30/')), ['the summary page has no switch back to the full version']);
});
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. `test/views.test.mjs` cannot find `../lib/views.mjs`.

- [ ] **Step 3: Write the code**

Create `lib/views.mjs`:

```js
// One site, two versions of a week's pages: the full one (every card, every figure) and the summary
// (pictures, a title and one number). This is the switch between them. It is the same two words in
// the same place on every page that has both, so it does not move when it is used: the version you
// are on is marked, the other is a plain link to the same thing there.
//
// This file imports nothing, so both page writers (lib/render.mjs, lib/glance-render.mjs) can use it.

/** Where the summary's addresses start. lib/glance.mjs owns the value (BASE); this is the same string, kept here so this file imports nothing. */
const SUMMARY = '/summary/';
const attr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (s) => String(s ?? '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/**
 * The switch. `on` is the version this page is ('full' or 'summary'); `other` is the address of the
 * same thing in the other version. A page with no other version gets nothing.
 */
export function viewSwitch(on, other) {
  if (!other) return '';
  const part = (key, label) => (key === on ? `<span aria-current="page">${label}</span>` : `<a href="${attr(other)}">${label}</a>`);
  return `<nav class="views" aria-label="Version of this page"><span class="lbl">View</span>${part('full', 'Full')}${part('summary', 'Summary')}</nav>`;
}

/** A page's switch, read back: where it goes and which version the link names. Null for a page with none. */
export function switchTo(html) {
  const nav = /<nav class="views"[^>]*>(?:(?!<\/nav>)[^])*<\/nav>/.exec(String(html || ''));
  const a = nav && /<a href="([^"]*)">(Full|Summary)<\/a>/.exec(nav[0]);
  return a ? { to: text(a[1]), label: a[2] } : null;
}

/** What is wrong with a full page and a summary page that should point at each other. Empty means nothing. */
export function switchProblems(fullHtml, summaryHtml) {
  const problems = [];
  const there = switchTo(fullHtml);
  if (!there || there.label !== 'Summary' || !there.to.startsWith(SUMMARY)) problems.push('the full page has no switch to the summary');
  const back = switchTo(summaryHtml);
  if (!back || back.label !== 'Full' || back.to.startsWith(SUMMARY)) problems.push('the summary page has no switch back to the full version');
  return problems;
}
```

- [ ] **Step 4: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, four more tests than before this task.

- [ ] **Step 5: Tie the two copies of the address together with a test**

`lib/views.mjs` holds `'/summary/'` so that it imports nothing; `lib/glance.mjs` owns `BASE`. Add to `test/views.test.mjs` so they cannot drift (add `import { BASE } from '../lib/glance.mjs';` at the top):

```js
test('the switch and the summary agree on where the summary lives', () => {
  assert.deepEqual(switchProblems(viewSwitch('full', `${BASE}/`), viewSwitch('summary', '/')), []);
  assert.equal(switchProblems(viewSwitch('full', '/elsewhere/'), viewSwitch('summary', '/')).length, 1);
});
```

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, five more tests than before this task.

---

### Task 4: The full pages carry the switch

**Files:**
- Modify: `lib/render.mjs` (`page` line 25; `sectionPage` line 808; `galleryPage` line 679; `shortsPage` line 773)
- Test: `test/views.test.mjs`, `test/shorts.test.mjs`

**Interfaces:**
- Consumes: `viewSwitch` from Task 3.
- Produces: `page({ title, body, nav, asof, script, views })` (new optional `views`, an HTML string, default `''`); `sectionPage(set, section, latest, { summary } = {})` (new optional fourth argument: the address of the section's summary page). Task 6 passes `summary`.

- [ ] **Step 1: Write the failing tests**

Add to `test/views.test.mjs` (add `import { page } from '../lib/render.mjs';` at the top):

```js
test('a full page prints its switch once, directly after the logo, and a page with none prints nothing', () => {
  const html = page({ title: 'SSundee', body: '<p>b</p>', nav: '<a href="/weeks/">Past weeks</a>', views: viewSwitch('full', '/summary/week/2026-11-30/ssundee/') });
  assert.equal(html.split('<nav class="views"').length - 1, 1);
  assert.match(html, /<a class="logo" href="\/">Idea<span>Lab<\/span><\/a>\s*<nav class="views"[^>]*>(?:(?!<\/nav>)[^])*<\/nav>\s*<nav class="tabs">/);
  assert.deepEqual(switchTo(html), { to: '/summary/week/2026-11-30/ssundee/', label: 'Summary' });
  assert.ok(!page({ title: 'Research', body: '', nav: '' }).includes('class="views"'));
});
```

In `test/shorts.test.mjs`, in the test named `a Shorts section compiles: ...`, add after the line `const html = sectionPage(set, s, { week: set.week });`:

```js
  assert.ok(!html.includes('class="views"'));                    // no summary address given: no switch
  assert.match(sectionPage(set, s, { week: set.week }, { summary: '/summary/week/2026-11-30/' }), /<nav class="views"[^>]*><span class="lbl">View<\/span><span aria-current="page">Full<\/span><a href="\/summary\/week\/2026-11-30\/">Summary<\/a><\/nav>/);
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. The page prints no switch.

- [ ] **Step 3: Write the code**

In `lib/render.mjs`, add to the imports at the top:

```js
import { viewSwitch } from './views.mjs';
```

Change `page`'s signature and the bar:

```js
export function page({ title, body, nav, asof = '', script = false, views = '' }) {
```

```html
<div class="bar"><div class="in">
  <a class="logo" href="/">Idea<span>Lab</span></a>
  ${views}
  <nav class="tabs">${nav}</nav>
  <div class="asof">${asof}</div>
</div></div>
```

Change `sectionPage`'s first three lines:

```js
export function sectionPage(set, section, latest, { summary = '' } = {}) {
  const views = viewSwitch('full', summary);
  if (section.kind === 'gallery') return galleryPage(set, section, latest, views);
  if (section.kind === 'shorts') return shortsPage(set, section, latest, views);
```

Give `galleryPage` and `shortsPage` a fourth parameter, `views = ''`, and add `views` to the `page({ ... })` call at the end of each. Add `views` to the `page({ ... })` call at the end of `sectionPage` too:

```js
  return page({ title: `${section.name}, ${weekTitle(set.week)}`, body, nav: navFor(set, section.id), asof: asofFor(set, latest), script: true, views });
```

Check all three were changed:

```bash
cd "D:/Claude/idea-lab-site" && grep -n "views" lib/render.mjs
```

Expected: the import, `page`'s signature and its bar line, `sectionPage`'s two lines and its `page(` call, and two lines each in `galleryPage` and `shortsPage`.

- [ ] **Step 4: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, one more test than before this task.

---

### Task 5: The summary pages carry the switch, and stop treating the full site as another site

**Files:**
- Modify: `lib/glance-render.mjs` (`out` line 65; `ASSETS` line 119; `AHEAD` line 123; `shell` line 126; `topPage` line 168; `groupPage` line 200; `ideaPage` line 243)
- Test: `test/glance-render.test.mjs`

**Interfaces:**
- Consumes: `viewSwitch` from Task 3; `BASE` from Task 1. A tile's `href` and a group's `href` (the full card and the full section, already on the model).
- Produces: `topPage`, `groupPage`, `ideaPage`, `glancePages` with unchanged signatures. Every page they return has one switch.

- [ ] **Step 1: Write the failing tests**

Add at the end of `test/glance-render.test.mjs`:

```js
test('every summary page carries one switch, back to the full version of the same thing', () => {
  const m = glanceModel(set(), { main: '' });          // one site: the full pages are at the root
  assert.match(topPage(m), /<nav class="views"[^>]*><span class="lbl">View<\/span><a href="\/week\/2026-11-30\/">Full<\/a><span aria-current="page">Summary<\/span><\/nav>/);
  const g = m.groups.find((x) => x.id === 'ssundee');
  assert.match(groupPage(m, g), /<a href="\/week\/2026-11-30\/ssundee\/">Full<\/a>/);
  const t = g.tiles.find((x) => x.id === 'egg-heist');
  assert.match(ideaPage(m, g, t), /<a href="\/week\/2026-11-30\/ssundee\/#egg-heist">Full<\/a>/);
  for (const p of glancePages(m)) {
    assert.equal(count(p.html, '<nav class="views"'), 1, p.path);
    assert.match(p.html, /<a class="logo" href="\/summary\/">Idea<span>Lab<\/span><\/a>\s*<nav class="views"/, p.path);   // the switch follows the logo, as on the full pages
  }
});

test('a link from the summary to a full card stays in the same tab and does not say it leaves', () => {
  const m = glanceModel(set(), { main: '' });
  const g = m.groups.find((x) => x.id === 'ssundee');
  const t = g.tiles.find((x) => x.id === 'egg-heist');
  const idea = ideaPage(m, g, t);
  assert.match(idea, /<p class="go"><a class="btn" href="\/week\/2026-11-30\/ssundee\/#egg-heist">The full card: beats, backing and sources<\/a>/);
  const group = groupPage(m, g);
  for (const p of g.parts) assert.match(group, new RegExp(`<p class="leave"><a href="${p.href}">`), p.id);
  for (const html of [idea, group, topPage(m)]) {
    assert.ok(!html.includes('main Idea Lab site'));
    assert.ok(!html.includes('at a glance'));
  }
  // A video still opens beside the site.
  assert.match(idea, /<a class="shot main" href="https:\/\/www\.youtube\.com\/[^"]+" target="_blank" rel="noopener"/);
});
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. The summary pages have no switch.

- [ ] **Step 3: Write the code**

In `lib/glance-render.mjs`, change the two import lines:

```js
import { esc, md } from './render.mjs';
import { BASE, groupPath, ideaPath, weekPath } from './glance.mjs';
import { viewSwitch } from './views.mjs';
```

Under the `out` helper (line 65), add a plain link for the full version of something:

```js
/** A link to the full version of the same thing. It is this site, so it opens here and carries no "leaves" arrow. */
const fuller = (href, text, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(href)}">${text}</a>`;
```

Replace `ASSETS` and `AHEAD`:

```js
const ASSETS = { css: `${BASE}/style.css`, js: `${BASE}/app.js` };
// Chrome and Edge get the next page ready while the pointer rests on a link to it (or as a finger
// goes down on it), so a tab or a card opens at once. Other browsers ignore this. It names the
// summary's own pages only: a full page, or a link that leaves the site, is never fetched ahead.
const AHEAD = `<script type="speculationrules">{"prerender":[{"where":{"href_matches":"${BASE}/*"},"eagerness":"moderate"}]}</script>`;
```

In `shell`, take the full address and print the switch. Change its signature:

```js
function shell(model, { title, active, body, weeks = [], assets = ASSETS, full = '' }) {
```

Change the title line:

```html
<title>${esc(title)} · Idea Lab summary</title>
```

Change the bar (the logo stays inside the summary, the switch follows it, and "see the latest" stays inside the summary):

```html
<header class="bar"><div class="in">
  <a class="logo" href="${BASE}/">Idea<span>Lab</span></a>
  ${viewSwitch('summary', full)}
  <nav class="tabs" aria-label="This week">${tabs(model, active)}</nav>
  <div class="asof"><b>${esc(model.title)}</b>${earlier ? ` · an earlier week · <a href="${BASE}/">see the latest</a>` : ''}</div>
</div></header>
```

Change the foot (the switch is now the way to the full site, so the foot does not repeat it):

```html
<footer class="foot">
  <p>Every picture is a video's own thumbnail. Every figure here is on the idea's full card, with where it was read.</p>
  <p><button class="theme" type="button" hidden>Dark mode</button></p>
  ${older.length ? `<p>Earlier weeks: ${older.map((w) => `<a href="${esc(w.home || weekPath(w.week))}">${esc(w.title)}</a>`).join(' · ')}</p>` : ''}
</footer>
```

Pass `full` from each page:

- `topPage`: `return shell(model, { title: ..., active: 'top', weeks, assets, full: `${model.main}/week/${model.week}/`, body: ... });`
- `groupPage`: add `full: g.href` to its `shell(...)` call.
- `ideaPage`: add `full: t.href` to its `shell(...)` call.

In `groupPage`, replace the three `leave` strings and the link that prints them:

```js
    const leave = refs ? 'The full study'
      : split ? (mosaic ? 'The case for each as a game' : `The full ${esc(g.name)} page`)
        : `${notes ? 'Why, with the figures: the' : 'The'} full section`;
```

```js
  <p class="leave">${fuller(p.href, leave)}</p>
```

In `ideaPage`, replace the `go` line:

```js
      <p class="go">${fuller(t.href, 'The full card: beats, backing and sources', 'btn')}${t.game_href ? ` ${fuller(t.game_href, 'The case for it as a game')}` : ''}</p>
```

Leave every other use of `out(...)` alone (an event's source, a video): those do leave the site.

Update the comment block at the top of the file: it is no longer its own site. Replace its first two lines with:

```js
// HTML for the Idea Lab's summary pages (the picture-led version of a week, under /summary). Plain
// strings, no framework. It prints what lib/glance.mjs hands it and nothing else: no figure is
// worked out or typed here.
```

Then look for any wording the reader would still see that treats the full pages as another site:

```bash
cd "D:/Claude/idea-lab-site" && grep -n "main Idea Lab site\|at a glance\|main site" lib/glance-render.mjs lib/glance.mjs
```

Expected: matches only inside `//` and `/** */` comments. A match inside a string that is printed on a page (a heading, a line under a heading, a title) is reworded so it no longer names another site: for example "on the main site" becomes "on the full page".

- [ ] **Step 4: Bring the older tests in line**

Run: `cd "D:/Claude/idea-lab-site" && npm test`

The two new tests pass. Some older assertions in `test/glance-render.test.mjs` describe the separate site and now fail. Change each to the rule on the right:

| The old assertion | The rule now |
|---|---|
| `/<a class="logo" href="\/">/` (near line 214) | `/<a class="logo" href="\/summary\/">/` |
| the `leave` link has `target="_blank" rel="noopener"` (near line 221) | a plain link: `<p class="leave"><a href="...">` with no `target` |
| any match on `at a glance`, `Idea Lab at a glance` or `The full Idea Lab site` | the title ends `· Idea Lab summary`; the foot has no link to the full site |
| any match on the `go` button having `target="_blank"` | a plain link, as in the new test |
| any match on `"href_matches":"/*"` | `"href_matches":"/summary/*"` |
| any match on `href="/style.css` or `src="/app.js` | `/summary/style.css`, `/summary/app.js` |

Do not loosen an assertion to make it pass. If a failure is not in this table, read it: it is either another address that needs `/summary` (Task 1's rule) or a real break.

- [ ] **Step 5: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, two more tests than before this task.

---

### Task 6: One build writes both

**Files:**
- Create: `lib/glance-build.mjs`
- Modify: `tools/build.mjs`
- Delete: `tools/build-glance.mjs`, the folder `dist-glance/`
- Modify: `package.json`
- Test: `test/glance-render.test.mjs`

**Interfaces:**
- Consumes: `glanceModel`, `summaryOf`, `unusableIds`, `mainLinks`, `homePath`, `movedPaths`, `BASE` (Task 1); `glancePages` (Task 5); `switchTo` (Task 3); `sectionPage(..., { summary })` (Task 4).
- Produces, exported from `lib/glance-build.mjs`:
  - `writeSummary(dist, models, src) -> { pages, redirects, headers }`: writes every summary page under `dist/summary/`, copies the two files from `src`, and returns the lines the build adds to `_redirects` and `_headers`.
  - `lostSwitches(dist) -> [{ page, to }]`: every built page whose switch points at nothing.

- [ ] **Step 1: Write the failing tests**

In `test/glance-render.test.mjs`, extend the imports: add `existsSync, readFileSync` to the `node:fs` import, add `import { fileURLToPath } from 'node:url';`, and add:

```js
import { lostSwitches, writeSummary } from '../lib/glance-build.mjs';
import { viewSwitch } from '../lib/views.mjs';
```

Add at the end of the file:

```js
const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'glance');

test('the build writes the summary under /summary: its pages, its front page, its two files, and old addresses sent on', () => {
  const dir = mkdtempSync(join(tmpdir(), 'summary-'));
  try {
    const m = glanceModel(set(), { main: '' });
    const out = writeSummary(dir, [m], SRC);
    const at = (p) => join(dir, p, 'index.html');
    for (const p of ['/summary/', '/summary/week/2026-11-30/', '/summary/week/2026-11-30/ssundee/', '/summary/week/2026-11-30/ssundee/ao-bloop/']) assert.ok(existsSync(at(p)), p);
    assert.ok(existsSync(join(dir, 'summary', 'style.css')) && existsSync(join(dir, 'summary', 'app.js')));
    assert.ok(!existsSync(join(dir, 'index.html')));            // the site's own front page is not the summary's to write
    assert.equal(readFileSync(at('/summary/'), 'utf8'), readFileSync(at(homePath(m)), 'utf8'));
    assert.match(readFileSync(at('/summary/'), 'utf8'), /href="\/summary\/style\.css\?v=[0-9a-f]{10}"/);
    assert.deepEqual(out.redirects, ['/summary/week/2026-11-30/all-out-games/* /summary/week/2026-11-30/ssundee/:splat 302']);
    assert.deepEqual(out.headers.filter((l) => l.startsWith('/')), ['/summary/style.css', '/summary/app.js']);
    assert.equal(out.pages, glancePages(m).length + 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a week with no leading section still gets a summary front page: its top picks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'summary-'));
  try {
    const m = glanceModel({ week: W, sections: set().sections.slice(1) }, { main: '' });
    writeSummary(dir, [m], SRC);
    assert.equal(readFileSync(join(dir, 'summary', 'index.html'), 'utf8'), readFileSync(join(dir, weekPath(W), 'index.html'), 'utf8'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a switch that points at nothing is found, and one that lands is not', () => {
  const dir = mkdtempSync(join(tmpdir(), 'switch-'));
  const put = (path, html) => { const f = join(dir, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
  try {
    put('/week/2026-11-30/ssundee/', `${viewSwitch('full', '/summary/week/2026-11-30/ssundee/')}<div id="egg-heist"></div>`);
    put('/summary/week/2026-11-30/ssundee/', viewSwitch('summary', '/week/2026-11-30/ssundee/'));
    put('/summary/week/2026-11-30/ssundee/egg-heist/', viewSwitch('summary', '/week/2026-11-30/ssundee/#egg-heist'));
    put('/research/', '<p>no switch here</p>');
    assert.deepEqual(lostSwitches(dir), []);
    put('/summary/week/2026-11-30/ssundee/gone/', viewSwitch('summary', '/week/2026-11-30/ssundee/#no-such-card'));
    put('/week/2026-11-30/ragdoll/', viewSwitch('full', '/summary/week/2026-11-30/ragdoll/'));
    assert.deepEqual(lostSwitches(dir).sort((a, b) => a.page.localeCompare(b.page)), [
      { page: '/summary/week/2026-11-30/ssundee/gone/', to: '/week/2026-11-30/ssundee/#no-such-card' },
      { page: '/week/2026-11-30/ragdoll/', to: '/summary/week/2026-11-30/ragdoll/' },
    ]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: FAIL. `../lib/glance-build.mjs` does not exist.

- [ ] **Step 3: Write `lib/glance-build.mjs`**

```js
// Writes the summary pages (lib/glance.mjs, lib/glance-render.mjs) into the site's folder, under
// /summary, and checks that every switch between the two versions lands on a page. No network.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { BASE, homePath, movedPaths } from './glance.mjs';
import { glancePages } from './glance-render.mjs';
import { switchTo } from './views.mjs';

/**
 * @param dist    the folder the site is built into
 * @param models  one glanceModel per published week, oldest first
 * @param src     the folder holding the summary's style.css and app.js
 * @returns { pages, redirects, headers }: how many pages were written, and the lines the build adds
 *          to the site's _redirects and _headers files
 */
export function writeSummary(dist, models, src) {
  const home = join(dist, BASE);
  mkdirSync(home, { recursive: true });
  for (const f of ['style.css', 'app.js']) cpSync(join(src, f), join(home, f));
  // Each page asks for the two files with a mark of the file's content in the address
  // ("/summary/style.css?v=1a2b3c"). A changed file has a new address, so a browser may keep each for
  // a year: going from tab to tab then asks the server for the page alone.
  const mark = (f) => createHash('sha1').update(readFileSync(join(src, f))).digest('hex').slice(0, 10);
  const assets = { css: `${BASE}/style.css?v=${mark('style.css')}`, js: `${BASE}/app.js?v=${mark('app.js')}` };
  const write = (path, html) => { const file = join(dist, path, 'index.html'); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, html); };
  const weeks = models.map((m) => ({ week: m.week, title: m.title, home: homePath(m) })).reverse();
  const latest = models.at(-1);
  let pages = 0;
  for (const m of models) {
    for (const p of glancePages(m, { weeks, assets })) {
      write(p.path, p.html); pages += 1;
      // The newest week's first tab (or its top picks, in a week with no leading section) is the summary's front page too.
      if (m === latest && p.path === homePath(m)) { write(`${BASE}/`, p.html); pages += 1; }
    }
  }
  // A section shown on another section's tab (the All Out games, on the main channel's) had a tab of
  // its own once. Its old address, and its ideas' under it, is sent on.
  const redirects = models.flatMap((m) => movedPaths(m)).map((r) => `${r.from}* ${r.to}:splat 302`);
  const keep = '  Cache-Control: public, max-age=31536000, immutable';
  return { pages, redirects, headers: [`${BASE}/style.css`, keep, `${BASE}/app.js`, keep] };
}

/** Every built page whose switch points at nothing (no page there, or no such card on it): [{ page, to }]. There must be none. */
export function lostSwitches(dist) {
  const lost = [];
  const seen = new Map();
  const read = (path) => { if (!seen.has(path)) { const f = join(dist, path, 'index.html'); seen.set(path, existsSync(f) ? readFileSync(f, 'utf8') : null); } return seen.get(path); };
  const walk = (dir, at) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { walk(join(dir, e.name), `${at}${e.name}/`); continue; }
      if (e.name !== 'index.html') continue;
      const sw = switchTo(readFileSync(join(dir, e.name), 'utf8'));
      if (!sw) continue;
      const [path, anchor = ''] = sw.to.split('#');
      const html = path.startsWith('/') ? read(path.split('?')[0]) : null;
      if (html == null || (anchor && !html.includes(`id="${anchor}"`))) lost.push({ page: at, to: sw.to });
    }
  };
  walk(dist, '/');
  return lost;
}
```

- [ ] **Step 4: Run the tests and see them pass**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, three more tests than before this task.

- [ ] **Step 5: Wire it into `tools/build.mjs`**

Re-read `tools/build.mjs` first: the Ragdoll videos plan also edits it (it adds a `redirects` list and a `_redirects` write).

Add to the imports:

```js
import { glanceModel, mainLinks, summaryOf, unusableIds } from '../lib/glance.mjs';
import { lostSwitches, writeSummary } from '../lib/glance-build.mjs';
```

Directly after `const latest = sets.at(-1);`, and **before** the line that empties `dist/`, add:

```js
// The summary of each week (the picture-led version, under /summary), from the same sets. The full
// pages are at the root of the same site, so their addresses carry no site name.
const models = new Map(sets.map((set) => [set.week, glanceModel(set, { main: '' })]));
// A section's and an idea's id are folders in its summary address. week:check refuses a bad one;
// this is the last stop, before anything already built is thrown away.
for (const m of models.values()) {
  const bad = unusableIds(m);
  if (bad.length) { console.error(`Not built: week ${m.week} has ${bad.length === 1 ? 'an id' : 'ids'} that cannot be an address (used twice, or not plain letters, digits, dots and dashes): ${bad.join(', ')}`); process.exit(1); }
}
```

In the loop numbered `// 1. Every week, every section.`, give each page its summary's address:

```js
    const html = sectionPage(set, section, latest, { summary: summaryOf(models.get(set.week), section.id) });
```

After that block (after the `weeks/index.html` write), write the summary and the two site files. If the file already holds the Ragdoll plan's `const redirects = ...` and its `writeFileSync(join(DIST, '_redirects'), ...)`, change that `const` to start the list below and delete its separate write, so `_redirects` is written once:

```js
// 1b. The summary of every week, under /summary.
const summary = writeSummary(DIST, [...models.values()], join(ROOT, 'glance'));
pages += summary.pages;
// One _redirects file for the site: a section renamed inside a week (if any), then the summary's own.
const redirects = [
  ...sets.flatMap((set) => (typeof movedSections === 'function' ? movedSections(set) : []).map((r) => `/week/${set.week}/${r.from}/* /week/${set.week}/${r.to}/ 302`)),
  ...summary.redirects,
];
if (redirects.length) writeFileSync(join(DIST, '_redirects'), `${redirects.join('\n')}\n`);
// netlify.toml already tells search engines to leave every page out. This adds only what the summary's two files need.
writeFileSync(join(DIST, '_headers'), `${summary.headers.join('\n')}\n`);
```

`typeof movedSections === 'function'` is there only so this step reads the same whichever plan ran first. Once you can see the file: if `movedSections` is imported (the Ragdoll plan is done), write the first spread plainly as `...sets.flatMap((set) => movedSections(set).map(...))`; if it is not, leave that spread out and keep only `...summary.redirects`. Do not leave the `typeof` test in the file.

Directly before the final `console.log(...)`, add the last check:

```js
// Every switch between the two versions, and every "full card" link from the summary, must land.
const lost = lostSwitches(DIST);
const cards = [...models.values()].flatMap((m) => mainLinks(m)).filter((l) => {
  const f = join(DIST, l.path, 'index.html');
  return !existsSync(f) || (l.anchor && !readFileSync(f, 'utf8').includes(`id="${l.anchor}"`));
});
if (lost.length || cards.length) {
  console.error(`Not built: ${lost.length + cards.length} link${lost.length + cards.length === 1 ? '' : 's'} between the full pages and the summary land on nothing:\n${[...lost.map((l) => `  ${l.page} -> ${l.to}`), ...cards.map((l) => `  ${l.who}: ${l.path}${l.anchor ? `#${l.anchor}` : ''}`)].slice(0, 20).join('\n')}`);
  rmSync(DIST, { recursive: true, force: true });
  process.exit(1);
}
```

Change the final line so it says what was built:

```js
console.log(`Built ${pages} pages into dist/ (${sets.length} week${sets.length === 1 ? '' : 's'}, ${pieces.length} research pieces, ${summary.pages} of them the summary under /summary). Latest: week of ${latest.week}.`);
```

Change the comment at the top of the file to: `// Build the whole site into dist/ from the compiled sets and the research archive: the full pages at the root and the summary under /summary. No network.`

- [ ] **Step 6: Build and read the result**

Run: `cd "D:/Claude/idea-lab-site" && npm run build`
Expected: `Built N pages into dist/ (... of them the summary under /summary). Latest: week of 2026-11-30.` and no "Not built" line.

```bash
cd "D:/Claude/idea-lab-site" && ls dist/summary | head && cat dist/_redirects && cat dist/_headers && node -e "import('./lib/views.mjs').then(v=>{const fs=require('fs');for(const p of ['index.html','summary/index.html','week/2026-11-30/all-out-games/index.html'])console.log(p,JSON.stringify(v.switchTo(fs.readFileSync('dist/'+p,'utf8'))))})"
```

Expected: `dist/summary/` holds `index.html`, `style.css`, `app.js` and `week/`; `_redirects` holds the All Out games line (and the Ragdoll line if that plan is done); `_headers` holds the two files; and the three switches read:

- `index.html` goes to `/summary/week/2026-11-30/ssundee/`, label `Summary`
- `summary/index.html` goes to `/week/2026-11-30/ssundee/`, label `Full`
- `week/2026-11-30/all-out-games/index.html` goes to `/summary/week/2026-11-30/ssundee/`, label `Summary`

If the build stops on "would publish something private", the leak gate found a private word in a summary page. It ran on these same pages in the old build, so this is not expected: read the file it names before changing anything.

- [ ] **Step 7: Remove the separate build**

Check nothing else uses it:

```bash
cd "D:/Claude/idea-lab-site" && grep -rn "build-glance\|dist-glance" --include=*.mjs --include=*.json --include=*.md --include=*.toml --include=*.cmd . | grep -v node_modules | grep -v "docs/superpowers"
```

Expected: only `tools/build-glance.mjs` itself, `tools/deploy-glance.mjs`, `package.json`, `README.md` and `WEEKLY.md` (the last three are edited below and in Task 10; `deploy-glance.mjs` goes in Task 9). If anything else names them, stop and read it.

Then delete `tools/build-glance.mjs` and the folder `dist-glance/` (built output, remade by nothing now):

```powershell
Remove-Item -LiteralPath "D:\Claude\idea-lab-site\tools\build-glance.mjs" -Confirm:$false; Remove-Item -LiteralPath "D:\Claude\idea-lab-site\dist-glance" -Recurse -Force -Confirm:$false
```

In `package.json`, delete the two scripts `"glance"` and `"glance:dev"`. Leave `"glance:deploy"` until Task 9.

- [ ] **Step 8: Run the tests**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, the same count as after Step 4.

---

### Task 7: The switch looks the same in both versions and fits a phone

**Files:**
- Modify: `site/style.css`, `glance/style.css`

**Interfaces:**
- Consumes: the markup of Task 3 (`nav.views`, `.lbl`, `a`, `span[aria-current]`).
- Produces: nothing code depends on.

- [ ] **Step 1: Add the styles to both sheets**

Append to `site/style.css`:

```css
/* The switch between the two versions of a week's pages (added 3 Dec 2026). The same words in the
   same place on every page that has both, directly after the logo. */
.views { display: inline-flex; align-items: center; gap: 2px; flex: none; padding: 3px; background: var(--bg); border: 1px solid var(--line); border-radius: 99px; font: 600 13px var(--body); white-space: nowrap; }
.views .lbl { color: var(--muted); font-weight: 500; padding: 0 5px 0 9px; }
.views a, .views span[aria-current] { padding: 5px 13px; border-radius: 99px; }
.views a { color: var(--ink); }
.views a:hover { background: var(--surface); text-decoration: none; }
.views span[aria-current] { background: var(--ink); color: var(--surface); }
@media (max-width: 560px) { .views .lbl { display: none; } }
```

Append the same block to `glance/style.css`. Both sheets define `--bg`, `--surface`, `--ink`, `--muted`, `--line` and `--body`, and the summary's dark mode redefines them, so the block works in dark mode as written.

In `glance/style.css`, the bar becomes two rows at 1000 wide and narrower (the logo and the week, then the tabs). The switch belongs on the first row. In the `@media (max-width: 1000px)` block, the rule `.logo { flex: 1 1 auto; }` makes the logo take the spare width; change it so the switch sits beside the logo and the week is pushed to the right:

```css
  .logo { flex: none; }
  .asof { margin-left: auto; }
```

- [ ] **Step 2: Build and look, wide and narrow**

Run: `cd "D:/Claude/idea-lab-site" && npm run build`

Start the preview with the `idea-lab-site` launch entry (port 5195). Open each of these at 1280 wide and at 375 wide, and take a screenshot of each:

- `http://localhost:5195/` (a full page)
- `http://localhost:5195/summary/` (a summary page)
- `http://localhost:5195/summary/week/2026-11-30/ssundee/egg-heist/` (an idea's summary page; use any idea id the SSundee summary lists)

Check on every screenshot:

- the switch is on the first row of the bar, directly after the logo, in the same place on the full page and the summary page;
- the version you are on is the filled one;
- at 375 wide nothing scrolls sideways (`document.documentElement.scrollWidth <= window.innerWidth`, read with the browser's JavaScript tool), and the switch is not inside the scrolling tab strip;
- in the summary's dark mode (the button in the foot) the switch is still readable.

If the week label no longer fits on the first row at 375 wide, it may wrap beneath; the switch may not.

- [ ] **Step 3: Use the switch**

On `http://localhost:5195/`, click "Summary": the page that opens is the SSundee summary. Click "Full": the SSundee full page. Open an idea in the summary and click "Full": the page opens at that idea's card (the address ends `#<idea id>`). Open the All Out games full tab and click "Summary": the SSundee summary (where those games are shown). Open Research: there is no switch.

Reset the preview's size to desktop when done.

---

### Task 8: The live checks cover both, then a preview, then the owner's yes

**Files:**
- Modify: `tools/deploy.mjs` (`lockHolds` line 123, `openHolds` line 146)

**Interfaces:**
- Consumes: `switchProblems` from Task 3.
- Produces: a deploy that refuses to publish a site whose two versions do not point at each other.

- [ ] **Step 1: Check the lock covers the summary**

Open `lock/gate.js` and read its `config`. Expected: `path: "/*"` (the lock is in front of every address, so `/summary/` is behind it with no change). If the path is narrower than `/*`, stop and tell the owner: do not change the lock.

- [ ] **Step 2: Add the checks**

In `tools/deploy.mjs`, add to the imports:

```js
import { switchProblems } from '../lib/views.mjs';
```

In `openHolds`, replace the path list and add the pair check before the `noindex` line:

```js
  for (const path of ['/research/', '/style.css', '/outliers/runs.json', '/weeks/', '/summary/style.css', '/summary/app.js']) {
    const r = await get(path);
    if (r.status !== 200) problems.push(`${path} answered ${r.status} (expected 200)`);
  }
  // The two versions of the newest week must point at each other.
  const sum = await get('/summary/');
  if (sum.status !== 200) problems.push(`/summary/ answered ${sum.status} (expected 200)`);
  else problems.push(...switchProblems(front, await sum.text()));
```

In `lockHolds`, add `/summary/` to the list of addresses that must answer 401 without a password:

```js
  for (const path of ['/research/', '/style.css', '/outliers/runs.json', '/weeks/', '/summary/']) {
```

and, inside the `else` branch where the signed-in front page is read, add after the line that tests `BRAND`:

```js
    const sum = await get('/summary/', { cookie });
    if (sum.status !== 200) problems.push(`signed in, but /summary/ answered ${sum.status}`);
    else problems.push(...switchProblems(front, await sum.text()));
```

- [ ] **Step 3: Run the tests**

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS, the same count as after Task 6.

- [ ] **Step 4: Send a preview**

Run: `cd "D:/Claude/idea-lab-site" && npm run deploy`
Expected: `Preview is up and passed its checks (no password): https://<preview address>` and `Not published.`

Check the summary's two files are sent as files a browser may keep, and an old summary tab address is sent on:

```bash
curl -s -o /dev/null -D - "<preview address>/summary/style.css" | grep -i "cache-control"
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" "<preview address>/summary/week/2026-11-30/all-out-games/"
```

Expected: a `cache-control` line with `immutable`, then `302` and an address ending `/summary/week/2026-11-30/ssundee/`.

- [ ] **Step 5: Show the owner and wait for their yes**

Give the owner the preview address, as a link and as a runnable block (`explorer.exe "<preview address>"`), with three lines: the site opens on the full pages as before; the "View: Full | Summary" switch after the logo goes to the summary of the same thing and back; nothing else on the full pages has changed. Ask whether to publish it, and whether "Full" and "Summary" are the words they want.

Do not publish before they answer. If they want other words, change the two labels in `viewSwitch` and the two in `switchTo`'s pattern (`lib/views.mjs`), update the tests' expected strings, rebuild, and send a new preview.

- [ ] **Step 6: Publish, on their yes**

Run: `cd "D:/Claude/idea-lab-site" && npm run deploy -- --prod`
Expected: `Published and checked (no password): https://the-idealab.netlify.app`. If the live checks fail the tool puts the previous version back by itself: report what it printed and stop.

Then ask the owner to look at the live site and say whether it is right. Run `npm run week:confirm` only on their word.

---

### Task 9: The old Summarized address

**Files:**
- Create: `tools/forward-summarized.mjs`
- Delete: `tools/deploy-glance.mjs`
- Modify: `package.json`

**Interfaces:**
- Consumes: `switchTo` from Task 3; the old site's own Netlify link in `glance/.siteid` and `glance/.netlify/state.json`.
- Produces: `npm run summary:forward`.

Do this task only after Task 8, Step 6: the new pages must be live before the old address points at them.

- [ ] **Step 1: Ask the owner what the old address should do**

`https://idealab-summarized.netlify.app` still shows the week as it was last published there, and nothing updates it any more. Ask the owner to choose one:

1. **Forward it (recommended).** Every old address lands on the same page under `https://the-idealab.netlify.app/summary/`. A kept link keeps working. It can be undone.
2. **Leave it.** It stays as it is and goes stale.
3. **Take it down.** That is done by the owner in the Netlify dashboard (Site configuration, then Delete this site). We do not delete a site for them.

On 2 or 3: skip to Step 6 (the old tools are still removed). On 1: carry on.

- [ ] **Step 2: Write the tool**

Create `tools/forward-summarized.mjs`:

```js
// Send the old "at a glance" address on to the summary inside the main site. Run on the owner's word.
//
//   node tools/forward-summarized.mjs            a preview address, checked
//   node tools/forward-summarized.mjs --prod     preview first; only if it passes, the old address starts forwarding
//
// The summary used to be its own Netlify site (glance/.siteid). Since 3 Dec 2026 it is part of the
// main site, under /summary. This publishes three small files to the OLD site and nothing else: every
// address on it answers with a 302 to the same page under <main>/summary. It refuses to run unless the
// live main site already serves the summary, so the old address never points at nothing. A 302 can be
// undone: publish something else to the old site, or put back an earlier deploy in the Netlify dashboard.
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, config } from '../lib/ledger.mjs';
import { switchTo } from '../lib/views.mjs';

const prod = process.argv.includes('--prod');
const HOME = join(ROOT, 'glance');            // the old site's own folder: its Netlify link lives here
const OUT = join(ROOT, 'dist-forward');       // what is published to it
const siteIdFile = join(HOME, '.siteid');
const stateFile = join(HOME, '.netlify', 'state.json');
const mainIdFile = join(ROOT, '.siteid');
const MAIN = `https://${config.site.name}.netlify.app`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const fail = (msg) => { console.error(`\n${msg}`); process.exit(1); };
const list = (items) => items.map((p) => `  - ${p}`).join('\n');

// The Netlify CLI is run through node directly, with no shell in between, and always from glance/.
const cliEntry = (() => {
  try {
    const entry = join(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(), 'netlify-cli', 'bin', 'run.js');
    return existsSync(entry) ? entry : null;
  } catch { return null; }
})();
if (!cliEntry) fail('Could not find the Netlify CLI. Install it with: npm install -g netlify-cli');
const netlify = (items) => execFileSync(process.execPath, [cliEntry, ...items], { cwd: HOME, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 10 * 60 * 1000, stdio: ['ignore', 'pipe', 'pipe'] });
const said = (err) => `${err.stderr || ''}${err.stdout || ''}`.trim().split(/\r?\n/).filter(Boolean).slice(-3).join(' | ');
const lastJson = (out) => { const i = out.lastIndexOf('\n{'); return JSON.parse(i === -1 ? out.slice(out.indexOf('{')) : out.slice(i + 1)); };

// ---- preflight: the same guards the old deploy had, so this can only ever reach the old site ----
if (!existsSync(siteIdFile)) fail('No glance/.siteid: there is no old site to forward.');
const siteId = readFileSync(siteIdFile, 'utf8').trim();
const mainId = existsSync(mainIdFile) ? readFileSync(mainIdFile, 'utf8').trim() : '';
if (!UUID.test(siteId)) fail('glance/.siteid does not hold a site id.');
if (siteId === mainId) fail('glance/.siteid names the MAIN site. Not deploying.');
if (!existsSync(stateFile)) fail('glance/ has no .netlify/state.json of its own, so Netlify could use another folder\'s link and deploy to the WRONG site. Not deploying.');
if (JSON.parse(readFileSync(stateFile, 'utf8')).siteId !== siteId) fail('glance/.netlify/state.json and glance/.siteid name different sites. Not deploying.');

// ---- the main site must already serve the summary -------------------------------------------
const there = await fetch(new URL('/summary/', MAIN), { redirect: 'manual' });
const html = there.status === 200 ? await there.text() : '';
if (there.status !== 200 || switchTo(html)?.label !== 'Full') {
  fail(`${MAIN}/summary/ answered ${there.status}${there.status === 200 ? ' without the switch back to the full version' : ''}, so the old address would point at nothing. Publish the main site first (npm run deploy -- --prod). Nothing was sent.`);
}

// ---- what is published: three small files ----------------------------------------------------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, '_redirects'), `/* ${MAIN}/summary/:splat 302!\n`);
writeFileSync(join(OUT, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n  Referrer-Policy: no-referrer\n');
writeFileSync(join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Idea Lab</title><p><a href="${MAIN}/summary/">The Idea Lab summary is here now.</a></p>\n`);

// ---- deploy and check -----------------------------------------------------------------------
const newestWeek = readdirSync(join(ROOT, 'sets')).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().at(-1)?.slice(0, 10);
async function holds(base) {
  const problems = [];
  const paths = ['/', '/style.css', ...(newestWeek ? [`/week/${newestWeek}/`, `/week/${newestWeek}/ssundee/`] : [])];
  for (const path of paths) {
    const want = `${MAIN}/summary${path}`;
    const r = await fetch(new URL(path, base), { redirect: 'manual' });
    const to = r.headers.get('location') || '';
    if (r.status !== 302 || to !== want) problems.push(`${path} answered ${r.status}${to ? ` to ${to}` : ''} (expected 302 to ${want})`);
  }
  return problems;
}
function deploy(live) {
  const d = lastJson(netlify(['deploy', '--site', siteId, '--dir', OUT, '--no-build', '--json', '--message', live ? 'forward-to-summary' : 'preview', ...(live ? ['--prod'] : [])]));
  if ((d.site_id || siteId) !== siteId) fail(`Netlify answered for another site (${d.site_id}). Stop and look.`);
  return live ? (d.ssl_url || d.url) : d.deploy_url;
}
const publishedDeploy = () => { try { return JSON.parse(netlify(['api', 'getSite', '--data', JSON.stringify({ site_id: siteId })])).published_deploy?.id || null; } catch { return null; } };

let preview;
try { preview = deploy(false); } catch (err) { fail(`The preview could not be sent. Nothing was published.\n${said(err)}`); }
if (!preview) fail('Netlify did not return a preview address.');
const first = await holds(preview);
if (first.length) fail(`The preview is up but FAILED its checks, so nothing was published:\n${list(first)}\nPreview: ${preview}`);
console.log(`Preview is up and forwards as expected: ${preview}`);
if (!prod) { rmSync(OUT, { recursive: true, force: true }); console.log('Not published. Run again with --prod to start forwarding the old address.'); process.exit(0); }

const before = publishedDeploy();
let live;
try { live = deploy(true); } catch (err) { fail(`The publish could not be sent. What was live before is still live.\n${said(err)}`); }
const after = await holds(live);
rmSync(OUT, { recursive: true, force: true });
if (after.length) {
  let undone = false;
  if (before) { try { netlify(['api', 'restoreSiteDeploy', '--data', JSON.stringify({ site_id: siteId, deploy_id: before })]); undone = true; } catch { /* reported below */ } }
  fail(undone
    ? `The old address FAILED its checks after the publish, so what was there before was put back.\n${list(after)}`
    : `PUBLISHED, but the old address FAILED its checks and what was there before could NOT be put back. Fix this in the Netlify dashboard (Deploys, then publish the previous deploy):\n${list(after)}\nLive: ${live}`);
}
console.log(`The old address now forwards to ${MAIN}/summary/: ${live}`);
```

- [ ] **Step 3: Add the script and send a preview**

In `package.json`, replace the `"glance:deploy"` script with:

```json
  "summary:forward": "node tools/forward-summarized.mjs",
```

Run: `cd "D:/Claude/idea-lab-site" && npm run summary:forward`
Expected: `Preview is up and forwards as expected: https://...` and `Not published.` If it says the main site's `/summary/` did not answer, Task 8, Step 6 has not happened yet: stop here.

- [ ] **Step 4: Start forwarding, on the owner's choice in Step 1**

Run: `cd "D:/Claude/idea-lab-site" && npm run summary:forward -- --prod`
Expected: `The old address now forwards to https://the-idealab.netlify.app/summary/: https://idealab-summarized.netlify.app`

- [ ] **Step 5: Check an old idea address by hand**

```bash
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" "https://idealab-summarized.netlify.app/week/2026-11-30/ssundee/egg-heist/"
```

Expected: `302 https://the-idealab.netlify.app/summary/week/2026-11-30/ssundee/egg-heist/` (use any idea id the SSundee summary lists). Then open that address in the browser and see the idea's summary page.

- [ ] **Step 6: Remove the old deploy tool**

Whatever the owner chose, the old site is never deployed to as a summary again. Delete `tools/deploy-glance.mjs`:

```powershell
Remove-Item -LiteralPath "D:\Claude\idea-lab-site\tools\deploy-glance.mjs" -Confirm:$false
```

If the owner chose 2 or 3 in Step 1, also delete the `"glance:deploy"` script from `package.json` and do not create `tools/forward-summarized.mjs`.

Keep the `glance/` folder: it holds the summary's `style.css` and `app.js`, which the build reads, and (for choice 1) the old site's Netlify link.

Run: `cd "D:/Claude/idea-lab-site" && npm test`
Expected: PASS.

---

### Task 10: Write it down

**Files:**
- Modify: `README.md` (the command table near lines 58 to 62; the section "At a glance (the picture-led version)", line 86; any later mention near line 358)
- Modify: `WEEKLY.md` (steps 7 to 9, lines 122 to 128)
- Modify: `D:\Claude\CLAUDE.md` (the "Idea Lab site" row of the Project Quick Reference table)
- Modify: `D:\Claude\.claude\launch.json` (the `idea-lab-glance` entry)

**Interfaces:**
- Consumes: everything above.
- Produces: the record the weekly task and later sessions read.

- [ ] **Step 1: `README.md`**

- In the command table, delete the rows for `npm run glance`, `npm run glance:dev` and `npm run glance:deploy`. If the owner chose to forward the old address, add a row: `| npm run summary:forward | Sends the old Summarized address on to /summary on this site. Run once, on the owner's word. |`
- Change the test count in the `npm test` row to the number `npm test` prints now.
- Replace the opening paragraph of "At a glance (the picture-led version)" (the one that says it is its own site, independent of the main one) with:

```markdown
## The summary (the picture-led version)

The same published sets, cut down to pictures, a title, one line and one number per idea. Since
3 Dec 2026 it is part of this site (the owner's decision: "Open to regular site with an obvious toggle
to the abbreviated version"): `npm run build` writes it to `dist/summary/`, and `npm run deploy`
publishes it with everything else, so it changes whenever the weekly set does.

- **The switch.** Every week page of the full site has "View: Summary | Full" directly after the
  logo, and every summary page has the same switch in the same place. It goes to the same thing in
  the other version: a section to that section's summary, an idea's summary page to its full card.
  A section the summary does not show goes to the week's top picks. Research, Past weeks and the
  methods page have no summary and no switch. The switch is `lib/views.mjs`.
- **The site opens on the summary** (the owner, 4 Dec 2026). `/` is the newest week's first summary
  tab, the same page as `/summary/`. The full pages keep their addresses: the newest week's full
  version starts at `/week/<week>/`. The logo goes to `/` from both versions.
- **The build refuses a dead switch.** If a switch, or a "full card" link from the summary, would
  land on nothing, `npm run build` stops and says which.
- **The old address.** The summary was its own site for a day (https://idealab-summarized.netlify.app).
  What that address does now is recorded in the line below.
```

Under it, add one line saying what the owner chose in Task 9, Step 1 (forwards to `/summary/` since the date it was done; or left as it was; or taken down by the owner).

Keep the rest of that section (how getting around the summary works: tabs that are pages, a card opens its idea's page). Change "at a glance" to "the summary" where it names the site, and remove sentences that say the main site's build, header and deploy do not touch it.

- Near line 358, correct any sentence that still describes two sites.

- [ ] **Step 2: `WEEKLY.md`**

In steps 7 to 9, add one sentence to step 7 (after "rebuilds `dist/`"): "The same build writes the summary of every week under `dist/summary/`; there is nothing separate to build or publish." In step 8, add: "Use the switch after the logo once in each direction." Remove any sentence that says the weekly run does not build or republish the summary.

- [ ] **Step 3: `D:\Claude\CLAUDE.md`**

Re-read the "Idea Lab site" row first (other sessions edit this file). In that row, replace the passage that starts `A picture-led draft of the same sets ("at a glance"` and ends `the weekly runs do not republish it yet.` with:

```markdown
A picture-led summary of the same sets is part of this site since 2026-12-03 (the owner's decision, replacing the 2026-12-02 one that kept it separate): it builds to `dist/summary/` with the main build, the site opens on it (the owner, 2026-12-04: `/` is the summary's front page), every week page has a "View: Summary | Full" switch after the logo, and `npm run deploy` publishes both. The old address, https://idealab-summarized.netlify.app, <what the owner chose>.
```

Fill `<what the owner chose>` with the plain fact: "forwards to it", "is left as it was and is stale", or "was taken down by the owner".

- [ ] **Step 4: `D:\Claude\.claude\launch.json`**

Re-read the file. Remove the whole `idea-lab-glance` entry (the object whose `"name"` is `"idea-lab-glance"`, port 5196), and the comma that went with it. Then check the file still reads as JSON and the entry is gone:

```bash
node -e "const j=JSON.parse(require('fs').readFileSync('D:/Claude/.claude/launch.json','utf8'));console.log(j.configurations.length,'entries;',j.configurations.some(c=>c.name==='idea-lab-glance')?'STILL THERE':'idea-lab-glance removed')"
```

Expected: one fewer entry than before, and `idea-lab-glance removed`.

Check the Project Hub does not list it either:

```bash
grep -n "glance" "D:/Claude/project-hub/projects.json"
```

Expected: nothing. If there is an entry, remove it the same way. Do not edit `PROJECTS.md`: it is generated.

- [ ] **Step 5: A last full check**

```bash
cd "D:/Claude/idea-lab-site" && npm test && npm run build
```

Expected: every test passes, and the build prints its page count with no "Not built" line.

---

## Done means

- `npm test` passes with the new tests in it.
- `npm run build` writes the full pages and `dist/summary/`, and stops on a dead switch.
- The live site opens on the summary, and every week page has the "View: Summary | Full" switch after the logo, working in both directions, at desktop and phone width.
- The Ragdoll videos tab has a summary tab, and each of its ideas' summary pages shows the ladder, the last shot and what to check first.
- The owner saw the preview and said yes before it was published.
- The old Summarized address does what the owner chose.
- `tools/build-glance.mjs`, `tools/deploy-glance.mjs` and `dist-glance/` are gone; `README.md`, `WEEKLY.md`, `D:\Claude\CLAUDE.md` and `launch.json` describe one site.
