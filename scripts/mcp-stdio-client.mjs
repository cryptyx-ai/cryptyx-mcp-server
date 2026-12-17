// Minimal MCP stdio client for the package's own tests: spawn a server, send JSON-RPC lines, await replies.
import { spawn } from 'node:child_process';

export function startServer(serverPath, env) {
  const child = spawn(process.execPath, [serverPath], { env, stdio: ['pipe', 'pipe', 'pipe'] });
  const pending = new Map();
  let buffer = '';
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString('utf8');
  });
  child.stdout.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      const resolve = pending.get(msg.id);
      if (resolve) {
        pending.delete(msg.id);
        resolve(msg);
      }
    }
  });

  let id = 0;
  function request(method, params = {}) {
    const msgId = ++id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), 15_000);
      pending.set(msgId, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: msgId, method, params }) + '\n');
    });
  }
  const notify = (method, params = {}) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n');

  async function initialize() {
    const init = await request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'cryptyx-package-test', version: '0' },
    });
    notify('notifications/initialized');
    return init;
  }

  return {
    request,
    notify,
    initialize,
    stderr: () => stderr,
    stop: () => child.kill(),
  };
}

export const EXPECTED_TOOLS = [
  'get_cryptyx_overview', 'get_coin_study', 'get_episode_study', 'check_coverage', 'get_data_liveness',
  'get_price_history', 'analyze_metric', 'scan_metric_universe', 'get_live_prices', 'get_featured_metrics',
  'analyze_metrics_composite', 'get_tear_sheet',
];
