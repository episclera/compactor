import { basename, join, resolve } from 'node:path';
import type { ParsedArgs } from '../args.ts';
import { CliError, UsageError } from '../errors.ts';
import { exists, stdinStream, type Io } from '../io.ts';

export const EXTENSION = '.compactor';

/** Where a command reads from. */
export type Source =
  | { readonly type: 'file'; readonly path: string }
  | { readonly type: 'stdin' }
  | { readonly type: 'value'; readonly value: string };

/** Where a command writes to. */
export type Destination =
  { readonly type: 'file'; readonly path: string } | { readonly type: 'stdout' };

export function sourceLabel(source: Source): string {
  return source.type === 'file' ? source.path : source.type === 'stdin' ? 'stdin' : '--value';
}

/** Files, `-` for stdin, `--value`, or piped stdin when nothing else was given. */
export function resolveSources(
  args: ParsedArgs,
  io: Io,
  command: string,
  nothingMessage: string,
): Source[] {
  const value = args.flags.get('value');
  if (typeof value === 'string') {
    if (args.positionals.length > 0) {
      throw new UsageError(`Pass either files or --value, not both.`, command);
    }
    return [{ type: 'value', value }];
  }
  if (args.positionals.length > 0) {
    const stdinCount = args.positionals.filter((p) => p === '-').length;
    if (stdinCount > 1) throw new UsageError(`'-' (stdin) can only be given once.`, command);
    return args.positionals.map((p) => (p === '-' ? { type: 'stdin' } : { type: 'file', path: p }));
  }
  if (io.stdin.isTTY) throw new UsageError(nothingMessage, command);
  return [{ type: 'stdin' }];
}

/**
 * `-o` (one input only), `--out-dir`, or a name derived from the input file. Inputs without a file
 * (stdin, --value) go to stdout unless told otherwise.
 */
export function resolveDestination(
  args: ParsedArgs,
  source: Source,
  sourceCount: number,
  derive: (path: string) => string,
  command: string,
): Destination {
  const output = args.flags.get('output');
  const outDir = args.flags.get('out-dir');
  if (typeof output === 'string' && typeof outDir === 'string') {
    throw new UsageError(`Use either --output or --out-dir, not both.`, command);
  }
  if (typeof output === 'string') {
    if (sourceCount > 1) {
      throw new UsageError(
        `--output takes one input, but ${sourceCount} were given. Use --out-dir for several files.`,
        command,
      );
    }
    return output === '-' ? { type: 'stdout' } : { type: 'file', path: output };
  }
  if (source.type !== 'file') {
    if (typeof outDir === 'string') {
      throw new UsageError(
        `--out-dir needs input files to name the outputs after. Use --output for ${sourceLabel(source)}.`,
        command,
      );
    }
    return { type: 'stdout' };
  }
  const name = derive(source.path);
  return { type: 'file', path: typeof outDir === 'string' ? join(outDir, basename(name)) : name };
}

/** Refuses to overwrite without --force, or to write over the input. */
export async function checkDestination(
  args: ParsedArgs,
  source: Source,
  destination: Destination,
): Promise<void> {
  if (destination.type !== 'file') return;
  if (source.type === 'file' && resolve(source.path) === resolve(destination.path)) {
    throw new CliError(
      `The output would overwrite the input (${source.path}). Choose another --output.`,
    );
  }
  if (!args.flags.has('force') && (await exists(destination.path))) {
    throw new CliError(`${destination.path} already exists. Use --force to overwrite it.`);
  }
}

/** Stdin as a stream, with its first chunk available up front for format sniffing. */
export async function peekStdin(
  io: Io,
): Promise<{ head: Uint8Array; stream: ReadableStream<Uint8Array> }> {
  const reader = stdinStream(io).getReader();
  const first = await reader.read();
  const head = first.done ? new Uint8Array() : first.value;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      if (head.length > 0) controller.enqueue(head);
    },
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel: (reason) => reader.cancel(reason),
  });
  return { head, stream };
}

export function write(io: Io, text: string): void {
  io.stderr.write(text);
}
