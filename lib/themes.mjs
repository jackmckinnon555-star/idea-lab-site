// House rule on content: no idea, on any tab, is built on hell, demons, devils or the occult.
// This is a gate on words, so it only catches what is named; the person writing the set still has to
// keep the theme out of the idea itself.

const WORDS = /\b(hell|hellish|hellfire|satan\w*|demon\w*|devil\w*|lucifer|occult\w*|pentagram\w*|exorcis\w*|666)\b/i;

/** The first excluded word in a text, lower case, or null. Whole words only: "hello" and "shell" pass. */
export function bannedTheme(text) {
  const m = WORDS.exec(String(text ?? ''));
  return m ? m[1].toLowerCase() : null;
}

// House rule on shape: no idea is a story or a roleplay. Every idea is a contest or a challenge
// with a win and a loss. Two checks: words that mark a story (a gate on words, so it only catches
// what is named), and a "contest" line every idea has to carry.
const STORY_ANYWHERE = /\b(role[- ]?play\w*|rp|storyline|story mode|cutscenes?|lore)\b/i;
// Held to titles and the format only: a deduction game is played by pretending, a title is not.
const STORY_IN_TITLE = /\b(pretend\w*|fak(?:e|ed|ing) being|a day (?:as|in)|day in the life|adopted by|born as|(?:my|our) life as)\b/i;
const WIN = /\b(wins?|winner|winning|beats?|last (?:one|player|team|crew|pair) (?:standing|alive|left|in)|last standing|first to|most|fewest|fastest|highest|outlasts?|eliminat\w*|loses?|loser|points?)\b/i;

/** The story or roleplay word an idea uses, lower case, or null. The topic's own name is not checked: the viral thing may be a roleplay game, the idea built on it may not. */
export function storyShape(idea) {
  for (const t of [idea.title, idea.video_title, ...(idea.alt_titles || []), idea.format]) {
    const m = STORY_ANYWHERE.exec(String(t ?? '')) || STORY_IN_TITLE.exec(String(t ?? ''));
    if (m) return m[1].toLowerCase();
  }
  for (const t of [idea.pitch, ...(idea.beats || []), ...moreTexts(idea)]) { const m = STORY_ANYWHERE.exec(String(t ?? '')); if (m) return m[1].toLowerCase(); }
  return null;
}

/** What an idea says when it is opened: its paragraphs of detail and the name and text of each option. */
const moreTexts = (idea) => [
  ...(Array.isArray(idea.detail) ? idea.detail : []),
  ...(Array.isArray(idea.options) ? idea.options.flatMap((o) => [o?.name, o?.title, o?.text]) : []),
].filter((t) => typeof t === 'string' && t);

/** What is wrong with an idea's "contest" line (who is up against whom, and how it is won), or null. */
export function contestProblem(idea) {
  const line = typeof idea.contest === 'string' ? idea.contest.trim() : '';
  if (!line) return 'no "contest" (one line: who is up against whom, and how it is won)';
  if (!WIN.test(line)) return 'the "contest" line does not say how it is won (name the win: most, first to, last one standing, beats, wins)';
  return null;
}

/** Every piece of an idea that names what it is about. */
export function ideaTexts(idea) {
  return [idea.title, idea.video_title, ...(idea.alt_titles || []), idea.game, idea.pitch, idea.thumbnail, ...(idea.beats || []), ...moreTexts(idea), idea.topic?.name, ...(idea.topic?.alternatives || [])].filter((t) => typeof t === 'string' && t);
}

/** The excluded word an idea uses, or null. */
export function ideaTheme(idea) {
  for (const t of ideaTexts(idea)) { const hit = bannedTheme(t); if (hit) return hit; }
  return null;
}
