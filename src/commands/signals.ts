/**
 * `cryptyx signals` is retired (Product ruling D1, 2026-12-18). Every invocation, subcommands and flags
 * included, prints RETIRED_SIGNALS_MESSAGE and exits non-zero without calling the API. cli.ts intercepts
 * the command before argument parsing so `--help` cannot bypass it; the next release deletes the group.
 */
import { defineCommand } from 'citty';

export const RETIRED_SIGNALS_MESSAGE =
  'This route is retired. Use /api/v1/episode-study with custom conditions to test your own rule.';

export function exitRetiredSignals(): never {
  console.error(RETIRED_SIGNALS_MESSAGE);
  process.exit(1);
}

export default defineCommand({
  meta: { name: 'signals', description: 'Retired: test your own rule with /api/v1/episode-study and custom conditions' },
  run() {
    exitRetiredSignals();
  },
});
