import { randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { CliError, describeFsError } from './errors.ts';

/** Everything the CLI touches outside itself — swapped for fakes in tests. */
export interface Io {
  readonly stdin: NodeJS.ReadableStream & { isTTY?: boolean };
  readonly stdout: NodeJS.WritableStream & { isTTY?: boolean };
  readonly stderr: NodeJS.WritableStream;
}

export function processIo(): Io {
  return { stdin: process.stdin, stdout: process.stdout, stderr: process.stderr };
}

export async function readWhole(path: string): Promise<Uint8Array> {
  try {
    return new Uint8Array(await readFile(path));
  } catch (error) {
    throw describeFsError(error, path);
  }
}

export async function readStdin(io: Io): Promise<Uint8Array> {
  const chunks: Buffer[] = [];
  for await (const chunk of io.stdin)
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  return new Uint8Array(Buffer.concat(chunks));
}

/** First `count` bytes of a file (or fewer), to sniff its format without reading it all. */
export async function readHead(path: string, count: number): Promise<Uint8Array> {
  let handle;
  try {
    handle = await open(path, 'r');
    const buffer = new Uint8Array(count);
    const { bytesRead } = await handle.read(buffer, 0, count, 0);
    return buffer.subarray(0, bytesRead);
  } catch (error) {
    throw describeFsError(error, path);
  } finally {
    await handle?.close();
  }
}

export async function fileSize(path: string): Promise<number> {
  try {
    const info = await stat(path);
    if (info.isDirectory()) throw Object.assign(new Error('directory'), { code: 'EISDIR' });
    return info.size;
  } catch (error) {
    throw describeFsError(error, path);
  }
}

export async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

export function fileReadStream(path: string): ReadableStream<Uint8Array> {
  return Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>;
}

export function stdinStream(io: Io): ReadableStream<Uint8Array> {
  return Readable.toWeb(Readable.from(io.stdin)) as ReadableStream<Uint8Array>;
}

/** Writes to stdout without closing it. */
export function stdoutStream(io: Io): WritableStream<Uint8Array> {
  return new WritableStream<Uint8Array>({
    write: (chunk) =>
      new Promise<void>((resolve, reject) =>
        io.stdout.write(chunk, (error) => (error ? reject(error) : resolve())),
      ),
  });
}

/**
 * Writes a file atomically: into a temporary file next to it, renamed into place only once
 * everything was written. A failure (bad data, Ctrl-C, full disk) never leaves a half-written file
 * or clobbers an existing one.
 */
export async function writeAtomically(
  path: string,
  write: (destination: WritableStream<Uint8Array>) => Promise<void>,
): Promise<void> {
  const temporary = join(dirname(path), `.${basename(path)}.${randomBytes(4).toString('hex')}.tmp`);
  try {
    const stream = createWriteStream(temporary, { flags: 'wx' });
    await write(Writable.toWeb(stream) as WritableStream<Uint8Array>);
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    if (
      error instanceof Error &&
      'code' in error &&
      typeof error.code === 'string' &&
      !(error instanceof CliError)
    ) {
      if (error.code.startsWith('E')) throw describeFsError(error, path);
    }
    throw error;
  }
}

export async function writeWholeAtomically(path: string, data: Uint8Array | string): Promise<void> {
  const temporary = join(dirname(path), `.${basename(path)}.${randomBytes(4).toString('hex')}.tmp`);
  try {
    await writeFile(temporary, data, { flag: 'wx' });
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw describeFsError(error, path);
  }
}

/** Sends a stream into a WritableStream, counting the bytes that went through. */
export async function pipeCounting(
  source: ReadableStream<Uint8Array>,
  destination: WritableStream<Uint8Array>,
): Promise<number> {
  let count = 0;
  await source
    .pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          count += chunk.length;
          controller.enqueue(chunk);
        },
      }),
    )
    .pipeTo(destination);
  return count;
}
