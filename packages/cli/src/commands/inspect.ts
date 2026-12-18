import { inspect, type CompressedInfo } from '@compactor/core';
import type { FlagSpec, ParsedArgs } from '../args.ts';
import { formatBytes, formatPercent } from '../format.ts';
import { readStdin, readWhole, type Io } from '../io.ts';
import { looksLikeText } from './decompress.ts';
import { resolveSources, sourceLabel, type Source } from './shared.ts';

const COMMAND = 'inspect';

export const inspectFlags: readonly FlagSpec[] = [
  { name: 'value', short: 'v', value: true },
  { name: 'json' },
];

async function load(source: Source, io: Io): Promise<string | Uint8Array> {
  if (source.type === 'value') return source.value;
  const bytes = source.type === 'file' ? await readWhole(source.path) : await readStdin(io);
  return looksLikeText(bytes.subarray(0, 64)) ? new TextDecoder().decode(bytes) : bytes;
}

const METHOD_LABELS: Record<CompressedInfo['method'], string> = {
  lz: 'compressed',
  stored: 'stored as-is (compressing would not have made it smaller)',
  stream: 'compressed in blocks (written by a stream)',
};

export function describeInfo(info: CompressedInfo): string {
  const compressedUnit =
    info.output === 'text'
      ? `${info.compressedLength} characters`
      : formatBytes(info.compressedLength);
  const rows: [string, string][] = [
    ['format', `Compactor format ${info.format}`],
    ['method', METHOD_LABELS[info.method]],
    ['original', `${info.original}, ${formatBytes(info.originalBytes)}`],
    [
      'compressed',
      `${compressedUnit} (${info.output}${info.dictionary ? `, '${info.dictionary}' dictionary` : ''}), ` +
        `${formatPercent(info.compressedLength, info.originalBytes)} of the original`,
    ],
    ['checksum', info.checksum ? 'CRC-32' : 'none'],
  ];
  return rows.map(([label, value]) => `${label.padEnd(11)} ${value}`).join('\n') + '\n';
}

export async function runInspect(args: ParsedArgs, io: Io): Promise<boolean> {
  const sources = resolveSources(
    args,
    io,
    COMMAND,
    `Nothing to inspect. Pass a .compactor file, a value with --value "…", or pipe one in.`,
  );
  const json = args.flags.has('json');
  const results: Record<string, unknown>[] = [];
  for (const source of sources) {
    const info = inspect(await load(source, io));
    if (json)
      results.push({
        source: sourceLabel(source),
        ...info,
        ratio: Number.isFinite(info.ratio) ? info.ratio : null,
      });
    else
      io.stdout.write(
        `${sources.length > 1 ? `${sourceLabel(source)}\n` : ''}${describeInfo(info)}`,
      );
  }
  if (json)
    io.stdout.write(`${JSON.stringify(results.length === 1 ? results[0] : results, null, 2)}\n`);
  return true;
}
