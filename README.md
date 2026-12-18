<p align="center">
  <img src="docs/static/img/logo.svg" width="96" alt="Compactor logo" />
</p>

<h1 align="center">Compactor</h1>

<p align="center">
  <b>Compress your data and save space.</b><br/>
  Zero dependencies · Node, browsers, Deno, Bun · Library and CLI
</p>

<p align="center">
  <a href="https://episclera.github.io/compactor">Docs</a> ·
  <a href="https://episclera.github.io/compactor/docs/getting-started">Getting started</a> ·
  <a href="https://episclera.github.io/compactor/docs/cli">CLI</a> ·
  <a href="https://episclera.github.io/compactor/blog">Blog</a>
</p>

---

```ts
import { compress, decompress } from '@compactor/core';

const packed = compress(JSON.stringify(settings)); // 'C9I6`aGo+']vk=j/(6#D…' — 983 → 281 characters
decompress(packed);                                  // the exact original string
```

- **Save space.** Text, JSON, logs and source code typically get 3–10× smaller.
- **Fast.** Small values compress in microseconds; files at megabytes per second.
- **Lossless and reliable.** You get back exactly what you put in, and a built-in checksum catches
  damage.
- **Binary or text.** A compact binary value for files, or plain text for text columns, JSON and (with
  the `url-safe` dictionary) URLs.
- **Self-describing.** Each value records how it was made, so `decompress` needs no options and gives
  back the original type: strings as strings, bytes as bytes.
- **Any size.** Streams compress huge files with flat memory use.
- **Friendly errors.** Every failure has a stable code and a message that tells you what to do.

## Install

```sh
npm install @compactor/core          # the library
npm install --global @compactor/cli  # the `compactor` command
```

```sh
compactor compress report.json               # → report.json.compactor
compactor decompress report.json.compactor     # → report.json
compactor compress --value "tick tock tick tock tick tock tick tock tick tock tick tock"
```

## The Compactor algorithm

Compactor has two parts: a **dictionary** and a **math formula**. A compression stage in front of them
does the actual shrinking.

### 1. Compression: making the data smaller

Before anything is written out, the data goes through two classic lossless steps:

- **Matching repeats.** Compactor replaces text it has already seen with a short "copy N bytes from
  D bytes back" note. Logs, JSON keys and repeated words collapse into these notes.
- **Adaptive coding.** Compactor learns which choices are common as it goes and spends a fraction of a
  bit on likely ones and more bits on rare ones.

This is where the size reduction comes from. If compressing wouldn't help, for example with random or
already-compressed data, Compactor stores the bytes unchanged instead.

### 2. The dictionary: which symbols the output uses

The dictionary is a fixed, ordered list of symbols where each symbol stands for a number:

```
0 → 0   1 → 1   …   9 → 9   A → 10   B → 11   …   a → 36   …   ~ → 93
```

`default` holds the English alphabet, the digits and the 32 ASCII punctuation symbols (94 symbols).
`url-safe` keeps only characters that never need escaping in a URL (66 symbols). The order is part of
the format and never changes.

### 3. The math formula: dividing by the dictionary size

The compressed bytes are a big number. Compactor writes that number in the dictionary's symbols by
**dividing it by the dictionary size again and again**. Each remainder becomes one symbol and the
quotient carries on. Decompressing multiplies back.

The remainders matter. In the original whitepaper's example, `1234 / 13 = 95` throws the remainder
away, and `95 × 13 = 1235` doesn't give `1234` back. Keeping every remainder is what makes the step
lossless. It also means this step only re-spells the data in different symbols and can't shrink it.
That's why the compression stage above does the shrinking.

In practice Compactor works in fixed chunks (9 bytes → 11 symbols for the default dictionary, 99.9%
efficient), so it stays fast on large inputs.

### What it can and can't do

No lossless method can make *every* input smaller. There are far more possible large files than short
strings, so some inputs must stay large. Compactor is honest about this. Random or already-compressed
data (JPEG, ZIP, video) comes out the same size plus a few bytes of header, and very short strings can
grow a little. On ordinary data it does well:

| File | Original | gzip -9 | brotli | Compactor (level 6) |
|---|---:|---:|---:|---:|
| English word list | 2.49 MB | 759 KB | 650 KB | **753 KB** |
| `typescript.js` | 9.11 MB | 1.64 MB | 1.15 MB | **1.40 MB** (1.30 MB at level 9) |
| `lib.dom.d.ts` | 1.87 MB | 264 KB | 193 KB | **224 KB** |
| PNG image | 94 KB | 94 KB | 93 KB | 94 KB (already compressed) |

Sizes are for binary output. Text output is about 22% larger, which is the price of using only
keyboard symbols.

Read more in [How it works](https://episclera.github.io/compactor/docs/how-it-works) and the
[format specification](https://episclera.github.io/compactor/docs/format).

## Packages

| Package | What it is |
|---|---|
| [`@compactor/core`](packages/core) | The library: `compress`, `decompress`, `inspect`, streams |
| [`@compactor/cli`](packages/cli) | The `compactor` command for files, pipes and values |

## Development

```sh
npm run setup                       # pick the Node version from .nvmrc and install
npm run build && npm run lint && npm test
npm run cli -- compress notes.txt   # run the CLI from your working tree
npm run roundtrip -- some/file      # size and speed report for a file, all levels
npm run example:basic               # also: bytes, url-safe, streams, errors
npm run dev:docs                    # docs site at http://localhost:3000/compactor/
```

Commits follow Conventional Commits; every push to `main` releases from CI. See
[Contributing](https://episclera.github.io/compactor/docs/contributing).

## License

MIT, free for personal and commercial use. Created by Gheorghe Gherciu.
