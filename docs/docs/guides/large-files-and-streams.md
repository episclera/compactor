---
id: large-files-and-streams
title: Large Files and Streams
sidebar_label: Large Files & Streams
description: Compress and decompress files of any size with flat memory using Compactor's Web Streams API, in Node.js and the browser.
keywords: [compactor, streaming compression, large files, web streams, transformstream, node.js, browser]
---

# Large Files and Streams

`compress()` and `decompress()` work on values held in memory. That's perfect up to tens of
megabytes. For anything bigger (logs, backups, uploads, gigabyte exports) use the streams: they
compress the data **in 8 MB blocks** as it flows, so memory stays flat however large the input is.

```ts
import { createCompressStream, createDecompressStream } from '@compactor/core';
```

Both are standard [Web Streams](https://developer.mozilla.org/docs/Web/API/Streams_API)
`TransformStream`s. They plug into anything that speaks streams: `fetch`, `File`, Node.js files,
`Response`, `CompressionStream`-style pipelines.

## Node.js: compress a file

```ts
import { createReadStream, createWriteStream } from 'node:fs';
import { Readable, Writable } from 'node:stream';
import { createCompressStream } from '@compactor/core';

await Readable.toWeb(createReadStream('server.log'))
  .pipeThrough(createCompressStream())
  .pipeTo(Writable.toWeb(createWriteStream('server.log.compactor')));
```

## Node.js: decompress a file

```ts
import { createDecompressStream } from '@compactor/core';

await Readable.toWeb(createReadStream('server.log.compactor'))
  .pipeThrough(createDecompressStream())
  .pipeTo(Writable.toWeb(createWriteStream('server.log')));
```

`Readable.toWeb` and `Writable.toWeb` turn Node streams into Web Streams. They're built into
Node.js, so no extra package is needed.

## Browser: compress a file the user picked

```ts
const file = input.files[0];
const compressed = file.stream().pipeThrough(createCompressStream());

// Save it, upload it, or keep it as a Blob:
const blob = await new Response(compressed).blob();
```

And back:

```ts
const restored = blob.stream().pipeThrough(createDecompressStream());
const text = await new Response(restored).text();
```

## Options

```ts
createCompressStream({ level: 9, checksum: true });
createDecompressStream({ maxOutputBytes: 500 * 1024 * 1024 });
```

- `level`: 1 (fastest) to 9 (smallest), default 6. See [Compression levels](./compression-levels.md).
- `checksum`: on by default. Every block carries its own checksum, so damage is caught in the block
  where it happens.
- `maxOutputBytes`: refuse streams that would restore to more than this. See
  [Untrusted input](./untrusted-input.md).

Streams always write **binary** output; a dictionary doesn't apply.

## Good to know

- **Streamed values are normal Compactor values.** `decompress()` reads them too, and `inspect()`
  reports `method: 'stream'`. Use whichever fits the size.
- **The decompress stream also reads non-streamed binary values** (`compress(…, { output: 'bytes' })`).
  It collects those and restores them at the end, since they weren't written in blocks. Text values
  are read with `decompress()`.
- **Write strings or bytes, not both.** A compress stream fed strings remembers that, so
  `decompress()` gives you a string back. The decompress stream always emits bytes; for text, pipe
  through `new TextDecoderStream()`.
- **Truncation is detected.** A stream that ends early (a dropped connection, a partial download)
  fails with `CORRUPT_DATA` instead of finishing quietly with missing data. So does a value with
  something appended after it.
- **Errors arrive through the stream.** A bad chunk or a damaged block makes the pipe reject, so
  `await …pipeTo(…)` throws a [`CompactorError`](./errors.md).

## Text pipeline example

```ts
const lines = ['first line\n', 'second line\n'];

const compressed = ReadableStream.from(lines).pipeThrough(createCompressStream());
const text = await new Response(
  compressed.pipeThrough(createDecompressStream()).pipeThrough(new TextDecoderStream()),
).text();
```

(`ReadableStream.from` is available in Node.js 20+ and recent browsers.)

## Prefer the terminal?

The [CLI](../cli.md) streams automatically: `compactor compress huge.sql` handles files of any size.
