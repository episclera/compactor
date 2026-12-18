---
slug: streaming-large-files
title: Streaming Large Files with Compactor
authors: [gheorghe]
tags: [guide]
description: Compress and decompress files of any size with flat memory using Compactor's Web Streams API in Node.js and the browser.
keywords: [compactor, streaming, large files, web streams, node.js, browser, compression]
---

`compress()` is perfect for values that fit comfortably in memory. But what about a 6 GB database
dump, or a log file that's still growing? That's what Compactor's streams are for. They compress data
as it flows, in 8 MB blocks, so memory stays flat no matter how big the input gets.

<!-- truncate -->

## The whole API

```ts
import { createCompressStream, createDecompressStream } from '@compactor/core';
```

Both return a standard `TransformStream`, the same building block the browser's
`CompressionStream` uses. So they plug into `fetch`, `File`, `Response` and Node.js files.

## Node.js

```ts
import { createReadStream, createWriteStream } from 'node:fs';
import { Readable, Writable } from 'node:stream';
import { createCompressStream } from '@compactor/core';

await Readable.toWeb(createReadStream('dump.sql'))
  .pipeThrough(createCompressStream({ level: 6 }))
  .pipeTo(Writable.toWeb(createWriteStream('dump.sql.compactor')));
```

Swap in `createDecompressStream()` to go back. `Readable.toWeb` and `Writable.toWeb` are built
into Node.js.

## The browser

```ts
const compressed = file.stream().pipeThrough(createCompressStream());
const blob = await new Response(compressed).blob(); // memory-friendly, works in every browser

await fetch('/upload', { method: 'POST', body: blob });
```

## How it stays fast and small

The stream collects input until it has a full block, compresses that block, and passes it on. Each
block is independent and carries its own checksum. Three things follow from that:

- **Memory is bounded** by the block size, not the file size.
- **Damage is caught early.** A corrupted block fails right where it is, and a truncated stream
  (a dropped connection, a partial download) fails at the end instead of silently giving you less data.
- **The output is a normal Compactor value.** `decompress()` reads it, `inspect()` describes it
  (`method: 'stream'`), and the decompress stream reads values made by `compress()` too.

Independent blocks cost a little compression compared to one giant block, because repeats can't
reach across a block boundary. With 8 MB blocks the difference is small.

## From the terminal

The CLI uses streams automatically for files and pipes:

```bash
pg_dump mydb | compactor compress > mydb.sql.compactor
compactor decompress mydb.sql.compactor -o - | psql mydb
```

Full details are in the [streams guide](/docs/guides/large-files-and-streams).
