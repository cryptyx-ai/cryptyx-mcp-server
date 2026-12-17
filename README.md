<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://cryptyx.ai/brand/readme-header-dark-1600x400.png">
  <img alt="CRYPTYX — Digital Asset Intelligence" src="https://cryptyx.ai/brand/readme-header-light-1600x400.png">
</picture>

# @cryptyx/mcp-server

**CRYPTYX — Digital Asset Intelligence**

Institutional-grade quant intelligence for digital assets. Scan the market on hundreds of metrics, study every prior instance of a move, and test the rules your agent runs on years of history.

<!-- Long listing description: COPY APPROVED 2026-12-09 (founder, "listing approved"). Words are verbatim;
     only the markdown formatting is ours. Do not edit the words without a new founder approval. -->
## CRYPTYX: Digital Asset Intelligence

Signal or noise, measured before your agent trades. CRYPTYX gives Claude, ChatGPT, Cursor, Grok, Hermes and any other MCP client quant intelligence for digital assets: today's readings on one asset, prior-instance studies with forward returns against the base rate, a market scan, and a daily tear sheet.

Every tool is read-only: none places an order, moves funds or changes your account.

### What your agent can do

- Report today's read for an asset across factor classes and horizons, each reading in σ on a trailing 365-day window.
- Test a condition on prior instances: forward returns at 7, 30 and 90 days, base rate, hit rate and a small-sample label.
- Run the six Reference rules: Trend Squeeze, Range Coil, Stealth Volume, Churn, Position Purge and Capitulation.
- Identify which assets sit past a σ threshold today.
- Return the daily tear sheet and its share card image.
- State whether an asset has a perpetual listed on Hyperliquid.

**Tools (12):** overview, asset study, episode study, daily tear sheet, market scan, single-reading test, combined-conditions test, featured readings, coverage check, data freshness, live prices, price history.

### Try

- Test the Position Purge reference rule on ETH: report the prior instances and the forward returns at 7, 30 and 90 days against the base rate.
- Identify the assets with a two-sigma volatility expansion today.
- Report BTC's daily tear sheet.

**Connect:** https://mcp.cryptyx.ai/api/mcp (OAuth sign-in; a first sign-in creates a free account). Data sent: asset symbols and the read requested, never balances, position sizes or account identifiers.

Not investment advice.

---

This package is the CRYPTYX MCP server for clients that run local (stdio) servers: Claude Desktop, Claude Code, Cursor, agent frameworks and bots. It carries the same tools, descriptions and instructions as the CRYPTYX remote MCP, and every call runs on it, so answers are identical on both.

## Ways to connect

| Path | Best for | Auth |
|---|---|---|
| **This npm package** (stdio) | Clients that run local servers; agents and bots on a `cx_` API key | `CRYPTYX_API_KEY` |
| **Remote MCP** `https://mcp.cryptyx.ai/api/mcp` (Streamable HTTP) | Claude, Cursor or any client that supports remote servers. Nothing to install | OAuth 2.1, or `Authorization: Bearer cx_<your-key>` |
| **Agent plugin** https://github.com/cryptyx-ai/cryptyx-agents | Claude Code, Grok Build and other agent hosts; adds skills on top of the remote MCP | OAuth 2.1 or a `cx_` API key |

