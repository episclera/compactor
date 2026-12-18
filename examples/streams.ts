// npm run example:streams
// Compress and restore a large file with flat memory use, however big the file is.
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable, Writable } from 'node:stream';
import { createCompressStream, createDecompressStream } from '@compactor/core';

const dir = await mkdtemp(join(tmpdir(), 'compactor-example-'));
const original = join(dir, 'app.log');
const compressed = `${original}.compactor`;
const restored = join(dir, 'app.restored.log');

// A ~10 MB log file to play with.
const lines = Array.from(
  { length: 200_000 },
  (_, i) =>
    `2026-12-18T10:00:${String(i % 60).padStart(2, '0')}Z INFO request ${i} served in ${i % 97} ms\n`,
);
await writeFile(original, lines.join(''));

const read = (path: string) => Readable.toWeb(createReadStream(path)) as ReadableStream<Uint8Array>;
const write = (path: string) => Writable.toWeb(createWriteStream(path));

await read(original).pipeThrough(createCompressStream()).pipeTo(write(compressed));
await read(compressed).pipeThrough(createDecompressStream()).pipeTo(write(restored));

const [a, b, c] = await Promise.all([original, compressed, restored].map((path) => stat(path)));
console.log(`original:   ${(a!.size / 1024 / 1024).toFixed(1)} MB`);
console.log(`compressed: ${(b!.size / 1024 / 1024).toFixed(2)} MB`);
console.log(
  `restored:   ${(c!.size / 1024 / 1024).toFixed(1)} MB (same size: ${a!.size === c!.size})`,
);
await rm(dir, { recursive: true });
