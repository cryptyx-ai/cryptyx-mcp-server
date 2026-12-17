import { defineCommand } from 'citty';
import { apiFetch, apiPost, getConfig } from '../api-client.js';
import { printTable, printKeyValue } from '../formatters/table.js';
import { spinner, handleError } from '../formatters/common.js';
import { OPERATORS, parseConditions, type Condition, requireFiniteNumber, requireOperator, requireText } from '../validate.js';

const featured = defineCommand({
  meta: { name: 'featured', description: 'Top-performing metrics by information coefficient (IC)' },
  args: {
    json: { type: 'boolean', description: 'Raw JSON output' },
    'api-key': { type: 'string', description: 'Override API key' },
    'api-url': { type: 'string', description: 'Override base URL' },
  },
  async run({ args }) {
    const s = spinner('Fetching featured metrics…');
    try {
      const cfg = getConfig({ apiKey: args['api-key'], baseUrl: args['api-url'] });
      const data = await apiFetch('/api/metrics/slicer/featured', undefined, cfg);
      s.succeed('Featured metrics');
      if (args.json) return console.log(JSON.stringify(data, null, 2));
      printTable(data);
    } catch (err) {
      s.fail('Failed');
      handleError(err);
    }
  },
});

const analyze = defineCommand({
  meta: { name: 'analyze', description: 'Single-metric z-score backtest with forward returns' },
  args: {
    metric: { type: 'positional', description: 'Metric ID (e.g. TR_ADX_14D)', required: true },
    asset: { type: 'positional', description: 'Asset symbol (e.g. BTC)', required: true },
    operator: { type: 'string', description: `Z-score operator: ${OPERATORS.join(', ')}`, required: true },
    threshold: { type: 'string', description: 'Z-score threshold value', required: true },
    json: { type: 'boolean', description: 'Raw JSON output' },
    'api-key': { type: 'string', description: 'Override API key' },
    'api-url': { type: 'string', description: 'Override base URL' },
  },
  async run({ args }) {
    let body: { metric_id: string; asset: string; operator: string; threshold: number };
    try {
      body = {
        metric_id: requireText(args.metric, 'metric'),
        asset: requireText(args.asset, 'asset'),
        operator: requireOperator(args.operator, '--operator'),
        threshold: requireFiniteNumber(args.threshold, '--threshold'),
      };
    } catch (err) {
      handleError(err);
    }
    const s = spinner(`Analyzing ${body.metric_id} for ${body.asset}…`);
    try {
      const cfg = getConfig({ apiKey: args['api-key'], baseUrl: args['api-url'] });
      const data = await apiPost('/api/metrics/slicer', body, cfg);
      s.succeed('Metric analysis');
      if (args.json) return console.log(JSON.stringify(data, null, 2));
      printKeyValue(data as Record<string, unknown>);
    } catch (err) {
      s.fail('Failed');
      handleError(err);
    }
  },
});

const scan = defineCommand({
  meta: { name: 'scan', description: 'Scan a metric across every covered asset for z-score extremes' },
  args: {
    metric: { type: 'positional', description: 'Metric ID to scan', required: true },
    operator: { type: 'string', description: `Z-score operator: ${OPERATORS.join(', ')}`, required: true },
    threshold: { type: 'string', description: 'Z-score threshold value', required: true },
    json: { type: 'boolean', description: 'Raw JSON output' },
    'api-key': { type: 'string', description: 'Override API key' },
    'api-url': { type: 'string', description: 'Override base URL' },
  },
  async run({ args }) {
    let params: { metric_id: string; operator: string; threshold: string };
    try {
      params = {
        metric_id: requireText(args.metric, 'metric'),
        operator: requireOperator(args.operator, '--operator'),
        threshold: String(requireFiniteNumber(args.threshold, '--threshold')),
      };
    } catch (err) {
      handleError(err);
    }
    const s = spinner(`Scanning ${params.metric_id} across universe…`);
    try {
      const cfg = getConfig({ apiKey: args['api-key'], baseUrl: args['api-url'] });
      const data = await apiFetch('/api/metrics/slicer/scan', params, cfg);
      s.succeed('Universe scan');
      if (args.json) return console.log(JSON.stringify(data, null, 2));
      printTable(data);
    } catch (err) {
      s.fail('Failed');
      handleError(err);
    }
  },
});

const composite = defineCommand({
  meta: { name: 'composite', description: 'Multi-factor z-score intersection backtest (2-4 conditions)' },
  args: {
    asset: { type: 'positional', description: 'Asset symbol (e.g. BTC)', required: true },
    conditions: {
      type: 'string',
      description:
        'JSON array of 2 to 4 conditions, e.g. \'[{"metric_id":"VOL_RV_7D","operator":"gt","threshold":2},{"metric_id":"TR_ADX_14D","operator":"lt","threshold":-1}]\'',
      required: true,
    },
    json: { type: 'boolean', description: 'Raw JSON output' },
    'api-key': { type: 'string', description: 'Override API key' },
    'api-url': { type: 'string', description: 'Override base URL' },
  },
  async run({ args }) {
    let body: { asset: string; conditions: Condition[] };
    try {
      body = { asset: requireText(args.asset, 'asset'), conditions: parseConditions(args.conditions) };
    } catch (err) {
      handleError(err);
    }
    const s = spinner(`Running composite analysis for ${body.asset}…`);
    try {
      const cfg = getConfig({ apiKey: args['api-key'], baseUrl: args['api-url'] });
      const data = await apiPost('/api/metrics/slicer/composite', body, cfg);
      s.succeed('Composite analysis');
      if (args.json) return console.log(JSON.stringify(data, null, 2));
      printKeyValue(data as Record<string, unknown>);
    } catch (err) {
      s.fail('Failed');
      handleError(err);
    }
  },
});

export default defineCommand({
  meta: { name: 'metrics', description: 'Metric analysis, scanning, and composite backtesting' },
  subCommands: { featured, analyze, scan, composite },
});
