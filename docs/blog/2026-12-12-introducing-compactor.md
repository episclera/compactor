---
slug: introducing-compactor
title: Introducing Compactor
authors: [gheorghe]
tags: [announcement]
description: Compactor is a zero-dependency lossless compression library and CLI for JavaScript that makes text and files smaller to save space.
keywords: [compactor, compression, javascript, typescript, zero dependencies, cli, announcement]
---

**Compactor is a lossless compression library for JavaScript and TypeScript.** It makes text and files
smaller so they take less space, and it does it with zero dependencies, in Node.js and in the
browser. Today we're releasing `@compactor/core` and the
`compactor` command-line tool.

<!-- truncate -->

## Two functions

```ts
import { compress, decompress } from '@compactor/core';

const value = compress(JSON.stringify(report)); // a fraction of the original size
const report2 = JSON.parse(decompress(value));
```

That's it. You never pass `decompress` any options, because every value carries what it needs: the
format, the method, the dictionary, whether the original was text or bytes, and a checksum.

## Why another compressor?

JavaScript already has gzip, brotli and `CompressionStream`. They're great for HTTP and files. But
when you need to put compressed data **somewhere text goes** (a URL, a JSON field, a text column, a
QR code, a chat message), you end up stacking compression, Base64 and URL-escaping, plus a note
somewhere about which settings were used.

Compactor does it in one step:

- **Real compression.** An LZ engine with adaptive range coding. At the default level it beats
  `gzip -9` on typical text in our tests.
- **Self-describing values.** No side channel for "how was this compressed?".
- **Binary or text output.** Compact binary for files, or plain keyboard symbols when the value has
  to live in a text field or a URL.
- **Streams for big files.** Gigabytes with flat memory, using standard Web Streams.
- **Friendly errors.** Each error has a stable code and a message saying what to do.
- **Zero dependencies.** Written from scratch in TypeScript: no native modules, no WebAssembly.

## And a CLI

```bash
npm install -g @compactor/cli

compactor compress backup.sql          # → backup.sql.compactor, streamed, any size
compactor decompress backup.sql.compactor
compactor compress --value "some text" # → a short text value
```

It never overwrites a file without `--force` and never leaves half-written files behind.

## Honest expectations

No lossless compressor shrinks everything. Random data and already-compressed files (JPEG, MP4,
ZIP) stay the same size plus a few bytes, and very short strings grow a little because of the
header. Text, JSON, logs and code usually shrink 3–10×. Try your own data in the
[playground](pathname:///compactor/#playground).

## Get started

- [Getting started](/docs/getting-started)
- [CLI](/docs/cli)
- [GitHub](https://github.com/episclera/compactor)

Compactor is MIT-licensed and free for any use. Feedback and contributions are very welcome.
