#!/usr/bin/env node
// Security and protocol tests for the built package (run `npm test`, which builds first).
// Dummy keys and a local fake HTTP server only; nothing leaves this machine.
//   1. Config file: written 0600 (also when an older file was 0644), `set-key` keeps apiUrl,
//      `clear` deletes the file and reports a real failure.
//   2. Origin guard: no request carrying the key goes to http:// or a host outside cryptyx.ai,
//      from the CLI or the MCP server, unless CRYPTYX_ALLOW_CUSTOM_ORIGIN=1.
//   3. SSE replies: the reply is matched by JSON-RPC id, so a notification after it cannot displace it;
//      a reply without result or error is refused; a rejected key falls back with one stderr line.
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { EXPECTED_TOOLS, startServer } from './mcp-stdio-client.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');
const serverPath = process.env.SMOKE_SERVER || join(dist, 'server.js');
const cliPath = process.env.SMOKE_CLI || join(dist, 'cli.js');

const DUMMY_KEY = 'cx_test_dummy_key_not_real_0001';
const REJECTED_KEY = 'cx_test_rejected_key_not_real_02';
const checkModes = process.platform !== 'win32';
const scratch = mkdtempSync(join(tmpdir(), 'cryptyx-mcp-test-'));

function baseEnv(extra = {}) {
  const env = { ...process.env, XDG_CONFIG_HOME: join(scratch, 'no-config') };
  for (const k of ['CRYPTYX_API_KEY', 'CRYPTYX_API_URL', 'CRYPTYX_ALLOW_CUSTOM_ORIGIN']) delete env[k];
  return { ...env, ...extra };
}

function cli(env, ...args) {
  const r = spawnSync(process.execPath, [cliPath, ...args], { env, encoding: 'utf8', timeout: 15_000 });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

// Async variant for runs that talk to the in-process fake server (spawnSync would block its event loop).
function cliAsync(env, ...args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cliPath, ...args], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (c) => (stdout += c));
    child.stderr.on('data', (c) => (stderr += c));
    const timer = setTimeout(() => child.kill(), 15_000);
    child.on('error', reject);
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

const mode = (p) => statSync(p).mode & 0o777;

// ── 1. Config file ─────────────────────────────────────────────────

function configChecks() {
  // Fresh folder: file 0600, folder 0700.
  const fresh = join(scratch, 'cfg-fresh');
  const env1 = baseEnv({ XDG_CONFIG_HOME: fresh });
  let r = cli(env1, 'config', 'set-key', DUMMY_KEY);
  assert.equal(r.code, 0, `set-key (fresh): ${r.stderr}`);
  const file1 = join(fresh, 'cryptyx', 'config.json');
  assert.deepEqual(JSON.parse(readFileSync(file1, 'utf8')), { apiKey: DUMMY_KEY });
  assert.doesNotMatch(r.stdout, new RegExp(DUMMY_KEY), 'set-key prints the full key');
  if (checkModes) {
    assert.equal(mode(file1), 0o600, 'new config file is 0600');
    assert.equal(mode(join(fresh, 'cryptyx')), 0o700, 'new config folder is 0700');
  }

  // Existing 0644 file with an apiUrl: set-key keeps apiUrl and tightens the file to 0600.
  const old = join(scratch, 'cfg-old');
  mkdirSync(join(old, 'cryptyx'), { recursive: true });
  const file2 = join(old, 'cryptyx', 'config.json');
  writeFileSync(file2, JSON.stringify({ apiUrl: 'https://staging.cryptyx.ai', apiKey: 'cx_old_dummy' }));
  chmodSync(file2, 0o644);
  const env2 = baseEnv({ XDG_CONFIG_HOME: old });
  r = cli(env2, 'config', 'set-key', DUMMY_KEY);
  assert.equal(r.code, 0, `set-key (existing): ${r.stderr}`);
  assert.deepEqual(JSON.parse(readFileSync(file2, 'utf8')), { apiUrl: 'https://staging.cryptyx.ai', apiKey: DUMMY_KEY });
  if (checkModes) assert.equal(mode(file2), 0o600, 'existing 0644 config file is now 0600');
  r = cli(env2, 'config', 'show');
  assert.match(r.stdout, /https:\/\/staging\.cryptyx\.ai/, 'show reads the kept apiUrl');

  // An unreadable (invalid) file is never silently replaced.
  const broken = join(scratch, 'cfg-broken');
  mkdirSync(join(broken, 'cryptyx'), { recursive: true });
  const file3 = join(broken, 'cryptyx', 'config.json');
  writeFileSync(file3, '{ not json');
  r = cli(baseEnv({ XDG_CONFIG_HOME: broken }), 'config', 'set-key', DUMMY_KEY);
  assert.equal(r.code, 1, 'set-key on an invalid file fails');
  assert.match(r.stderr, /not valid JSON/);
  assert.equal(readFileSync(file3, 'utf8'), '{ not json', 'invalid file left untouched');

  // clear: deletes the file; an absent file is success; any other failure is reported.
  r = cli(env2, 'config', 'clear');
  assert.equal(r.code, 0, `clear: ${r.stderr}`);
  assert.equal(existsSync(file2), false, 'clear deletes the file');
  r = cli(env2, 'config', 'clear');
  assert.equal(r.code, 0, 'clear with no file succeeds');
  const blocked = join(scratch, 'cfg-blocked');
  mkdirSync(join(blocked, 'cryptyx', 'config.json'), { recursive: true }); // a folder cannot be unlinked
  r = cli(baseEnv({ XDG_CONFIG_HOME: blocked }), 'config', 'clear');
  assert.equal(r.code, 1, 'clear reports a real failure');
  assert.match(r.stderr, /Configuration not cleared/);
}

