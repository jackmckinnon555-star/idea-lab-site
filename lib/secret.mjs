// Saved API keys (tools/set-key.cmd). Each is a file only this Windows user can decrypt.
//
// Rules for anything that uses a key:
//   - read it here, in this process, at the moment it is needed;
//   - send it only in a request header, never in an address;
//   - never print it, log it, write it to a file, or put it in an error message.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './ledger.mjs';

export const SECRET_NAMES = ['youtube', 'tmdb', 'twitch-id', 'twitch-secret'];
const fileOf = (name) => join(ROOT, 'secrets', `${name}.dpapi`);

export function hasSecret(name) {
  return SECRET_NAMES.includes(name) && existsSync(fileOf(name));
}

/** The key, or null when none is saved or it cannot be read by this user. The file's path is passed, never the key. */
export function readSecret(name) {
  if (!hasSecret(name)) return null;
  const script = '$s = Get-Content -LiteralPath $args[0] | ConvertTo-SecureString; $p = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s); try { [Console]::Out.Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($p)) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($p) }';
  try {
    const out = execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', `& { ${script} }`, fileOf(name)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true });
    return out.trim() || null;
  } catch {
    return null;
  }
}

/** Takes anything that looks like a key out of a text, for the rare message that has to be shown. */
export const scrub = (text) => String(text ?? '').replace(/AIza[0-9A-Za-z_-]{20,}/g, '[key]').replace(/([?&](?:key|api_key|client_secret|access_token)=)[^&\s]+/gi, '$1[key]').replace(/(Bearer\s+)[A-Za-z0-9._-]{12,}/g, '$1[key]');
