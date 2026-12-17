/**
 * Shared CRYPTYX API client — used by both the MCP server (stdio) and the CLI.
 *
 * Resolves configuration from (in priority order):
 *   1. Explicit overrides (function params)
 *   2. Environment variables (CRYPTYX_API_KEY, CRYPTYX_API_URL)
 *   3. Persistent config file (~/.config/cryptyx/config.json)
 *   4. Defaults (https://cryptyx.ai, no key)
 *
 * The API key is only ever sent to an HTTPS cryptyx.ai origin (cryptyx.ai or *.cryptyx.ai),
 * unless CRYPTYX_ALLOW_CUSTOM_ORIGIN=1 is set (see assertKeyAllowedFor).
 */
import { chmodSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

// ── Config resolution ───────────────────────────────────────────────

export interface CryptyxConfig {
  baseUrl: string;
  apiKey: string;
}

const CONFIG_DIR = join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'cryptyx');
const CONFIG_FILE = join(CONFIG_DIR, 'config.json');
/** Owner read/write only: the file holds an API key. */
const CONFIG_FILE_MODE = 0o600;
const CONFIG_DIR_MODE = 0o700;

export interface StoredConfig {
  apiKey?: string;
  apiUrl?: string;
  [key: string]: unknown;
}

function isNotFound(err: unknown): boolean {
  return !!err && typeof err === 'object' && (err as NodeJS.ErrnoException).code === 'ENOENT';
}

/**
 * Read the config file. A missing file is an empty config; an unreadable or invalid file throws,
 * so a write never silently replaces settings it could not read.
 */
export function readStoredConfigStrict(): StoredConfig {
  let text: string;
  try {
    text = readFileSync(CONFIG_FILE, 'utf-8');
  } catch (err) {
    if (isNotFound(err)) return {};
    throw new Error(`Could not read ${CONFIG_FILE}: ${err instanceof Error ? err.message : String(err)}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`${CONFIG_FILE} is not valid JSON. Fix it, or run \`cryptyx config clear\` to start over.`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${CONFIG_FILE} does not hold a JSON object. Fix it, or run \`cryptyx config clear\` to start over.`);
  }
  return parsed as StoredConfig;
}

/** Lenient read for resolving config: any problem means "no stored config". */
function readStoredConfig(): StoredConfig {
  try {
    return readStoredConfigStrict();
  } catch {
    return {};
  }
}

/**
 * Write the whole config file with owner-only permissions (0600). Writes a 0600 temp file and renames
 * it over the old one, so an existing file with looser permissions is replaced, never left readable.
 */
export function writeStoredConfig(config: StoredConfig): void {
  mkdirSync(CONFIG_DIR, { recursive: true, mode: CONFIG_DIR_MODE });
  const tmp = `${CONFIG_FILE}.${process.pid}.tmp`;
  try {
    writeFileSync(tmp, JSON.stringify(config, null, 2) + '\n', { encoding: 'utf-8', mode: CONFIG_FILE_MODE, flag: 'w' });
    chmodSync(tmp, CONFIG_FILE_MODE); // the umask cannot widen it, but an existing stale temp file could
    renameSync(tmp, CONFIG_FILE);
  } catch (err) {
    try {
      unlinkSync(tmp);
    } catch {
      // temp file was never created or is already gone
    }
    throw err;
  }
}

/** Merge settings into the config file, keeping every other saved setting (for example apiUrl). */
export function updateStoredConfig(patch: StoredConfig): StoredConfig {
  const next = { ...readStoredConfigStrict(), ...patch };
  writeStoredConfig(next);
  return next;
}

