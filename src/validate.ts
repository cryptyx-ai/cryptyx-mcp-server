/**
 * Runtime checks for CLI input, run before any request. Each check returns the clean value or throws
 * InputError with a message the CLI prints as is. The rules match the CRYPTYX slicer API.
 */

export const OPERATORS = ['gt', 'lt', 'gte', 'lte', 'abs_gt'] as const;
export type Operator = (typeof OPERATORS)[number];

export const MIN_CONDITIONS = 2;
export const MAX_CONDITIONS = 4;

export interface Condition {
  metric_id: string;
  operator: Operator;
  threshold: number;
}

export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InputError';
  }
}

export function requireText(value: unknown, name: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new InputError(`${name} must not be empty.`);
  return value.trim();
}

export function requireOperator(value: unknown, name = 'operator'): Operator {
  if (typeof value === 'string' && (OPERATORS as readonly string[]).includes(value)) return value as Operator;
  throw new InputError(`${name} must be one of ${OPERATORS.join(', ')} (got ${JSON.stringify(value)}).`);
}

/** A finite number, given as a number or as numeric text ("2", "-1.5"). Empty text is not zero. */
export function requireFiniteNumber(value: unknown, name: string): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(n)) throw new InputError(`${name} must be a finite number (got ${JSON.stringify(value)}).`);
  return n;
}

/** Parse and check the composite `--conditions` JSON: an array of 2 to 4 complete conditions. */
export function parseConditions(json: unknown): Condition[] {
  if (typeof json !== 'string' || json.trim() === '') throw new InputError('--conditions must not be empty.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new InputError('--conditions is not valid JSON. Pass a JSON array of 2 to 4 conditions.');
  }
  if (!Array.isArray(parsed)) throw new InputError('--conditions must be a JSON array of conditions.');
  if (parsed.length < MIN_CONDITIONS || parsed.length > MAX_CONDITIONS) {
    throw new InputError(`--conditions needs ${MIN_CONDITIONS} to ${MAX_CONDITIONS} conditions (got ${parsed.length}).`);
  }
  return parsed.map((raw, i) => {
    const where = `condition ${i + 1}`;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new InputError(`${where} must be an object with metric_id, operator and threshold.`);
    }
    const c = raw as Record<string, unknown>;
    // JSON thresholds must be numbers, not text.
    if (typeof c.threshold !== 'number' || !Number.isFinite(c.threshold)) {
      throw new InputError(`${where}: threshold must be a finite number (got ${JSON.stringify(c.threshold)}).`);
    }
    return {
      metric_id: requireText(c.metric_id, `${where}: metric_id`),
      operator: requireOperator(c.operator, `${where}: operator`),
      threshold: c.threshold,
    };
  });
}