The same `cx_` API key works on all three. Create one at [cryptyx.ai/account](https://cryptyx.ai/account); API keys come with Pro plans. On a free account, connect through the remote MCP with OAuth instead.

---

## Install

### Claude Desktop

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "cryptyx": {
      "command": "npx",
      "args": ["-y", "--package=@cryptyx/mcp-server", "cryptyx-mcp"],
      "env": {
        "CRYPTYX_API_KEY": "cx_your_key"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add cryptyx --env CRYPTYX_API_KEY=cx_your_key -- npx -y --package=@cryptyx/mcp-server cryptyx-mcp
```

### Any other MCP client

Command `npx -y --package=@cryptyx/mcp-server cryptyx-mcp`, transport stdio, with `CRYPTYX_API_KEY` in the server's environment. Node.js 20 or later.

### Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `CRYPTYX_API_KEY` | Yes | none | Your `cx_` API key from [cryptyx.ai/account](https://cryptyx.ai/account). Also read from `~/.config/cryptyx/config.json` (set with `npx -y --package=@cryptyx/mcp-server cryptyx config set-key`). |
| `CRYPTYX_API_URL` | No | `https://cryptyx.ai` | Base URL. The server calls `<CRYPTYX_API_URL>/api/mcp`. |
| `CRYPTYX_ALLOW_CUSTOM_ORIGIN` | No | not set | Set to `1` to let the server and the CLI send your API key to a base URL other than HTTPS on `cryptyx.ai` or a `*.cryptyx.ai` host. Without it, such a URL is refused before any request is sent. |

---

## Tools

<!-- Factual table only: tool names and the connector's own tool titles, generated from src/lib/mcp/tools.ts.
     The approved long description is at the top of this README. Do not hand-write marketing copy here. -->
<!-- BEGIN generated tools -->
| Tool | What it is |
|---|---|
| `get_cryptyx_overview` | CRYPTYX Overview |
| `get_coin_study` | Asset Study |
| `get_tear_sheet` | Daily Tear Sheet |
| `get_episode_study` | Episode Study |
| `check_coverage` | Check Asset Coverage |
| `get_data_liveness` | Data Freshness |
| `get_price_history` | Price History |
| `analyze_metric` | Analyze a Metric |
| `scan_metric_universe` | Scan Metric Universe |
| `get_live_prices` | Live Prices |
| `get_featured_metrics` | Featured Metrics |
| `analyze_metrics_composite` | Analyze Combined Metric Conditions |
<!-- END generated tools -->

Each tool's full description, input schema and the server instructions come from the remote MCP connector itself. If your plan does not include a tool, the call returns an upgrade message, which your agent relays.

Not sure where to start? Ask your agent what CRYPTYX can do: `get_cryptyx_overview` returns goal-based starting points with ready-to-use prompts.

## How it works

```
MCP client ──stdio──▶ @cryptyx/mcp-server ──HTTPS + cx_ key──▶ CRYPTYX remote MCP (/api/mcp)
```

- **initialize:** the server sends the remote connector's instructions (bundled with the package).
- **tools/list:** with an API key set, the live list from the remote connector; without one, or offline, the bundled list, which matches the remote at release time.
- **tools/call:** forwarded to the remote connector with your key. Results come back unchanged, including plain-English names for every metric and the attribution footer.

Every number is computed by the CRYPTYX engine from a live database. Historical statistics, not a forecast. Not investment advice.

## Upgrading from 0.11 or earlier

- Your config keeps working: same command, same `CRYPTYX_API_KEY`, same tool names for the tools that remain.
- Tools that earlier versions listed and the connector no longer carries return a short message asking you to refresh the tool list. Restart your MCP client and it picks up the current list.
- The startup notice on stderr is gone. Its opt-out variable is no longer needed and is ignored if still set.

Full details: [CHANGELOG.md](./CHANGELOG.md).

---

## CLI

The package also installs a terminal client for people and scripts, built on the same API key:

```bash
npx -y --package=@cryptyx/mcp-server cryptyx config set-key cx_your_key
npx -y --package=@cryptyx/mcp-server cryptyx --help
```

Data commands support `--json` for raw output, plus `--api-key` and `--api-url` overrides; `config` commands take neither.

The read-only promise above covers the MCP tools. In the CLI, only these commands write, and only on your own machine:

- `cryptyx config set-key` saves your key to `~/.config/cryptyx/config.json`, readable by your user only, and keeps your other saved settings.
- `cryptyx config clear` deletes that file.

`cryptyx signals` is retired: every form of it prints one line and exits. To test your own rule, use `/api/v1/episode-study` with custom conditions.

## Execution stays with you

CRYPTYX reads data only; your agent and your exchange act.

## Pay per call (x402)

Agents can also pay per call in USDC on Base, with no account or API key: [cryptyx.ai/docs/x402](https://cryptyx.ai/docs/x402).

## Links

- Homepage: [cryptyx.ai](https://cryptyx.ai)
- MCP documentation: [cryptyx.ai/docs/mcp](https://cryptyx.ai/docs/mcp)
- Agent plugin: [github.com/cryptyx-ai/cryptyx-agents](https://github.com/cryptyx-ai/cryptyx-agents)
- Official MCP registry: [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io/v0.1/servers?search=cryptyx)
- Changelog: [CHANGELOG.md](./CHANGELOG.md)

## License

MIT
