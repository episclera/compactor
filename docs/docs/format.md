---
id: format
title: Format
sidebar_label: Format
description: The byte layout of Compactor values, for writing a decoder in another language or debugging stored values.
keywords: [compactor format, specification, byte layout, container, base94]
---

# Format

This page describes how a Compactor value is laid out, byte by byte. You only need it to write a
decoder in another language or to debug a stored value. Day to day, [`inspect()`](./api-reference.md#inspect)
tells you the same things.

The format is **versioned and stable**: every value made by format 1 will always decompress with
later versions of Compactor.

## Text values

```text
<marker><symbols…>
```

- **marker**: one character naming the dictionary. `C` = `default`, `U` = `url-safe`.
- **symbols**: the [binary value](#binary-values) written in that dictionary's symbols.

Writing bytes as symbols:

1. The dictionary's symbols are numbered from 0 in order. `default` is
   `0-9`, `A-Z`, `a-z`, then `` !"#$%&'()*+,-./:;<=>?@[\]^_`{|}~ `` (94 symbols). `url-safe` is
   `0-9`, `A-Z`, `a-z`, `-._~` (66 symbols).
2. The bytes are cut into chunks of *k* bytes (*k* = 9 for `default`, 3 for `url-safe`). Each chunk is
   a big-endian unsigned number.
3. Each chunk is written as a fixed number of symbols, most significant first: 11 for `default`,
   4 for `url-safe`. This is base-*N* notation, where *N* is the dictionary size.
4. A shorter final chunk of *j* bytes uses the fewest symbols that can hold any *j*-byte number.
   That count grows with *j*, so the decoder recovers *j* from the length that's left:

| Bytes in final chunk | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8  |
| -------------------- | - | - | - | - | - | - | - | -- |
| `default` symbols    | 2 | 3 | 4 | 5 | 7 | 8 | 9 | 10 |
| `url-safe` symbols   | 2 | 3 | – | – | – | – | – | –  |

A decoder must reject a symbol outside the dictionary, a length that matches no chunk size, and a
chunk whose value doesn't fit in its byte count. Whitespace around a value is ignored.

## Binary values

Single-shot values (`compress()`):

| Size        | Field                                                                    |
| ----------- | ------------------------------------------------------------------------ |
| 1 byte      | header (below)                                                           |
| 1–8 bytes   | original length in bytes, unsigned LEB128 varint                         |
| 4 bytes     | CRC-32 (IEEE, as in zlib/PNG) of the original, big-endian. Only if the checksum bit is set. |
| rest        | payload: the original bytes (method 0) or the LZ stream (method 1)       |

### Header byte

| Bits | Meaning                                                                   |
| ---- | ------------------------------------------------------------------------- |
| 7–4  | format version, currently `1`                                             |
| 3    | `1` when checksums are present                                            |
| 2–1  | method: `0` stored, `1` LZ, `2` streamed blocks (`3` reserved)            |
| 0    | original kind: `0` text (UTF-8), `1` bytes                                |

So a binary value always starts with a byte from `0x10` to `0x1F` (format 1). A text value always
starts with `C` or `U`. The two never collide, which is how the CLI tells them apart.

### Streamed values

Values written by `createCompressStream()` have method `2`. After the header byte comes a sequence
of blocks, each covering at most 8 MiB of the original, ended by a single `0x00`:

| Size      | Field                                                                       |
| --------- | --------------------------------------------------------------------------- |
| varint    | block original length (`0` = end of value)                                  |
| 1 byte    | block method: `0` stored, `1` LZ                                            |
| varint    | block payload length (LZ blocks only; a stored block's payload is its original) |
| 4 bytes   | CRC-32 of the block's original, big-endian. Only if the checksum bit is set. |
| …         | block payload                                                               |

Each block is compressed independently. Nothing may follow the end marker.

## The LZ stream

The payload of method 1 is an LZ77 token stream coded with an adaptive binary range coder (the
LZMA family of coders: 11-bit probabilities, adaptation shift 5, 32-bit range). It encodes exactly
*original length* bytes, so it has no end marker. Its model:

- **Token kind**: one bit per token "literal or match", in the context of the previous token's kind
  (literal / match / repeated match). A match then has one bit for "new distance or repeat the last
  one".
- **Literals**: an 8-bit binary tree in the context of the top 3 bits of the previous byte. Right
  after a match, the byte at the last match distance is used as a hint ("matched literal").
- **Lengths**: 3 to 274, coded as 0–7 / 8–15 / 16–271 with choice bits and 3-, 3- and 8-bit trees.
  Separate models for new and repeated matches.
- **Distances**: a 6-bit slot (per length bucket 3, 4, 5, 6+), then extra bits: a reverse bit tree
  for slots 4–13, and direct bits plus a 4-bit reverse "align" tree for slots 14 and up.

The reference decoder is about 150 lines:
[`packages/core/src/engine/lz-decoder.ts`](https://github.com/episclera/compactor/blob/main/packages/core/src/engine/lz-decoder.ts)
and
[`range-coder.ts`](https://github.com/episclera/compactor/blob/main/packages/core/src/engine/range-coder.ts).
It's the authoritative description of the bit stream.
