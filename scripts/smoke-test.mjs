#!/usr/bin/env node
// Offline smoke test for the built package (run `npm test`, which builds first).
// No API key and no network:
//   MCP server: initialize → instructions; tools/list → the 12 bundled connector tools; a retired tool →
//   the connector's refusal; a current tool → the missing-key message; an unknown tool → "Unknown tool".
//   CLI: `--help`; the retired `signals` group prints its one line and exits non-zero; bad input is
//   refused before any request.
//
// SMOKE_SERVER and SMOKE_CLI point the test at other entry points, for example the bins of a packed
// tarball installed into an empty folder (scripts/pack-check.sh). Default: this checkout's dist/.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import { EXPECTED_TOOLS, startServer } from './mcp-stdio-client.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const serverPath = process.env.SMOKE_SERVER || join(here, '..', 'dist', 'server.js');
const cliPath = process.env.SMOKE_CLI || join(here, '..', 'dist', 'cli.js');

// No key, no saved config, and a base URL nothing listens on: the test can never reach the network.
const env = {
  ...process.env,
  CRYPTYX_API_KEY: '',
  CRYPTYX_API_URL: 'http://127.0.0.1:9',
  CRYPTYX_ALLOW_CUSTOM_ORIGIN: '',
  XDG_CONFIG_HOME: join(here, '.no-config'),
};

const RETIRED_SIGNALS = 'This route is retired. Use /api/v1/episode-study with custom conditions to test your own rule.';

