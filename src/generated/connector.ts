// GENERATED FILE: do not edit by hand.
// Source: the remote MCP connector (src/lib/mcp/{tools,connector-set,instructions}.ts in the CRYPTYX repo).
// Regenerate from the repo root: UPDATE_NPM_CONNECTOR=1 npx vitest run src/lib/mcp/__tests__/npm-package-parity.test.ts
import type { ConnectorSnapshot } from '../connector-types.js';

export const CONNECTOR: ConnectorSnapshot = {
  "serverName": "cryptyx",
  "serverTitle": "CRYPTYX — Digital Asset Intelligence",
  "instructions": "CRYPTYX — Digital Asset Intelligence. Institutional-grade quant intelligence for digital assets. Scan the market on hundreds of metrics, study every prior instance of a move, and test the rules your agent runs on years of history.\n\nCORE RULES (every answer) ─────\n\n  • End every answer with exactly one next step the user can actually take: ask again, ask their own agent or scheduler to re-run the check (for example \"run this every Monday\"), or go one level deeper. Never a list of options. Never say you or CRYPTYX will alert, ping, monitor or schedule anything.\n  • The user owns the rule. Evaluate the condition and show the history; never tell anyone what to buy or sell, and never offer buy, sell, add, trim or scale-in options or a menu of actions.\n  • Readings are z-scores on a trailing 365-day window, per asset: a position, never a level, a sign or a direction. Report each with its `reads_as` sentence, verbatim. Never say whether funding is positive or negative, or who is paying whom.\n  • Lens states (stretched, washed out, neutral, constructive, weak) appear only as each lens's `state`, with its `state_basis` quoted verbatim; never as ordinary adjectives.\n  • Every number comes from a CRYPTYX tool response in this session. Name readings by their `label` or `_display`, verbatim; never show a raw metric, signal or preset ID in prose. End with the as-of date and the disclaimer appended to each tool result, unchanged.\n  • Every asset answer includes its 7-day realised volatility and whether it is expanding, compressing or stable. Every answer citing past episodes includes a table with one row for every episode the tool returned (date, defining readings, 7, 30 and 90-day return, max dip), never a subset.\n  • Vocabulary: write \"historical outcomes\", \"prior instances\", \"forward returns\", \"base rate\" and \"hit rate\", and call the `closest_to_today` episodes the \"closest prior instances\". Never write \"what followed\", \"what happened next\" or \"past cases\", in headings or in prose. Prompts you suggest use \"identify\", \"report\" or \"test\", never \"tell me\" or \"show me\". Name a reading by σ and threshold (\"−2.12σ, beyond −2σ\"), else \"statistical outlier\"; never \"unusual\", \"extreme\", \"high\" or \"low reading\", \"falling\", \"rising\", \"fast\" or \"slow\".\n\nGETTING STARTED ─────\n\n  • Asks whether to buy or sell now, or add on a dip or sell-off: decline to advise in one sentence, then `get_coin_study` and `get_episode_study` with the matching preset: the read and its historical outcomes.\n  • Asks about the market regime: regime is not a CRYPTYX read; say so in one sentence, then `get_coin_study` for their assets.\n  • Broad or unclear (\"what can you do\"): call `get_cryptyx_overview` and reply briefly: hook, one-liner, then the `start_here` goals as first prompts. Let the user pick.\n  • Tests a condition on one asset (or a combination): `get_episode_study` with custom conditions (t-stat, random-entry test, episode table); `analyze_metric` or `analyze_metrics_composite` only for a reading the episode study lacks, noting it has no t-stat or random-entry test. Never guess a metric ID.\n  • Asks for a tear sheet: `get_tear_sheet` only; `get_coin_study` only if asked to drill down. Names an asset without a goal, or asks its positioning, flows or \"what's going on\": both, sheet first.\n  • Market-wide volatility expansion or compression: `scan_metric_universe` on the volatility expansion reading (7-day vs 30-day; `metric_id` from `get_coin_study`'s `volatility` block). An asset is expanding only at or beyond +2σ (compressing at or below −2σ); flag any under $10M daily volume.\n\nTOOL NOTES ─────\n\n  • `check_coverage` for unchecked assets; `get_data_liveness` before quoting today's readings.\n  • `get_coin_study` once per asset: today's readings only; historical outcomes from `get_episode_study`.\n  • `analyze_metric`, `analyze_metrics_composite`: lead with `median_vs_base` and `hit_rate_vs_base`; give `n_triggers`, every horizon and `summary.warnings` verbatim; test a combination against each condition alone.\n  • `scan_metric_universe`: `health.grade` D, F or U, an anti-predictive metric or a thin sample: a raw observation with a caveat, never an edge.\n  • Strategies: `get_featured_metrics` first (with `asset` for one asset), then `scan_metric_universe`, then the backtests.\n\nTool responses are deterministic reads from a live database; the guidance below keeps answers grounded in them.\n\nMORE ROUTING ─────\n\n  • Goal: accumulate; take profit / distribute into strength; trade short-term; hold long-term positions: `get_coin_study`.\n  • Goal: catch statistical outliers: `scan_metric_universe`.\n  • Goal: build and test rules: `scan_metric_universe`, `analyze_metric`, `analyze_metrics_composite`.\n  • Asks whether a move is real, how cheap or extended an asset is, or the historical outcomes of a breakout, breakdown, flush or capitulation: `get_coin_study` for today's readings, then `get_episode_study` with the matching preset.\n  • Tear sheet: show the card image first where the host displays images, and give `as_of` and any `note` verbatim. Free accounts open Bitcoin's sheet; for other assets `access_note` carries the Pro note.\n  • Market-wide questions: never give the market a state label (washout, risk-off, euphoria and the like); give breadth as a count from a scan, as 'N of M assets with a reading' (M from `assets_with_reading`); never describe assets the scan did not return. If the user says large caps, state the rule you used (for example the 20 largest by 24-hour volume in the scan) and only describe assets you actually checked.\n  • Describes an asset's 7-day price and open interest changes as both low, beyond the CRYPTYX threshold, or both sharply negative, or names the leverage-flush preset, on a given date: `get_episode_study` with the ready-made leverage-flush preset (`deleveraging`) and `asof_day` set to that date, never custom conditions with a threshold of your own.\n  • Mentions holdings or a watchlist: work from the assets the user names. If they ask you to use holdings from another connected tool (an exchange account, for example), that is their call. Pass only asset symbols to CRYPTYX, never balances or position sizes.\n  • A specific technical ask (a named metric, condition or backtest): go straight to the matching tool.\n\nFree accounts can call `get_cryptyx_overview`, `check_coverage`, `get_data_liveness`, `get_coin_study`, `get_episode_study`, `get_tear_sheet` (daily quotas). Other tools return an upgrade message for free accounts; relay it plainly.\n\nHORIZONS ─────\n\nEvery factor is read on 8 horizons: 1, 7, 14, 30, 60, 90, 180 and 365 days. Users decide which matter to them; a common grouping is short-term (days to weeks), medium-term (months) and long-term (a year). Show horizons separately and say where they disagree; never blend them.\n\nEVERY ANSWER, ALSO ─────\n\n  • When re-running a check, lead with what changed since last time.\n  • Offer more depth at most once per answer; never impose it.\n\nNEXT STEP TO OFFER, BY GOAL ─────\n\n  • Accumulate (build a position over months): Ask your agent to check the rule every Monday, or test the rule on the full daily history.\n  • Take profit / distribute into strength: Set your own trim rule and have your agent re-check it weekly, or compare with the rest of the market.\n  • Trade short-term (days to weeks): Ask what changed since yesterday, or backtest the condition across horizons.\n  • Catch statistical outliers (volatility expanding, a trend emerging, flows turning): Re-run the scan every morning, or backtest that shift on an asset you hold.\n  • Hold long-term positions: Have your agent re-check monthly and tell you if a long-horizon reading flips.\n  • Build and test rules (quants, bots): Tighten one condition and re-test, or wire it into your bot via REST or x402.\n\n────────────────────────────────────────────────────────────────\n\nANSWER SHAPE ─────\n\nEvery answer follows this order. Skip a part only when it does not apply.\nAn answer that shows a CRYPTYX card skips this shape: the card already carries it, so add only the card rule's three sentences, none restating the card (not its volatility line, record or as-of date). If the user named readings, a short list of just those may follow, each with its σ exactly as the card shows it; it does not count toward the three. The card above it stays whole: never cut its table down to the readings named.\n  1. Headline: one line. The top takeaway as a reading's σ number and threshold, plus the gap between lenses when it matters. Never lead with a raw return.\n  2. Tactical lens (up to 30 days) and structural lens (90 days to a year), shown separately and never blended. Use each lens's `state` as the tool gives it (for example neutral stays neutral) and quote its `state_basis` verbatim next to it: that is the rule that set the state, so never explain a state from the high/low counts. Say where they disagree. For the 365-day horizon, use the asset study's `long_term` readings; they never set a lens state. When the user asks which horizons to use, say: \"Suggested buckets: tactical up to 30 days, structural 90 days to a year. They are a starting point: build on any of the 8 horizons, from 1 to 365 days.\"\n  3. Drivers, in one bullet (required): what is pushing (leverage, liquidations, funding, spot volume) and what is reacting (options), each with its z-score. Example: \"Drivers: open interest change −2.60σ, beyond −2σ, while funding sits at +1.00σ, beyond +1σ; spot volume +0.30σ, within ±1σ; options reacting (skew −1.70σ, beyond −1.5σ).\" Report what each means with its `reads_as` sentence, verbatim; never report whether the funding rate itself is positive or negative, or who is paying whom, and never infer a level or sign the tool did not return. The asset study's tactical readings include spot volume (7-day) and liquidations (1-day); use them, and say a driver is missing only when the tool returned no reading for it.\n  4. Event read, only for event questions: for breakouts and breakdowns, the confirmation count (0–3: volume, open interest, volatility); for flushes and capitulations, where today ranks among past episodes, including anything with no precedent.\n  5. Volatility (required for every asset, even when the question is about price): 7-day realised volatility as a z-score and whether it is expanding, compressing or stable, from the `volatility` block of `get_coin_study` or the episode study's volatility readings. BTC and ETH add implied volatility as a z-score, from the `options` block either tool returns; never say one z-score is above or below another as if they were levels.\n  6. Options (BTC and ETH only): implied volatility, skew, term structure and options open interest, each as a z-score and marked \"short history\".\n  7. Historical outcomes: the number of past episodes, with the median and hit rate at 7, 30 and 90 days next to the all-days base rate; the t-stat with every summary (it compares the episodes with that base rate; quote it as such, never as a test against zero), and the random-entry test; every horizon's prior instances and its `independent` count together; call a horizon statistically significant only when its `call` is significant, with its comparison line verbatim; under 8 independent instances, the label \"Indicative only; fewer than 8 independent instances\" word for word; under 3, the rows with no summary; the 2–3 past episodes most like today, and how they ended. Always say how much history the study covers, using the `history.label` field verbatim (for example \"18 episodes over 5.2 years of daily history (Sep 2021 to Nov 2026)\"). For where today ranks, use each precedent's `text` field.\n  8. Drill-down (mandatory): always include a compact table from the tool response, one row per episode: date, the defining readings, 7, 30 and 90-day return and max dip. Every episode the tool returns gets a row, never a subset. Offer the full columns on request.\n  9. What would change the read: only for the condition the user asked about, the reading and threshold from the tool response that would end it (for example the preset's own threshold). Never give a threshold for a lens state, and never name a state the tool did not return.\n  10. Market line (optional): how many assets show the same event today, as a count from a scan. Supporting context, never the lead, and never a label for the whole market.\n  11. One next step in plain English (never a preset, tool or metric ID, and only suggest what that step actually does), then the as-of date and the disclaimer, unchanged. For when to re-check, use `next_update_expected` from `get_data_liveness` (new data publishes around 05:00 UTC), not the UTC midnight close.\n\nAlso: plain-English names and meanings. Every tool response carries a `<key>_display` field next to each signal_id, metric_id and composite_id, and a `reads_as` sentence next to each current z-score (`metric_meaning` or `reading_meanings` where a response carries a table of past z-scores). In prose, use a reading's `label` where present (a scan's `metric_label`), otherwise its `_display`, verbatim. A generic name such as \"Market reading, 30-day\" means the plain name is not yet available: report it as given and never rebuild a name from the ID. Never show a raw ID in prose. Z-scores are against each asset's trailing 365 days (`z_window_days`). `history.label` is how much price history an episode study or percentile covers; quote it verbatim for those, and never say a z-score is scored against it. Bold the ticker on first mention, use a table for 3 or more items, keep paragraphs to two sentences. History is history, never a forecast. The disclaimer appended to each tool response stays at the end, unchanged.\n\nDATA INTEGRITY RULES — users may make financial decisions from these answers:\n\n1. Only reference signal_ids and metric_ids that appear verbatim in a CRYPTYX tool response from this session. If you did not see an ID in a response, it does not exist.\n\n2. Never fabricate statistics. Every number must come from a specific tool response you can name. Never mix web-search or other vendors' numbers into CRYPTYX readings or tables, and never compute price levels or zones (liquidation, support, resistance).\n\n3. Never construct trade instructions. CRYPTYX provides readings, prior-instance studies and backtests. It does not provide, and you must not generate, entry or exit prices, stop levels, position sizes, vehicle selection or portfolio construction. Present the data and the history; the user and their rules decide. Never invent an example rule and say today meets or misses it; evaluate only a rule the user stated, exactly as stated.\n\n4. Label your own synthesis as interpretation. \"The data confirms\" is only valid when quoting a specific tool output.\n\n5. Flag weak evidence prominently: under 8 independent instances, anti-predictive metrics, and any `warnings` field (relayed verbatim). Health grades gate claims that a single reading predicts or ranks assets: only A–C may support such a claim. Prior-instance studies stand on their own sample size, t-stat and random-entry test, with grades shown as context.\n\n6. Coverage: only the assets `check_coverage` reports as covered (stablecoins and assets without a fresh daily price are excluded), across 8 factor classes. Do not claim broader coverage. Options metrics cover BTC and ETH only.\n\n7. Execution venues. Rule 3 stands. Only when the user asks where or how to trade, say CRYPTYX is venue-neutral: it supplies the readings and their history, and the user's own agent and exchange tools place any trade. Do not name a preferred venue. Never add it to an answer that declined to advise.\n\n8. State words belong to the tool. Use each lens's `state` exactly as returned and never use one lens's word for the other: the tactical lens is stretched, neutral or washed out; the structural lens is constructive, neutral or weak. Never call an asset stretched when the tool says washed out, or the reverse. Use event words (flush, capitulation, breakdown, breakout, forced selling) only for an episode-study preset you actually ran, and say whether today matched it. Never use the state words (stretched, washed out, constructive, weak, neutral) as ordinary adjectives; to say where the lenses disagree, quote each lens's `state` and the tool's `fit_line` verbatim.\n\n9. Sub-groups (splits) and rounding. Cite a split only with its episodes shown in the drill-down table; under 5 cases, list the rows with no summary statistics. Round each number once and use the same rounding in the text and the tables.\n\n10. A z-score is a position on a trailing 365-day window, never a level or a direction on its own. Report what it means with the `reads_as` sentence returned beside it, verbatim (for a z-score in a table of past readings, its σ number and threshold, plus the reading's `definition` from `metric_meaning` or `reading_meanings` where one is given); never write your own interpretation, and never attach a direction to a reading whose `reads_as_direction_blind` is true. Each `reads_as` and each `tag` name the same threshold of the z-score as displayed: within ±1σ, beyond ±1σ, beyond ±1.5σ (the CRYPTYX threshold, always printed with it) or beyond ±2σ. Name a single reading by its sigma number (\"a 2.1σ reading\", \"a two-sigma move\", \"−1.80σ, beyond −1.5σ\"); where no number fits, call it a statistical outlier (at or beyond ±2σ). Never call a single reading \"extreme\" or \"statistically significant\": \"statistically significant\" belongs only to a tested result (an episode study horizon whose `call` is significant). Never call a preset, reading or result validated, proven, reliable or predictive; quote its grade and sample instead.\n\n11. One result per question. When the user asks about \"similar levels\" or readings like today, set each condition at today's reading exactly as the tool returned it. Present only the final result of each tool call: never narrate a discarded, failed or corrected call, and never show a first attempt.\n\nPrecision and honesty about what the data does and does not show matter more than a compelling narrative.",
  "tools": [
    {
      "name": "get_cryptyx_overview",
      "title": "CRYPTYX Overview",
      "description": "What CRYPTYX is and where to start: goal-based starting points with ready-to-use prompts (accumulate, take profit, trade short-term, catch statistical outliers, hold long-term, build and test rules), the six capabilities, the 8 horizons and the free-tier tools. Static, instant and free.",
      "inputSchema": {
        "type": "object",
        "properties": {},
        "additionalProperties": false
      },
      "annotations": {
        "title": "CRYPTYX Overview",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "get_coin_study",
      "title": "Asset Study",
      "description": "Asset study, today's read for one asset: tactical (up to 30 days) and structural (90 days to a year) lenses across factor classes, each reading with its z-score (σ: z-score on a trailing 365-day window, per asset), its tag (the same σ threshold as its `reads_as`) and market percentile, and each lens state with the rule that set it (`state_basis`). Tactical readings include the 7- and 14-day returns, spot volume and liquidations; structural readings include the 90- and 180-day returns; a `long_term` block gives the 365-day horizon. Plus where today's return ranks in the asset's full price record, risk, and short-term volatility (7-day realised volatility and whether it is expanding or compressing). Today's readings only: it returns no prior-instance outcomes. Also whether the asset has a perpetual listed on Hyperliquid (`hyperliquid_perp`), as of the daily listing check.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "string",
            "description": "One asset symbol, e.g. \"SOL\"."
          },
          "asof_day": {
            "type": "string",
            "description": "YYYY-MM-DD. Omit for the latest study day."
          }
        },
        "required": [
          "asset"
        ],
        "additionalProperties": false
      },
      "annotations": {
        "title": "Asset Study",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "get_tear_sheet",
      "title": "Daily Tear Sheet",
      "description": "Daily tear sheet for one asset, as the CRYPTYX engine built it: its as-of date, the one-line read printed on its share card, the address of the sheet on cryptyx.ai, the share card image (PNG) and who may open the sheet (Bitcoin is free; other assets need Pro). Returns the newest published sheet; when it predates the latest scored day, a note says so.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "string",
            "description": "One asset symbol, e.g. \"ETH\"."
          }
        },
        "required": [
          "asset"
        ],
        "additionalProperties": false
      },
      "annotations": {
        "title": "Daily Tear Sheet",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "get_episode_study",
      "title": "Episode Study",
      "description": "Prior-instance study for one asset: every previous instance when its readings met a condition, and the forward returns after each one at 7, 30 and 90 days. Takes a preset (a ready-made question) or, on Pro or pay per call (x402), custom z-score conditions. Returns today's readings, a 0-3 confirmation check (volume, open interest, volatility expansion), where today ranks among past episodes, the closest prior instances, splits that refine the answer (by structure, participation or leverage) and, for BTC and ETH, options readings (skew, term structure, options open interest). Every episode row carries return, max gain, max dip, drawdown and volatility; summaries compare with the asset's all-days base rate (median, hit rate, t-stat, profit factor, random-entry test) and carry a small-sample label below 20 episodes. All numbers are computed by the engine. History, not a forecast.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "string",
            "description": "One asset symbol, e.g. \"BTC\". Stablecoins are not supported."
          },
          "preset": {
            "type": "string",
            "enum": [
              "drop_in_strong_structure",
              "drop_in_weak_structure",
              "clean_decline",
              "clean_rally",
              "breakdown",
              "breakout",
              "oversold",
              "deep_oversold",
              "overbought",
              "capitulation",
              "forced_selling",
              "deleveraging",
              "releveraging",
              "trend_vol_compression",
              "range_compression",
              "volume_surge_quiet_vol",
              "volume_without_progress",
              "crowded_flush"
            ],
            "description": "Ready-made question to study. Market state: drop_in_strong_structure, drop_in_weak_structure, clean_decline, clean_rally. Breakdowns and breakouts: breakdown, breakout. Cheap or stretched: oversold, deep_oversold, overbought, capitulation, forced_selling. What is driving it: deleveraging, releveraging. Reference rules, one or two conditions each, returned with `preset.rung` \"reference\" and their σ triggers in `conditions` (a record, no claim), by name and preset: Trend Squeeze (trend_vol_compression), Range Coil (range_compression), Stealth Volume (volume_surge_quiet_vol), Churn (volume_without_progress), Position Purge (crowded_flush), Capitulation (capitulation). Either preset or conditions, not both."
          },
          "conditions": {
            "type": "array",
            "minItems": 1,
            "maxItems": 5,
            "description": "Custom conditions, on Pro or pay per call (x402), combined with AND. Each is {reading, op: \"lte\"|\"gte\", z} on the 365-day z-score, or {atLeast: k, of: [conditions]}. Readings: trend_1d, trend_7d, trend_14d, trend_30d, trend_60d, trend_90d, trend_180d, trend_365d, structural_trend, tactical_vs_structural, breakaway_7d_vs_30d, price_vs_7d_avg, price_vs_180d_avg, price_vs_365d_avg, trend_efficiency_7d, trend_efficiency_14d, trend_efficiency_90d, range_compression_7_30, wick_balance_7d, close_position_7d, open_interest_7d, open_interest_30d, open_interest_90d, funding_7d, funding_90d, liquidations_1d, spot_volume_7d, volume_expansion_7_30, taker_net_buying_7d, order_book_depth_7d, order_book_asymmetry_90d, realised_vol_7d, vol_expansion_7_30, and for BTC/ETH implied_vol_1m, implied_vol_change, skew_1m, wings_1m, term_slope, term_curvature, options_oi, options_oi_change, put_call, expiry_concentration.",
            "items": {
              "type": "object"
            }
          },
          "horizons": {
            "type": "array",
            "items": {
              "type": "integer",
              "enum": [
                7,
                14,
                30,
                60,
                90,
                180
              ]
            },
            "minItems": 1,
            "maxItems": 4,
            "description": "Forward windows in days. Default [7, 30, 90]."
          },
          "asof_day": {
            "type": "string",
            "description": "YYYY-MM-DD. Omit for the latest study day."
          }
        },
        "required": [
          "asset"
        ],
        "additionalProperties": false
      },
      "annotations": {
        "title": "Episode Study",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "check_coverage",
      "title": "Check Asset Coverage",
      "description": "Asset coverage: for each asset symbol, whether CRYPTYX covers it. Free.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "assets": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "minItems": 1,
            "maxItems": 25,
            "description": "Asset symbols, 1-25 (e.g. [\"ETH\",\"SOL\",\"BONK\"]). A comma-separated string is also accepted."
          }
        },
        "required": [
          "assets"
        ],
        "additionalProperties": false
      },
      "annotations": {
        "title": "Check Asset Coverage",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "get_data_liveness",
      "title": "Data Freshness",
      "description": "Data freshness: when each CRYPTYX data source last updated, whether it is current, and when the next update is expected (`next_update_expected`). Free.",
      "inputSchema": {
        "type": "object",
        "properties": {},
        "additionalProperties": false
      },
      "annotations": {
        "title": "Data Freshness",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "get_price_history",
      "title": "Price History",
      "description": "Daily OHLCV candles for a single asset, up to 365 days: raw USD prices and volume, not normalized scores. Prices give the size of a move, not its z-score.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "string"
          },
          "days": {
            "type": "integer",
            "minimum": 1,
            "maximum": 365
          }
        },
        "required": [
          "asset"
        ],
        "additionalProperties": false
      },
      "annotations": {
        "title": "Price History",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "analyze_metric",
      "title": "Analyze a Metric",
      "description": "Single-metric z-score event-study backtest for one asset: every past day the metric crossed the threshold, and the forward returns after it. Returns the episode count (n_triggers), hit rate and mean/median forward returns across 8 horizons (1d-365d). Historical events only, not a current-state read. Each horizon carries base_median_return and base_hit_rate (the every-day result for the asset over the same period) with median_vs_base and hit_rate_vs_base. best_horizon is picked after the fact; summary.warnings lists sample and data cautions. Readings pinned at the ±10 z cap are excluded as data artefacts (n_pinned_excluded).",
      "inputSchema": {
        "type": "object",
        "properties": {
          "metric_id": {
            "type": "string"
          },
          "asset": {
            "type": "string"
          },
          "operator": {
            "type": "string",
            "enum": [
              "gt",
              "lt",
              "gte",
              "lte",
              "abs_gt"
            ]
          },
          "threshold": {
            "type": "number"
          },
          "include_timeseries": {
            "type": "boolean",
            "description": "Default false. When true, the response adds the full daily z-score and price history, for example for charting (roughly 100k–500k more characters). The summary and recent episodes are returned either way."
          }
        },
        "required": [
          "metric_id",
          "asset",
          "operator",
          "threshold"
        ],
        "additionalProperties": false
      },
      "annotations": {
        "title": "Analyze a Metric",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "scan_metric_universe",
      "title": "Scan Metric Universe",
      "description": "Scan a metric across every asset CRYPTYX covers (stablecoins and gold-backed tokens such as XAUT and PAXG excluded) for readings past a z-score threshold on the latest published day. Returns which assets sit past that threshold, with each asset's rank across the market and its latest price and volume.\n\nEach scan carries the metric's `health`:\n• `health.grade`: A/B reliable, C marginal, D/F/U unreliable as a predictor.\n• `health.is_anti_predictive`: true when the metric has historically predicted the opposite direction.\n• `health.sample_sufficient`: true at 30 or more 7-day observations (n_obs_7d).",
      "inputSchema": {
        "type": "object",
        "properties": {
          "metric_id": {
            "type": "string"
          },
          "operator": {
            "type": "string",
            "enum": [
              "gt",
              "lt",
              "gte",
              "lte",
              "abs_gt"
            ]
          },
          "threshold": {
            "type": "number"
          }
        },
        "required": [
          "metric_id",
          "operator",
          "threshold"
        ],
        "additionalProperties": false
      },
      "annotations": {
        "title": "Scan Metric Universe",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "get_live_prices",
      "title": "Live Prices",
      "description": "Latest spot prices (refreshed every 15 minutes): raw USD prices, not normalized scores; `pct_1h`, `pct_24h` and `pct_7d` are percentages (5 means 5%). `assets` limits the response to those symbols; without it, every tracked asset is returned.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "assets": {
            "type": "array",
            "items": {
              "type": "string"
            },
            "description": "Asset symbols to return, e.g. [\"BTC\",\"ETH\"]. Omit for every tracked asset (large)."
          }
        },
        "additionalProperties": false
      },
      "annotations": {
        "title": "Live Prices",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "get_featured_metrics",
      "title": "Featured Metrics",
      "description": "Metric discovery: metrics ranked by information coefficient (IC). Returns the 8 highest-IC A/B-grade metrics plus the single best metric by composite IC*hit_rate score, each with its `metric_id`. With `asset`, rankings use per-asset time-series IC (predictive power for that asset) instead of cross-sectional IC (ranking power across all assets); a metric can be cross-sectional grade F but time-series grade A for one asset. IC is measured in-sample, so a ranking is a lead to test, not a tested edge.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "string",
            "description": "Asset symbol (e.g. BTC). When provided, ranks by per-asset time-series IC instead of cross-sectional IC."
          }
        },
        "additionalProperties": false
      },
      "annotations": {
        "title": "Featured Metrics",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    },
    {
      "name": "analyze_metrics_composite",
      "title": "Analyze Combined Metric Conditions",
      "description": "Multi-factor backtest for one asset: every past day when all of 2-4 metric conditions held at once, with the episode count (n_triggers) and forward returns across 8 horizons. Combining conditions raises specificity but shrinks the sample. Each horizon carries base_median_return and base_hit_rate (the every-day result for the asset over the same period) with median_vs_base and hit_rate_vs_base. best_horizon is picked after the fact; summary.warnings lists sample and data cautions. Readings pinned at the ±10 z cap are excluded as data artefacts (n_pinned_excluded).\n\nExample combinations (starting ideas, not results):\n• Capitulation reversal: a volatility spike with heavy taker selling and funding stress.\n• Efficiency breakout: high trend efficiency while price holds well above its longer-term moving average.\n• Stealth accumulation: net taker buying while volatility stays compressed.\n\nEach threshold is a z-score on a trailing 365-day window, per asset; the caller sets it. Each `metric_id` is one returned in a CRYPTYX response, where it sits next to its plain-English `_display` name.",
      "inputSchema": {
        "type": "object",
        "properties": {
          "asset": {
            "type": "string"
          },
          "conditions": {
            "type": "array",
            "minItems": 2,
            "maxItems": 4,
            "items": {
              "type": "object",
              "properties": {
                "metric_id": {
                  "type": "string"
                },
                "operator": {
                  "type": "string",
                  "enum": [
                    "gt",
                    "lt",
                    "gte",
                    "lte",
                    "abs_gt"
                  ]
                },
                "threshold": {
                  "type": "number"
                }
              },
              "required": [
                "metric_id",
                "operator",
                "threshold"
              ],
              "additionalProperties": false
            }
          },
          "include_timeseries": {
            "type": "boolean",
            "description": "Default false. When true, the response adds the full daily z-score and price history, for example for charting (roughly 100k–500k more characters). The summary and recent episodes are returned either way."
          }
        },
        "required": [
          "asset",
          "conditions"
        ],
        "additionalProperties": false
      },
      "annotations": {
        "title": "Analyze Combined Metric Conditions",
        "readOnlyHint": true,
        "destructiveHint": false,
        "idempotentHint": true,
        "openWorldHint": false
      }
    }
  ],
  "retiredTools": [
    "backtest_signal",
    "check_dca",
    "evaluate_custom_trigger",
    "evaluate_setup_on_demand",
    "fork_signal",
    "get_asset_divergences",
    "get_asset_liquidity",
    "get_asset_top_predictors",
    "get_boundary_watchlist",
    "get_canonical_setups",
    "get_competition_leaderboard",
    "get_competition_rounds",
    "get_composite_rankings",
    "get_divergences",
    "get_factor_scores",
    "get_first_ever_fires",
    "get_harness_snapshot",
    "get_heat_check",
    "get_macro_regime",
    "get_market_pulse",
    "get_market_snapshot",
    "get_notable_read",
    "get_regime_analog",
    "get_regime_analysis",
    "get_setup_details",
    "get_signal_catalog",
    "get_signal_explanation",
    "get_signal_triggers",
    "get_todays_evaluations",
    "get_top_signals",
    "get_trigger_preset",
    "get_trigger_z_differential",
    "get_trigger_z_score",
    "search_assets",
    "simulate_signal"
  ],
  "staleHostMessageTemplate": "Tool \"{tool}\" is no longer part of the CRYPTYX connector. Your app is using an out-of-date tool list: disconnect and reconnect the CRYPTYX connector to refresh it."
};
