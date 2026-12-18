import { createDecompressStream, decompress, DICTIONARIES } from '@compactor/core';
import type { FlagSpec, ParsedArgs } from '../args.ts';
import { UsageError } from '../errors.ts';
import { formatBytes, formatDuration, parseSize } from '../format.ts';
import {
  fileReadStream,
  fileSize,
  pipeCounting,
  readHead,
  readWhole,
  stdoutStream,
  writeAtomically,
  writeWholeAtomically,
  type Io,
} from '../io.ts';
import { runAll } from './compress.ts';
import {
  checkDestination,
  EXTENSION,
  peekStdin,
  resolveDestination,
  resolveSources,
  sourceLabel,
  type Destination,
  type Source,
} from './shared.ts';

const COMMAND = 'decompress';
const SNIFF_BYTES = 64;

export const decompressFlags: readonly FlagSpec[] = [
  { name: 'value', short: 'v', value: true },
  { name: 'output', short: 'o', value: true },
  { name: 'out-dir', value: true },
  { name: 'max-size', value: true },
  { name: 'force', short: 'f' },
  { name: 'quiet', short: 'q' },
];

const MARKERS = new Set(Object.values(DICTIONARIES).map((d) => d.marker.charCodeAt(0)));

/** A text value starts (after optional whitespace) with a dictionary marker; binary never does. */
export function looksLikeText(head: Uint8Array): boolean {
  for (const byte of head) {
    if (byte === 0x20 || byte === 0x0a || byte === 0x0d || byte === 0x09) continue;
    return MARKERS.has(byte);
  }
  return false;
}

export function outputNameFor(path: string): string {
  if (!path.endsWith(EXTENSION) || path.length === EXTENSION.length) {
    throw new UsageError(
      `Can't pick an output name for ${path} because it doesn't end in ${EXTENSION}. Choose one with -o <file>.`,
      COMMAND,
    );
  }
  return path.slice(0, -EXTENSION.length);
}

async function decompressOne(
  args: ParsedArgs,
  io: Io,
  source: Source,
  destination: Destination,
  maxOutputBytes: number | undefined,
): Promise<void> {
  const started = performance.now();
  await checkDestination(args, source, destination);
  const limit = maxOutputBytes === undefined ? {} : { maxOutputBytes };

  let restoredBytes: number;
  let stream: ReadableStream<Uint8Array> | undefined;
  let text: string | undefined;

  if (source.type === 'value') {
    text = source.value;
  } else if (source.type === 'file') {
    await fileSize(source.path);
    if (looksLikeText(await readHead(source.path, SNIFF_BYTES))) {
      text = new TextDecoder().decode(await readWhole(source.path));
    } else {
      stream = fileReadStream(source.path);
    }
  } else {
    const peeked = await peekStdin(io);
    if (looksLikeText(peeked.head)) {
      const chunks: Uint8Array[] = [];
      for await (const chunk of peeked.stream) chunks.push(chunk);
      text = new TextDecoder().decode(Buffer.concat(chunks));
    } else {
      stream = peeked.stream;
    }
  }

  if (text !== undefined) {
    const restored = decompress(text, limit);
    const bytes = typeof restored === 'string' ? Buffer.from(restored) : restored;
    restoredBytes = bytes.length;
    if (destination.type === 'stdout') {
      io.stdout.write(bytes);
      // Keep the shell prompt on its own line when printing text to a terminal.
      if (io.stdout.isTTY && typeof restored === 'string' && !restored.endsWith('\n'))
        io.stdout.write('\n');
    } else {
      await writeWholeAtomically(destination.path, bytes);
    }
  } else {
    const restored = stream!.pipeThrough(createDecompressStream(limit));
    if (destination.type === 'stdout') {
      restoredBytes = await pipeCounting(restored, stdoutStream(io));
    } else {
      let written = 0;
      await writeAtomically(destination.path, async (file) => {
        written = await pipeCounting(restored, file);
      });
      restoredBytes = written;
    }
  }

  if (!args.flags.has('quiet') && destination.type === 'file') {
    io.stderr.write(
      `${sourceLabel(source)} → ${destination.path}  ${formatBytes(restoredBytes)}  ` +
        `${formatDuration(performance.now() - started)}\n`,
    );
  }
}

export async function runDecompress(args: ParsedArgs, io: Io): Promise<boolean> {
  const maxSize = args.flags.get('max-size');
  const maxOutputBytes =
    typeof maxSize === 'string' ? parseSize(maxSize, 'max-size', COMMAND) : undefined;
  const sources = resolveSources(
    args,
    io,
    COMMAND,
    `Nothing to decompress. Pass a .compactor file, a value with --value "…", or pipe one in.`,
  );
  const plan = sources.map((source) => ({
    source,
    destination: resolveDestination(args, source, sources.length, outputNameFor, COMMAND),
  }));
  return runAll(plan, io, (source, destination) =>
    decompressOne(args, io, source, destination, maxOutputBytes),
  );
}