// ── Fake remote connector ──────────────────────────────────────────

const requests = [];
let scenario = 'sse';

function sse(messages) {
  // One event per message; multi-line data for the reply to prove events are joined, not split.
  return messages
    .map((m) => {
      const json = JSON.stringify(m, null, m.result || m.error ? 1 : 0);
      return json.split('\n').map((l) => `data: ${l}`).join('\n') + '\n\n';
    })
    .join('');
}

const fake = createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    const auth = req.headers.authorization ?? '';
    requests.push({ url: req.url, auth });
    if (auth === `Bearer ${REJECTED_KEY}`) {
      res.writeHead(401, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ error: 'invalid key' }));
    }
    if (req.url !== '/api/mcp') {
      // A CLI REST call: an empty list is enough.
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end('[]');
    }
    const msg = JSON.parse(raw);
    const note = { jsonrpc: '2.0', method: 'notifications/message', params: { level: 'info', data: 'working' } };
    const fakeTool = { name: 'fake_tool', description: 'Test tool', inputSchema: { type: 'object', properties: {} } };
    let out;
    if (scenario === 'no-result') {
      out = [{ jsonrpc: '2.0', id: msg.id }];
    } else if (msg.method === 'tools/list') {
      out = [
        note,
        { jsonrpc: '2.0', id: msg.id + 1000, result: { tools: [{ ...fakeTool, name: 'wrong_id_tool' }] } },
        { jsonrpc: '2.0', id: msg.id, result: { tools: [fakeTool] } },
        note, // a notification after the reply: the old "last data line" parser returned this
      ];
    } else {
      out = [note, { jsonrpc: '2.0', id: msg.id, result: { content: [{ type: 'text', text: 'fake answer' }] } }, note];
    }
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.end(sse(out));
  });
});

// ── 2 + 3. Origin guard and SSE ────────────────────────────────────