/** Delete the config file. Only an absent file counts as already cleared; any other failure throws. */
export function clearStoredConfig(): 'cleared' | 'absent' {
  try {
    unlinkSync(CONFIG_FILE);
    return 'cleared';
  } catch (err) {
    if (isNotFound(err)) return 'absent';
    throw new Error(`Could not delete ${CONFIG_FILE}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export function getConfigPath(): string {
  return CONFIG_FILE;
}

export function getConfig(overrides?: Partial<CryptyxConfig>): CryptyxConfig {
  const stored = readStoredConfig();
  const storedUrl = typeof stored.apiUrl === 'string' ? stored.apiUrl : undefined;
  const storedKey = typeof stored.apiKey === 'string' ? stored.apiKey : undefined;
  return {
    baseUrl: overrides?.baseUrl ?? process.env.CRYPTYX_API_URL ?? storedUrl ?? 'https://cryptyx.ai',
    apiKey: overrides?.apiKey ?? process.env.CRYPTYX_API_KEY ?? storedKey ?? '',
  };
}

// ── Origin guard ────────────────────────────────────────────────────

export const ALLOW_CUSTOM_ORIGIN_ENV = 'CRYPTYX_ALLOW_CUSTOM_ORIGIN';

/** The base URL's origin is HTTPS on cryptyx.ai or a subdomain of it. */
export function isTrustedOrigin(baseUrl: string): boolean {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    return false;
  }
  const host = url.hostname.toLowerCase();
  return url.protocol === 'https:' && (host === 'cryptyx.ai' || host.endsWith('.cryptyx.ai'));
}

function customOriginAllowed(): boolean {
  return process.env[ALLOW_CUSTOM_ORIGIN_ENV] === '1';
}

/** The base URL's origin for messages: scheme, host and port only, never a path or embedded credentials. */
function describeOrigin(baseUrl: string): string {
  try {
    return new URL(baseUrl).origin;
  } catch {
    return '(invalid URL)';
  }
}

/** Thrown before any request when the API key would go to an untrusted origin. */
export class UntrustedOriginError extends Error {
  constructor(baseUrl: string) {
    super(
      `Refusing to send your CRYPTYX API key to ${describeOrigin(baseUrl)}: the key is only sent over HTTPS to ` +
        `cryptyx.ai or a *.cryptyx.ai host. Set ${ALLOW_CUSTOM_ORIGIN_ENV}=1 to allow a custom base URL.`,
    );
    this.name = 'UntrustedOriginError';
  }
}

/**
 * Call before any request that carries the API key. Throws UntrustedOriginError when a key is set and
 * the base URL is not an HTTPS cryptyx.ai origin, unless CRYPTYX_ALLOW_CUSTOM_ORIGIN=1.
 * A request with no key carries no credential, so it is not restricted.
 */
export function assertKeyAllowedFor(cfg: CryptyxConfig): void {
  if (!cfg.apiKey) return;
  if (isTrustedOrigin(cfg.baseUrl) || customOriginAllowed()) return;
  throw new UntrustedOriginError(cfg.baseUrl);
}

// ── API helpers ─────────────────────────────────────────────────────

export class CryptyxApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly body: string,
  ) {
    super(`CRYPTYX API ${statusCode}: ${body.slice(0, 200)}`);
    this.name = 'CryptyxApiError';
  }
}

function apiHeaders(cfg: CryptyxConfig): Record<string, string> {
  assertKeyAllowedFor(cfg);
  const headers: Record<string, string> = { Accept: 'application/json', 'X-MCP-Client': 'true' };
  if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
  return headers;
}

export async function apiFetch(
  path: string,
  params?: Record<string, string | undefined>,
  config?: CryptyxConfig,
): Promise<unknown> {
  const cfg = config ?? getConfig();
  const url = new URL(path, cfg.baseUrl);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') url.searchParams.set(k, v);
    }
  }
  const res = await fetch(url.toString(), { headers: apiHeaders(cfg) });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new CryptyxApiError(res.status, text);
  }
  return res.json();
}

export async function apiPost(
  path: string,
  body: unknown,
  config?: CryptyxConfig,
): Promise<unknown> {
  const cfg = config ?? getConfig();
  const url = new URL(path, cfg.baseUrl);
  const res = await fetch(url.toString(), {
    method: 'POST',
    headers: { ...apiHeaders(cfg), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new CryptyxApiError(res.status, text);
  }
  return res.json();
}