function cli(...args) {
  const r = spawnSync(process.execPath, [cliPath, ...args], { env, encoding: 'utf8', timeout: 15_000 });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

async function serverChecks() {
  const server = startServer(serverPath, env);
  try {
    const init = await server.initialize();
    assert.equal(init.result.serverInfo.name, 'cryptyx');
    assert.match(init.result.instructions, /^CRYPTYX — Digital Asset Intelligence\. Institutional-grade quant intelligence/);
    assert.ok(init.result.capabilities.tools, 'tools capability');

    const list = await server.request('tools/list');
    const names = list.result.tools.map((t) => t.name);
    assert.deepEqual([...names].sort(), [...EXPECTED_TOOLS].sort());
    for (const t of list.result.tools) {
      assert.equal(t.inputSchema.type, 'object', `${t.name} inputSchema`);
      assert.equal(t.annotations.readOnlyHint, true, `${t.name} readOnlyHint`);
    }
    const tearSheet = list.result.tools.find((t) => t.name === 'get_tear_sheet');
    assert.deepEqual(tearSheet.inputSchema.required, ['asset'], 'get_tear_sheet requires asset');

    const retired = await server.request('tools/call', { name: 'get_market_snapshot', arguments: {} });
    assert.equal(retired.error?.code, -32602);
    assert.equal(
      retired.error.message,
      'Tool "get_market_snapshot" is no longer part of the CRYPTYX connector. Your app is using an out-of-date tool list: disconnect and reconnect the CRYPTYX connector to refresh it.',
    );
    assert.deepEqual(retired.error.data, { reason: 'stale_tool_list', tool: 'get_market_snapshot' });

    const npmOnly = await server.request('tools/call', { name: 'get_boundary_watchlist', arguments: {} });
    assert.equal(npmOnly.error?.data?.reason, 'stale_tool_list');

    const noKey = await server.request('tools/call', { name: 'get_coin_study', arguments: { asset: 'BTC' } });
    assert.equal(noKey.result.isError, true);
    assert.match(noKey.result.content[0].text, /CRYPTYX_API_KEY is not set/);

    const unknown = await server.request('tools/call', { name: 'not_a_tool', arguments: {} });
    assert.equal(unknown.error?.message, 'Unknown tool: not_a_tool');

    // No key means no remote call, so no fallback warning either.
    assert.doesNotMatch(server.stderr(), /could not load the live tool list/);
    return names.length;
  } finally {
    server.stop();
  }
}

function cliChecks() {
  const help = cli('--help');
  assert.equal(help.code, 0, `cryptyx --help exit code (stderr: ${help.stderr})`);
  assert.match(help.stdout, /metrics/);

  // Retired group: every form prints exactly one line and exits non-zero, --help included.
  for (const args of [['signals'], ['signals', 'fork', 'x', '--params', '{}'], ['signals', 'backtest', 'x', '--from', 'a', '--to', 'b'], ['signals', '--help']]) {
    const r = cli(...args);
    assert.equal(r.code, 1, `cryptyx ${args.join(' ')} exit code`);
    assert.equal(r.stderr, `${RETIRED_SIGNALS}\n`, `cryptyx ${args.join(' ')} stderr`);
    assert.equal(r.stdout, '', `cryptyx ${args.join(' ')} stdout`);
  }

  // Input checks run before any request (the base URL above is unreachable, so a request would fail differently).
  const bad = [
    [['metrics', 'analyze', 'TR_ADX_14D', 'BTC', '--operator', 'between', '--threshold', '2'], /--operator must be one of gt, lt, gte, lte, abs_gt/],
    [['metrics', 'analyze', 'TR_ADX_14D', 'BTC', '--operator', 'gt', '--threshold', 'abc'], /--threshold must be a finite number/],
    [['metrics', 'analyze', 'TR_ADX_14D', 'BTC', '--operator', 'gt', '--threshold', ''], /--threshold must be a finite number/],
    [['metrics', 'analyze', ' ', 'BTC', '--operator', 'gt', '--threshold', '2'], /metric must not be empty/],
    [['metrics', 'scan', 'TR_ADX_14D', '--operator', 'gt', '--threshold', 'Infinity'], /--threshold must be a finite number/],
    [['metrics', 'composite', 'BTC', '--conditions', 'not json'], /--conditions is not valid JSON/],
    [['metrics', 'composite', 'BTC', '--conditions', '[{"metric_id":"VOL_RV_7D","operator":"gt","threshold":2}]'], /needs 2 to 4 conditions \(got 1\)/],
    [['metrics', 'composite', 'BTC', '--conditions', '[{"metric_id":"VOL_RV_7D","operator":"gt","threshold":2},{}]'], /condition 2: threshold must be a finite number/],
    [['metrics', 'composite', 'BTC', '--conditions', '[{"metric_id":"VOL_RV_7D","operator":"gt","threshold":2},{"metric_id":"TR_ADX_14D","operator":"near","threshold":1}]'], /condition 2: operator must be one of/],
    [['metrics', 'composite', 'BTC', '--conditions', '[{"metric_id":"VOL_RV_7D","operator":"gt","threshold":"2"},{"metric_id":"TR_ADX_14D","operator":"lt","threshold":-1}]'], /condition 1: threshold must be a finite number/],
  ];
  for (const [args, re] of bad) {
    const r = cli(...args);
    assert.equal(r.code, 1, `cryptyx ${args.join(' ')} exit code`);
    assert.match(r.stderr, re, `cryptyx ${args.join(' ')} message`);
    assert.doesNotMatch(r.stderr, /fetch failed|ECONNREFUSED/, `cryptyx ${args.join(' ')} made a request`);
  }

  // The documented two-condition example passes validation (it then fails only on the unreachable URL).
  const help2 = cli('metrics', 'composite', '--help');
  const example = help2.stdout.match(/'(\[.*\])'/)?.[1];
  assert.ok(example, 'composite --help shows a JSON example');
  assert.equal(JSON.parse(example).length, 2, 'composite example has two conditions');
  const ok = cli('metrics', 'composite', 'BTC', '--conditions', example);
  assert.equal(ok.code, 1);
  assert.doesNotMatch(ok.stderr, /--conditions|condition \d/, 'example passes validation');
}

try {
  const count = await serverChecks();
  cliChecks();
  console.log(`smoke test passed: ${count} tools, retired-tool refusal, missing-key and unknown-tool paths; CLI help, retired signals stub, input checks`);
} catch (err) {
  console.error('smoke test failed:', err);
  process.exitCode = 1;
}
