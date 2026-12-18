import { MAX_LEVEL, MIN_LEVEL } from './constants/index.ts';
import { CompactorError } from './errors/compactor-error.ts';
import type { DecompressOptions } from './options.ts';
import { describeType } from './util/describe.ts';

/** Option checks shared by every entry point, so each mistake gets the same helpful message. */

export function assertOptionsObject(
  options: unknown,
  method: string,
  known: readonly string[],
): void {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new CompactorError(
      'INVALID_OPTION',
      `The options of ${method}() must be an object, but received ${describeType(options)}.`,
    );
  }
  for (const key of Object.keys(options)) {
    if (!known.includes(key)) {
      const list = known.map((name) => `\`${name}\``).join(', ');
      throw new CompactorError(
        'INVALID_OPTION',
        `Unknown option \`${key}\` for ${method}(). Valid options: ${list}.`,
      );
    }
  }
}

export function resolveLevel(level: unknown): number {
  if (
    typeof level !== 'number' ||
    !Number.isInteger(level) ||
    level < MIN_LEVEL ||
    level > MAX_LEVEL
  ) {
    throw new CompactorError(
      'INVALID_OPTION',
      `Option \`level\` must be a whole number from ${MIN_LEVEL} (fastest) to ${MAX_LEVEL} ` +
        `(smallest), but received ${formatValue(level)}.`,
    );
  }
  return level;
}

export function resolveChecksum(checksum: unknown): boolean {
  if (typeof checksum !== 'boolean') {
    throw new CompactorError(
      'INVALID_OPTION',
      `Option \`checksum\` must be true or false, but received ${formatValue(checksum)}.`,
    );
  }
  return checksum;
}

export function resolveMaxOutputBytes(options: DecompressOptions, method: string): number {
  assertOptionsObject(options, method, ['maxOutputBytes']);
  const { maxOutputBytes } = options;
  if (maxOutputBytes === undefined) return Infinity;
  if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 0) {
    throw new CompactorError(
      'INVALID_OPTION',
      `Option \`maxOutputBytes\` must be a whole number of bytes (0 or more), but received ` +
        `${formatValue(maxOutputBytes)}.`,
    );
  }
  return maxOutputBytes;
}

export function formatValue(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return describeType(value);
}
