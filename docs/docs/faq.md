---
id: faq
title: FAQ
sidebar_label: FAQ
description: Answers to common questions about Circuit — what it can and can't compress, browser support, Node versions and how it compares to gzip and brotli.
keywords: [circuit faq, compression faq, gzip vs, brotli vs, browser compression]
---

# FAQ

## Can Circuit compress anything down to a few symbols? {#few-symbols}

No, and no lossless compressor can. There are vastly more possible 1 MB files than there are short
strings, so if every file had a short code, many files would have to share one and couldn't be told
apart when you decompress. (This is the *pigeonhole principle*.)

What Circuit does is find and squeeze out the repetition in real data. Text, JSON, logs and code
usually have a lot, so they shrink several times over. Data with no patterns left (random bytes,
encrypted data, or files that are already compressed like JPEG, MP4 or ZIP) stays the same size plus
a few bytes. See [What compresses well](./how-it-works.md#what-compresses-well).

## Why did my short string get longer?

Every value carries a small header and a 4-byte checksum, so a 4-character input becomes about
14 characters. Compression pays off from roughly a hundred bytes of repetitive data upwards. If you
compress many tiny strings, consider compressing them together (for example as one JSON array), or
drop the checksum with `checksum: false`.

## Is it really lossless?

Yes. `decompress(compress(x))` returns exactly `x`: every byte, every character, the same type.
The test suite checks this across text, Unicode, random data, every level and every chunk size, and
the checksum guards against stored values being damaged afterwards.

## How does it compare to gzip and brotli?

On text at the default level, Circuit's binary output is smaller than `gzip -9` in our tests (for
example 1.40 MB vs 1.64 MB for `typescript.js`), and brotli is smaller than both. Brotli ships a big
built-in dictionary of common web text, which helps it a lot on web content. See the
[numbers](./how-it-works.md#real-numbers).

Pick Circuit when you want text output that's safe to paste anywhere, values that describe
themselves, zero dependencies, or the same behaviour in every runtime. Pick gzip/brotli when you
need an HTTP `Content-Encoding` or interoperability with other tools.

## Which runtimes are supported?

- **Node.js 20.19 or later** (the CLI too)
- **Deno** and **Bun**
- **Browsers**: every current Chrome, Edge, Firefox and Safari. Streams need Web Streams support,
  which all of them have.

The package is pure TypeScript compiled to modern JavaScript (ES2022), published as ES modules with
types included. No native code, no WebAssembly, no dependencies.

## Can I use it with CommonJS (`require`)?

Yes on Node.js 20.19+ and 22.12+, where `require()` can load ES modules. On older setups, use a
dynamic `import('@circuit/core')`.

## How big can a value be?

`compress()`/`decompress()` hold the whole value in memory, so they're comfortable up to tens or
hundreds of megabytes depending on your machine. For anything larger use
[streams](./guides/large-files-and-streams.md): they use flat memory (8 MB blocks) for inputs of any
size. The [CLI](./cli.md) streams automatically.

## Is the output safe in URLs, JSON and databases?

- **JSON**: yes. Values contain no control characters, and the default dictionary's `"` and `\`
  are escaped by `JSON.stringify` as usual.
- **URLs**: use `dictionary: 'url-safe'`. Its values need no escaping at all.
- **Databases**: store text values in a text column, binary ones (`output: 'bytes'`) in a
  `BYTEA`/`BLOB` column. Make sure the column is long enough: a cut-off value fails with
  `CORRUPT_DATA`.
- **HTML**: escape it like any other text (the default dictionary contains `<`, `>` and `&`), or use
  url-safe.

## Is it encryption?

No. Anyone with Circuit can decompress a value. If the content is secret, encrypt it (compress
first, then encrypt — compressed data doesn't compress further).

## Will values I store today still work in future versions?

Yes. The format is versioned: each value records its format version, and new versions of Circuit
keep reading older formats. A value from a *newer* version fails with a clear
`UNSUPPORTED_FORMAT` error asking you to upgrade.

## Does it work offline / in a worker / at the edge?

Yes. It's plain JavaScript with no I/O, so it runs anywhere: Web Workers, Service Workers,
Cloudflare Workers, Vercel/Netlify edge functions, React Native.
