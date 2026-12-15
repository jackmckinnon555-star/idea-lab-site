// The last gate before anything can be published, shared by every build: no text file may name
// something private. The private Roblox vault is never published, nor a local user path, the other
// business, the site password file, or anything shaped like a saved API key.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const VAULT = /LihFolk|LIH\.FOLK/i;
// The last three are saved API keys by their shape (Google, a bearer token, a key in an address): none may ever reach a site.
export const PRIVATE = /LihFolk|LIH\.FOLK|trackrecordassets|Track Record Assets|[A-Z]:\\Users\\|\.site-pin|AIza[0-9A-Za-z_-]{35}|Bearer\s+[A-Za-z0-9._-]{20,}|[?&](?:api_key|client_secret|access_token)=[A-Za-z0-9._-]{12,}/i;

/** A research note that names the vault loses that sentence in the published copy (the note itself is not touched). */
export const scrub = (text) => text.split('\n').map((line) => {
  const hit = VAULT.exec(line);
  if (!hit) return line;
  const start = line.lastIndexOf('. ', hit.index);
  return (start === -1 ? '' : line.slice(0, start + 1)).trimEnd();
}).join('\n');

export const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

/** Every text file under a built folder that would publish something private. An empty list means it may go out. */
export const leaksIn = (dir) => walk(dir).filter((f) => /\.(html|md|json|js|mjs|css|txt|svg)$/.test(f) && PRIVATE.test(readFileSync(f, 'utf8')));
