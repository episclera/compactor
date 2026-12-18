import {
  compress,
  createCompressStream,
  DICTIONARIES,
  type CompressionLevel,
  type DictionaryName,
} from '@compactor/core';
import type { FlagSpec, ParsedArgs } from '../args.ts';
import { UsageError } from '../errors.ts';
import { formatBytes, formatDuration, formatPercent } from '../format.ts';
import {
  fileReadStream,
  fileSize,
  pipeCounting,
  readStdin,
  readWhole,
  stdinStream,
  stdoutStream,
  writeAtomically,
  writeWholeAtomically,
  type Io,
} from '../io.ts';
import {
  checkDestination,
  EXTENSION,
  resolveDestination,
  resolveSources,
  sourceLabel,
  type Destination,
  type Source,
} from './shared.ts';

const COMMAND = 'compress';

export const compressFlags: readonly FlagSpec[] = [
  { name: 'value', short: 'v', value: true },
  { name: 'output', short: 'o', value: true },
  { name: 'out-dir', value: true },
  { name: 'level', short: 'l', value: true },
  { name: 'text', short: 't' },
  { name: 'binary', short: 'b' },
  { name: 'dictionary', short: 'd', value: true },
  { name: 'no-checksum' },
  { name: 'force', short: 'f' },
  { name: 'quiet', short: 'q' },
];

interface Settings {
  readonly level: CompressionLevel;
  readonly checksum: boolean;
  readonly format: 'text' | 'binary';
  readonly dictionary: DictionaryName | undefined;
}

/** Runs `compress` for one source. Returns nothing; reports on stderr unless --quiet. */
export async function compressOne(
  args: ParsedArgs,
  io: Io,
  source: Source,
  destination: Destination,
  settings: Settings,
): Promise<void> {
  const started = performance.now();
  await checkDestination(args, source, destination);
  if (destination.type === 'stdout' && settings.format === 'binary' && io.stdout.isTTY) {
    throw new UsageError(
      `Refusing to print binary data to the terminal. Add --text for a printable value, or send it ` +
        `to a file with -o <file> (or > file).`,
      COMMAND,
    );
  }

  let originalBytes: number;
  let compressedBytes: number;

  if (settings.format === 'text') {
    const input =
      source.type === 'value'
        ? source.value
        : source.type === 'file'
          ? await readWhole(source.path)
          : await readStdin(io);
    originalBytes = typeof input === 'string' ? Buffer.byteLength(input) : input.length;
    const value = compress(input, {
      level: settings.level,
      checksum: settings.checksum,
      ...(settings.dictionary ? { dictionary: settings.dictionary } : {}),
    });
    compressedBytes = value.length;
    if (destination.type === 'stdout') io.stdout.write(`${value}\n`);
    else await writeWholeAtomically(destination.path, `${value}\n`);
  } else if (source.type === 'value') {
    const packed = compress(source.value, {
      output: 'bytes',
      level: settings.level,
      checksum: settings.checksum,
    });
    originalBytes = Buffer.byteLength(source.value);
    compressedBytes = packed.length;
    if (destination.type === 'stdout') io.stdout.write(packed);
    else await writeWholeAtomically(destination.path, packed);
  } else {
    // Binary files and stdin are streamed: memory stays flat however large the input is.
    // Checking the file first turns "missing" or "is a directory" into a clear message.
    if (source.type === 'file') await fileSize(source.path);
    let counted = 0;
    const input = (
      source.type === 'file' ? fileReadStream(source.path) : stdinStream(io)
    ).pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          counted += chunk.length;
          controller.enqueue(chunk);
        },
      }),
    );
    const compressed = input.pipeThrough(
      createCompressStream({ level: settings.level, checksum: settings.checksum }),
    );
    if (destination.type === 'stdout') {
      compressedBytes = await pipeCounting(compressed, stdoutStream(io));
    } else {
      let written = 0;
      await writeAtomically(destination.path, async (file) => {
        written = await pipeCounting(compressed, file);
      });
      compressedBytes = written;
    }
    originalBytes = counted;
  }

  if (!args.flags.has('quiet') && destination.type === 'file') {
    io.stderr.write(
      `${sourceLabel(source)} → ${destination.path}  ${formatBytes(originalBytes)} → ` +
        `${formatBytes(compressedBytes)} (${formatPercent(compressedBytes, originalBytes)})  ` +
        `${formatDuration(performance.now() - started)}\n`,
    );
  }
}

export function compressSettings(args: ParsedArgs): Settings {
  const text = args.flags.has('text');
  const binary = args.flags.has('binary');
  const dictionary = args.flags.get('dictionary');
  if (text && binary) throw new UsageError(`Use either --text or --binary, not both.`, COMMAND);
  if (typeof dictionary === 'string' && binary) {
    throw new UsageError(
      `--dictionary only applies to text output, but --binary was given.`,
      COMMAND,
    );
  }
  if (typeof dictionary === 'string' && !Object.hasOwn(DICTIONARIES, dictionary)) {
    const names = Object.keys(DICTIONARIES).join(', ');
    throw new UsageError(`Unknown dictionary '${dictionary}'. Available: ${names}.`, COMMAND);
  }

  const levelText = args.flags.get('level');
  const level = typeof levelText === 'string' ? Number(levelText) : 6;
  if (!Number.isInteger(level) || level < 1 || level > 9) {
    throw new UsageError(
      `--level must be a whole number from 1 (fastest) to 9 (smallest), but got '${String(levelText)}'.`,
      COMMAND,
    );
  }

  const format: 'text' | 'binary' =
    text || typeof dictionary === 'string'
      ? 'text'
      : binary
        ? 'binary'
        : args.flags.has('value')
          ? 'text'
          : 'binary';
  return {
    level: level as CompressionLevel,
    checksum: !args.flags.has('no-checksum'),
    format,
    dictionary: typeof dictionary === 'string' ? (dictionary as DictionaryName) : undefined,
  };
}

export async function runCompress(args: ParsedArgs, io: Io): Promise<boolean> {
  const settings = compressSettings(args);
  const sources = resolveSources(
    args,
    io,
    COMMAND,
    `Nothing to compress. Pass a file, a value with --value "…", or pipe data in.`,
  );
  const plan = sources.map((source) => ({
    source,
    destination: resolveDestination(
      args,
      source,
      sources.length,
      (path) => path + EXTENSION,
      COMMAND,
    ),
  }));
  return runAll(plan, io, (source, destination) =>
    compressOne(args, io, source, destination, settings),
  );
}

/** Runs every item, reporting failures and carrying on; false when any failed. */
export async function runAll(
  plan: readonly { source: Source; destination: Destination }[],
  io: Io,
  run: (source: Source, destination: Destination) => Promise<void>,
): Promise<boolean> {
  let ok = true;
  for (const { source, destination } of plan) {
    try {
      await run(source, destination);
    } catch (error) {
      if (plan.length === 1 || error instanceof UsageError) throw error;
      ok = false;
      io.stderr.write(`compactor: ${sourceLabel(source)}: ${(error as Error).message}\n`);
    }
  }
  return ok;
}
