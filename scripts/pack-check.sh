#!/usr/bin/env bash
# Pack the package (prepack builds dist/), install the tarball into an empty folder and run what a
# user would run: `cryptyx --help`, and the server over stdio through each bin (initialize + tools/list,
# 12 tools, no API key). Also runs the smoke and security tests against the installed bins, and checks
# that a bare `npx -y <package>` picks the `mcp-server` bin. Offline apart from `npm install` of the
# package's own dependencies. Run from mcp-server/: `npm run test:pack`.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
pkg_dir="$(cd "$here/.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

cd "$pkg_dir"
npm pack --pack-destination "$work" >/dev/null
tarball="$(ls "$work"/cryptyx-mcp-server-*.tgz)"
echo "packed: $(basename "$tarball")"

# The archive carries both entry points and no sources.
listing="$(tar -tzf "$tarball")"
for f in package/dist/server.js package/dist/cli.js package/package.json; do
  grep -qx "$f" <<<"$listing" || { echo "missing from tarball: $f" >&2; exit 1; }
done
if grep -q '^package/src/' <<<"$listing"; then echo "tarball ships src/" >&2; exit 1; fi

app="$work/app"
mkdir -p "$app"
cd "$app"
npm init -y >/dev/null
npm install --no-audit --no-fund --silent "$tarball"
bin="$app/node_modules/.bin"

export CRYPTYX_API_KEY=""
export XDG_CONFIG_HOME="$work/no-config"

"$bin/cryptyx" --help >/dev/null
echo "ok: cryptyx --help"

for name in cryptyx-mcp mcp-server; do
  SMOKE_SERVER="$bin/$name" SMOKE_CLI="$bin/cryptyx" node "$here/smoke-test.mjs"
  echo "ok: $name (installed tarball)"
done
SMOKE_SERVER="$bin/cryptyx-mcp" SMOKE_CLI="$bin/cryptyx" node "$here/security-test.mjs"

# `npx -y @cryptyx/mcp-server` (no bin named) must resolve to the server: npx picks the bin named
# after the unscoped package name. Checked here against the tarball.
init='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"pack-check","version":"0"}}}'
list='{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
out="$(printf '%s\n{"jsonrpc":"2.0","method":"notifications/initialized"}\n%s\n' "$init" "$list" \
  | npm_config_update_notifier=false npx -y "file:$tarball" 2>/dev/null)"
count="$(node -e '
  const lines = process.argv[1].trim().split("\n");
  const reply = lines.map((l) => { try { return JSON.parse(l); } catch { return null; } }).find((m) => m && m.id === 2);
  console.log(reply?.result?.tools?.length ?? 0);
' "$out")"
if [ "$count" != "12" ]; then echo "npx -y <package> did not start the server (tools: $count)" >&2; exit 1; fi
echo "ok: npx -y <package> starts the server (12 tools)"
