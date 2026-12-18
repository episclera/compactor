---
slug: introducing-circuit
title: Introducing Circuit
authors: [gheorghe]
tags: [announcement]
description: Circuit is a zero-dependency lossless compression library and CLI for JavaScript that turns text and files into short, paste-safe, self-describing strings.
keywords: [circuit, compression, javascript, typescript, zero dependencies, cli, announcement]
---

**Circuit is a lossless compression library for JavaScript and TypeScript.** It turns text and files
into short strings made only of letters, digits and keyboard symbols, and it does it with zero
dependencies, in Node.js and in the browser. Today we're releasing `@circuit/core` and the
`circuit` command-line tool.

<!-- truncate -->

## Two functions

```ts
import { compress, decompress } from '@circuit/core';

const value = compress(JSON.stringify(report)); // plain text, safe to paste anywhere
const report2 = JSON.parse(decompress(value));
```

That's it. You never pass `decompress` any options, because every value carries what it needs: the
format, the method, the dictionary, whether the original was text or bytes, and a checksum.

## Why another compressor?

JavaScript already has gzip, brotli and `CompressionStream`. They're great for HTTP and files. But
when you need to put compressed data **somewhere text goes** (a URL, a JSON field, a text column, a
QR code, a chat message), you end up stacking compression, Base64 and URL-escaping, plus a note
somewhere about which settings were used.

Circuit does it in one step:

- **Paste-safe output.** The default dictionary has 94 keyboard symbols. The `url-safe` one needs no
  escaping in a URL.
- **Self-describing values.** No side channel for "how was this compressed?".
- **Real compression.** An LZ engine with adaptive range coding. At the default level it beats
  `gzip -9` on typical text in our tests.
- **Streams for big files.** Gigabytes with flat memory, using standard Web Streams.
- **Friendly errors.** Each error has a stable code and a message saying what to do.
- **Zero dependencies.** Written from scratch in TypeScript: no native modules, no WebAssembly.

## And a CLI

```bash
npm install -g @circuit/cli

circuit compress backup.sql          # → backup.sql.circuit, streamed, any size
circuit decompress backup.sql.circuit
circuit compress --value "some text" # → a value you can paste
```

It never overwrites a file without `--force` and never leaves half-written files behind.

## Honest expectations

No lossless compressor shrinks everything. Random data and already-compressed files (JPEG, MP4,
ZIP) stay the same size plus a few bytes, and very short strings grow a little because of the
header. Text, JSON, logs and code usually shrink 3–10×. Try your own data in the
[playground](pathname:///circuit/#playground).

## Get started

- [Getting started](/docs/getting-started)
- [CLI](/docs/cli)
- [GitHub](https://github.com/episclera/circuit)

Circuit is MIT-licensed and free for any use. Feedback and contributions are very welcome.