async function remoteChecks(port) {
  const local = `http://127.0.0.1:${port}`;

  // CLI: http:// and foreign hosts are refused before any request.
  for (const url of [local, 'https://example.com', 'https://cryptyx.ai.example.com', 'https://evilcryptyx.ai', 'http://cryptyx.ai']) {
    const r = await cliAsync(baseEnv(), 'assets', '--api-url', url, '--api-key', DUMMY_KEY);
    assert.equal(r.code, 1, `CLI to ${url} exit code`);
    assert.match(r.stderr, /Refusing to send your CRYPTYX API key/, `CLI to ${url}`);
    assert.doesNotMatch(r.stderr + r.stdout, new RegExp(DUMMY_KEY), 'CLI prints the key');
  }
  // Env var and saved apiUrl are guarded the same way.
  let r = await cliAsync(baseEnv({ CRYPTYX_API_URL: local, CRYPTYX_API_KEY: DUMMY_KEY }), 'assets');
  assert.equal(r.code, 1);
  assert.match(r.stderr, /Refusing to send your CRYPTYX API key/);
  assert.equal(requests.length, 0, 'no request reached the fake server without the opt-in');

  // With the opt-in, the CLI may use the custom origin.
  r = await cliAsync(baseEnv({ CRYPTYX_ALLOW_CUSTOM_ORIGIN: '1' }), 'assets', '--json', '--api-url', local, '--api-key', DUMMY_KEY);
  assert.equal(r.code, 0, `opt-in CLI run: ${r.stderr}`);
  assert.equal(requests.length, 1, 'opt-in CLI request reached the fake server');
  assert.equal(requests[0].auth, `Bearer ${DUMMY_KEY}`);
  requests.length = 0;

  // MCP server, no opt-in: tools/list falls back with one stderr line, tools/call is refused, no request.
  let s = startServer(serverPath, baseEnv({ CRYPTYX_API_URL: local, CRYPTYX_API_KEY: DUMMY_KEY }));
  try {
    await s.initialize();
    const list = await s.request('tools/list');
    assert.deepEqual(list.result.tools.map((t) => t.name).sort(), [...EXPECTED_TOOLS].sort());
    const call = await s.request('tools/call', { name: 'get_coin_study', arguments: { asset: 'BTC' } });
    assert.equal(call.result.isError, true);
    assert.match(call.result.content[0].text, /Refusing to send your CRYPTYX API key to http:\/\/127\.0\.0\.1/);
    assert.match(s.stderr(), /could not load the live tool list \(Refusing to send your CRYPTYX API key/);
    assert.doesNotMatch(s.stderr(), new RegExp(DUMMY_KEY), 'server stderr prints the key');
    assert.equal(requests.length, 0, 'MCP server sent nothing to the untrusted origin');
  } finally {
    s.stop();
  }

  // MCP server with the opt-in: SSE reply matched by id despite a trailing notification and a wrong-id reply.
  s = startServer(serverPath, baseEnv({ CRYPTYX_API_URL: local, CRYPTYX_API_KEY: DUMMY_KEY, CRYPTYX_ALLOW_CUSTOM_ORIGIN: '1' }));
  try {
    await s.initialize();
    const list = await s.request('tools/list');
    assert.deepEqual(list.result.tools.map((t) => t.name), ['fake_tool'], 'reply matched by id');
    const call = await s.request('tools/call', { name: 'fake_tool', arguments: {} });
    assert.equal(call.result.content[0].text, 'fake answer', 'multi-line SSE reply, notification after it');
    assert.doesNotMatch(s.stderr(), /could not load the live tool list/);
    assert.ok(requests.length >= 2 && requests.every((q) => q.url === '/api/mcp' && q.auth === `Bearer ${DUMMY_KEY}`));

    scenario = 'no-result';
    const empty = await s.request('tools/call', { name: 'fake_tool', arguments: {} });
    assert.equal(empty.result.isError, true);
    assert.match(empty.result.content[0].text, /neither a result nor an error/);
    scenario = 'sse';
  } finally {
    s.stop();
  }

  // Rejected key: bundled list, one stderr line naming the rejection, never the key.
  s = startServer(serverPath, baseEnv({ CRYPTYX_API_URL: local, CRYPTYX_API_KEY: REJECTED_KEY, CRYPTYX_ALLOW_CUSTOM_ORIGIN: '1' }));
  try {
    await s.initialize();
    const list = await s.request('tools/list');
    assert.deepEqual(list.result.tools.map((t) => t.name).sort(), [...EXPECTED_TOOLS].sort());
    await s.request('tools/list');
    const lines = s.stderr().split('\n').filter((l) => l.includes('could not load the live tool list'));
    assert.equal(lines.length, 1, 'one warning line, not one per call');
    assert.match(lines[0], /the API key was rejected, HTTP 401/);
    assert.doesNotMatch(s.stderr(), new RegExp(REJECTED_KEY), 'server stderr prints the key');
  } finally {
    s.stop();
  }
}

try {
  configChecks();
  await new Promise((resolve) => fake.listen(0, '127.0.0.1', resolve));
  await remoteChecks(fake.address().port);
  console.log('security test passed: config 0600 + merge + clear errors; origin guard (CLI and server); SSE id matching; fallback warning');
} catch (err) {
  console.error('security test failed:', err);
  process.exitCode = 1;
} finally {
  fake.close();
  rmSync(scratch, { recursive: true, force: true });
}
