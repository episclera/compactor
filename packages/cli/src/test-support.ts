import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Readable } from 'node:stream';
import type { Io } from './io.ts';
import { main } from './run.ts';

export interface RunResult {
  readonly code: number;
  readonly stdout: Buffer;
  readonly stderr: string;
}

/** Runs the CLI in-process with fake stdio. `stdin: undefined` behaves like a terminal. */
export async function run(
  argv: string[],
  stdin?: string | Uint8Array,
  stdoutIsTTY = false,
): Promise<RunResult> {
  const stdout = new PassThrough();
  const stderr = new PassThrough();
  const out: Buffer[] = [];
  const err: Buffer[] = [];
  stdout.on('data', (chunk: Buffer) => out.push(chunk));
  stderr.on('data', (chunk: Buffer) => err.push(chunk));
  const input = Object.assign(Readable.from(stdin === undefined ? [] : [Buffer.from(stdin)]), {
    isTTY: stdin === undefined,
  });
  const io: Io = { stdin: input, stdout: Object.assign(stdout, { isTTY: stdoutIsTTY }), stderr };
  const code = await main(argv, io);
  return { code, stdout: Buffer.concat(out), stderr: Buffer.concat(err).toString() };
}

export async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await mkdtemp(join(tmpdir(), 'compactor-cli-'));
  try {
    await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
