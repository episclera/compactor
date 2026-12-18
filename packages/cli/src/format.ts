import { UsageError } from './errors.ts';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}

export function formatPercent(part: number, whole: number): string {
  if (whole === 0) return '—';
  return `${((part / whole) * 100).toFixed(1)}%`;
}

export function formatDuration(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

const SIZE_UNITS: Record<string, number> = {
  '': 1,
  B: 1,
  KB: 1024,
  MB: 1024 ** 2,
  GB: 1024 ** 3,
  TB: 1024 ** 4,
};

/** "500", "64KB", "1.5 GB" → bytes. */
export function parseSize(text: string, flag: string, command: string): number {
  const match = /^\s*(\d+(?:\.\d+)?)\s*([KMGT]?B?)\s*$/i.exec(text);
  const unit = match ? SIZE_UNITS[match[2]!.toUpperCase().replace(/^([KMGT])$/, '$1B')] : undefined;
  if (!match || unit === undefined) {
    throw new UsageError(
      `--${flag} must be a size like 500, 64KB, 10MB or 2GB, but got '${text}'.`,
      command,
    );
  }
  return Math.floor(Number(match[1]) * unit);
}
