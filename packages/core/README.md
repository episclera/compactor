# @compactor/core

**Compress your data and save space.**

Lossless compression whose output is a short, self-describing string of plain keyboard symbols — safe
to store in a text column, put in JSON or a URL. Zero dependencies; runs in Node, browsers, Deno, Bun
and workers.

```sh
npm install @compactor/core
```

```ts
import { compress, decompress } from '@compactor/core';

const packed = compress(JSON.stringify(bigObject)); // 'C9I6`aGo+…' — a plain string
const json = decompress(packed);                      // exactly the original string
```

The value carries everything needed to restore it (format, method, dictionary, original type and a
checksum), so `decompress` never needs options. Strings come back as strings, bytes as bytes.

## What you get

- **Real compression** — text, JSON, logs and source code typically shrink 3–10×. At the default
  level it beats `gzip -9` on text in our tests.
- **Text or binary output** — text by default; `{ output: 'bytes' }` for files and binary columns
  (about 18% smaller).
- **Two dictionaries** — `'default'` (letters, digits and ASCII punctuation, 94 symbols) and
  `'url-safe'` (66 symbols, nothing to escape in a URL).
- **Streams for large data** — `createCompressStream()` / `createDecompressStream()` keep memory flat
  however large the input is.
- **Friendly errors** — every failure is a `CompactorError` with a stable `code` and a message that says
  what went wrong and what to do.
- **Safe with untrusted input** — `decompress(value, { maxOutputBytes })` refuses decompression bombs
  before doing any work.

Honest note: no lossless method can shrink *every* input. Random or already-compressed data (JPEG,
ZIP, video) stays the same size plus a few bytes of header, and very short strings can come out
slightly longer.

## API at a glance

```ts
compress(input: string | Uint8Array, options?): string            // text value (default)
compress(input, { output: 'bytes' }): Uint8Array                  // binary value
  // options: level 1–9 (default 6), dictionary 'default' | 'url-safe', checksum (default true)

decompress(value: string | Uint8Array, { maxOutputBytes? }): string | Uint8Array  // original type
inspect(value): CompressedInfo        // sizes, method, dictionary… without decompressing

createCompressStream({ level?, checksum? }): TransformStream<string | Uint8Array, Uint8Array>
createDecompressStream({ maxOutputBytes? }): TransformStream<Uint8Array, Uint8Array>

CompactorError, isCompactorError(error, code?), DICTIONARIES, MIN_LEVEL, MAX_LEVEL, DEFAULT_LEVEL
```

### Large files (Node)

```ts
import { createReadStream, createWriteStream } from 'node:fs';
import { Readable, Writable } from 'node:stream';
import { createCompressStream } from '@compactor/core';

await Readable.toWeb(createReadStream('app.log'))
  .pipeThrough(createCompressStream())
  .pipeTo(Writable.toWeb(createWriteStream('app.log.compactor')));
```

### Handling errors

```ts
import { decompress, isCompactorError } from '@compactor/core';

try {
  decompress(valueFromUser, { maxOutputBytes: 10 * 1024 * 1024 });
} catch (error) {
  if (isCompactorError(error, 'CORRUPT_DATA')) showMessage('That link looks damaged.');
  else throw error;
}
```

## Docs

Guides, the full API reference, the CLI and how it works:
**https://episclera.github.io/compactor**

Prefer the terminal? See [`@compactor/cli`](https://www.npmjs.com/package/@compactor/cli).

## License

MIT
