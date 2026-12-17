/**
 * JSON-RPC client for the CRYPTYX remote MCP connector (`<CRYPTYX_API_URL>/api/mcp`).
 *
 * The npm package does not reimplement any tool. Every call is forwarded to the
 * remote connector with the caller's `cx_*` API key, so results (plain-English
 * display names, payload shaping, the attribution footer, quotas and tier
 * checks) are exactly what the remote connector returns.
 */
import { assertKeyAllowedFor, type CryptyxConfig } from './api-client.js';

/** Remote tools can take up to ~120 s (full-history backtests); the remote route allows 300 s. */
export const CALL_TIMEOUT_MS = 290_000;
/** tools/list is quick; fall back to the bundled list rather than keep a client waiting. */
export const LIST_TIMEOUT_MS = 8_000;

/** A JSON-RPC error, carried through to the MCP client unchanged (code, message, data). */
export class RpcError extends Error {
  constructor(
    public readonly code: number,
    message: string,
    public readonly data?: unknown,
  ) {
    super(message);
    this.name = 'RpcError';
  }
}

/** The connector answered with a non-2xx HTTP status (for example 401 for a missing or revoked key). */
export class RemoteHttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(`CRYPTYX remote MCP returned HTTP ${status}: ${body.slice(0, 200)}`);
    this.name = 'RemoteHttpError';
  }
}

export function remoteEndpoint(cfg: CryptyxConfig): string {
  return new URL('/api/mcp', cfg.baseUrl).toString();
}

interface JsonRpcResponse {
  jsonrpc?: string;
  id?: unknown;
  result?: unknown;
  error?: { code?: unknown; message?: unknown; data?: unknown };
}

/** The connector's reply was not a usable JSON-RPC response for this request. */
export class RemoteProtocolError extends Error {
  constructor(message: string) {
    super(`CRYPTYX remote MCP: ${message}`);
    this.name = 'RemoteProtocolError';
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** A JSON-RPC response (not a request or notification) carrying this id. */
function isReplyTo(msg: unknown, id: number): msg is JsonRpcResponse {
  return isObject(msg) && msg.id === id && !('method' in msg);
}

/**
 * Split a text/event-stream body into the data payloads of its events (WHATWG SSE framing:
 * events end at a blank line; an event's `data:` lines join with "\n"; one leading space is dropped).
 */
export function sseDataPayloads(text: string): string[] {
  const payloads: string[] = [];
  let data: string[] = [];
  const flush = () => {
    if (data.length > 0) payloads.push(data.join('\n'));
    data = [];
  };
  for (const line of text.split(/\r\n|\r|\n/)) {
    if (line === '') {
      flush();
      continue;
    }
    if (line.startsWith(':')) continue; // comment / keep-alive
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'data') data.push(value);
  }
  flush(); // a stream may end without the final blank line
  return payloads;
}

/**
 * Find the reply to request `id` in a JSON body or an SSE body. The stream may also carry notifications,
 * server requests or replies to other ids before or after it; those are skipped. The reply must carry
 * a `result` or an `error`.
 */
export function extractReply(text: string, contentType: string, id: number): JsonRpcResponse {
  const messages: unknown[] = [];
  const collect = (payload: string) => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(payload);
    } catch {
      return; // not JSON (for example a non-JSON-RPC event): ignore
    }
    if (Array.isArray(parsed)) messages.push(...parsed);
    else messages.push(parsed);
  };
  if (contentType.includes('text/event-stream')) {
    for (const payload of sseDataPayloads(text)) collect(payload);
  } else {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new RemoteProtocolError('the reply is not valid JSON');
    }
    if (Array.isArray(parsed)) messages.push(...parsed);
    else messages.push(parsed);
  }
  // JSON-RPC answers an unparseable request with id null: surface that error rather than "no reply".
  const reply =
    messages.find((m) => isReplyTo(m, id)) ??
    messages.find((m): m is JsonRpcResponse => isObject(m) && m.id === null && isObject(m.error));
  if (!reply) throw new RemoteProtocolError(`no reply to request ${id} in the response`);
  if (!('result' in reply) && !isObject(reply.error)) {
    throw new RemoteProtocolError(`the reply to request ${id} has neither a result nor an error`);
  }
  return reply;
}

let nextId = 1;

/**
 * Send one JSON-RPC request to the remote connector and return its `result`.
 * A JSON-RPC error is thrown as RpcError; an HTTP failure as RemoteHttpError.
 */
export async function remoteRpc(
  cfg: CryptyxConfig,
  userAgent: string,
  method: string,
  params: Record<string, unknown>,
  timeoutMs: number,
): Promise<unknown> {
  // Before any request carries the key: only an HTTPS cryptyx.ai origin, unless explicitly allowed.
  assertKeyAllowedFor(cfg);
  const id = nextId++;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(remoteEndpoint(cfg), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${cfg.apiKey}`,
        'User-Agent': userAgent,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) throw new RemoteHttpError(res.status, text);
    const body = extractReply(text, res.headers.get('content-type') ?? '', id);
    if (isObject(body.error)) {
      const code = typeof body.error.code === 'number' ? body.error.code : -32603;
      const message = typeof body.error.message === 'string' ? body.error.message : 'CRYPTYX remote MCP error';
      throw new RpcError(code, message, body.error.data);
    }
    return body.result;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`CRYPTYX remote MCP did not answer within ${Math.round(timeoutMs / 1000)} s. Try again in a moment.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
