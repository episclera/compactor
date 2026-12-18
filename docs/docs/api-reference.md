---
id: api-reference
title: API Reference
sidebar_label: API Reference
description: Every function, option, type and constant exported by @compactor/core.
keywords: [compactor api, compress, decompress, inspect, createCompressStream, createDecompressStream, CompactorError]
---

# API Reference

Everything `@compactor/core` exports. All of it works the same in Node.js and in the browser.

```ts
import {
  compress,
  decompress,
  inspect,
  createCompressStream,
  createDecompressStream,
  DICTIONARIES,
  MIN_LEVEL,
  DEFAULT_LEVEL,
  MAX_LEVEL,
  CompactorError,
  isCompactorError,
} from '@compactor/core';

import compactor from '@compactor/core'; // { compress, decompress, inspect }
```

## compress(input, options?) {#compress}

Compresses a string or bytes into a self-describing value.

```ts
compress(input: string | Uint8Array, options?: CompressOptions): Compressed | CompressedBytes
```

| Option       | Type                          | Default     | What it does                                                                                     |
| ------------ | ----------------------------- | ----------- | ------------------------------------------------------------------------------------------------ |
| `level`      | `1`–`9`                       | `6`         | 1 is fastest, 9 is smallest. [Guide](./guides/compression-levels.md)                             |
| `output`     | `'text'` \| `'bytes'`         | `'text'`    | A string of dictionary symbols, or a `Uint8Array` (~18% smaller). [Guide](./guides/output-and-dictionaries.md) |
| `dictionary` | `'default'` \| `'url-safe'`   | `'default'` | Symbols used for text output. Not allowed with `output: 'bytes'`.                                |
| `checksum`   | `boolean`                     | `true`      | Store a CRC-32 so damage is detected. `false` saves 4 bytes.                                     |

Returns:

| Input        | `output: 'text'` (default) | `output: 'bytes'`             |
| ------------ | -------------------------- | ----------------------------- |
| `string`     | `Compressed<string>`       | `CompressedBytes<string>`     |
| `Uint8Array` | `Compressed<Uint8Array>`   | `CompressedBytes<Uint8Array>` |

If compressing wouldn't make the data smaller, it's stored as-is. So binary output is never bigger
than the input plus a small header (at most 13 bytes); text output adds the ~22% it costs to write
bytes as keyboard symbols.

Throws `INVALID_INPUT` for anything but a string or `Uint8Array` (or a string with a broken
character), and `INVALID_OPTION` for a bad or unknown option.

## decompress(compressed, options?) {#decompress}

Restores the original from anything `compress` (or a compress stream) produced.

```ts
decompress<T>(compressed: Compressed<T> | CompressedBytes<T>, options?: DecompressOptions): T
```

- Returns a `string` if a string was compressed, a `Uint8Array` if bytes were.
- Accepts text values (strings) and binary values (`Uint8Array`), detected by type.
- Ignores whitespace around a text value.

| Option           | Type     | Default  | What it does                                                                                           |
| ---------------- | -------- | -------- | ------------------------------------------------------------------------------------------------------ |
| `maxOutputBytes` | `number` | no limit | Refuse values that would restore to more than this many bytes. [Guide](./guides/untrusted-input.md)    |

Throws a [`CompactorError`](#compactorerror) when the value isn't a Compactor value, is damaged, is too
large, or was made by a newer version.

## inspect(compressed) {#inspect}

Describes a value without restoring it. Cheap: it reads only the header (and block headers of a
streamed value).

```ts
inspect(compressed: Compressed | CompressedBytes): CompressedInfo
```

```ts
inspect(compress('Hello, Compactor! Hello, Compactor! Hello, Compactor!'));
// {
//   format: 1,
//   method: 'lz',
//   original: 'text',
//   originalBytes: 47,
//   output: 'text',
//   dictionary: 'default',
//   compressedLength: 38,
//   ratio: 0.8085106382978723,
//   checksum: true
// }
```

### CompressedInfo {#compressedinfo}

| Field              | Type                               | Meaning                                                                                       |
| ------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------- |
| `format`           | `number`                           | Format version of the value                                                                   |
| `method`           | `'lz'` \| `'stored'` \| `'stream'` | Compressed; stored as-is (compressing wouldn't have helped); or written by a compress stream  |
| `original`         | `'text'` \| `'bytes'`              | What `decompress` will return                                                                 |
| `originalBytes`    | `number`                           | Size of the original in bytes (UTF-8 for text)                                                |
| `output`           | `'text'` \| `'bytes'`              | How the inspected value is written                                                            |
| `dictionary`       | `'default'` \| `'url-safe'` \| `null` | Dictionary of a text value; `null` for bytes                                               |
| `compressedLength` | `number`                           | Characters (text) or bytes (binary)                                                           |
| `ratio`            | `number`                           | `compressedLength / originalBytes`; below 1 means smaller. `Infinity` for an empty original. |
| `checksum`         | `boolean`                          | Whether a CRC-32 is stored                                                                    |

## createCompressStream(options?) {#createcompressstream}

```ts
createCompressStream(options?: StreamCompressOptions): TransformStream<string | Uint8Array, Uint8Array>
```

A `TransformStream` that compresses everything written to it in 8 MB blocks, with flat memory.
Write strings or `Uint8Array`s, not both. Always produces binary output.

| Option     | Type      | Default | What it does                           |
| ---------- | --------- | ------- | -------------------------------------- |
| `level`    | `1`–`9`   | `6`     | 1 is fastest, 9 is smallest            |
| `checksum` | `boolean` | `true`  | A CRC-32 per block                     |

See [Large files and streams](./guides/large-files-and-streams.md).

## createDecompressStream(options?) {#createdecompressstream}

```ts
createDecompressStream(options?: DecompressOptions): TransformStream<Uint8Array, Uint8Array>
```

Restores any binary Compactor value. Streamed values come out block by block; single binary values
are collected and restored at the end. Always emits `Uint8Array`s. Takes `maxOutputBytes` like
[`decompress`](#decompress).

## DICTIONARIES {#dictionaries}

The built-in dictionaries, frozen:

```ts
DICTIONARIES: Readonly<Record<'default' | 'url-safe', Dictionary>>

interface Dictionary {
  name: 'default' | 'url-safe';
  marker: string;  // first character of values using it: 'C' or 'U'
  symbols: string; // every symbol in order; symbol i stands for the number i
  size: number;    // 94 or 66
}
```

## Constants {#constants}

| Name            | Value | Meaning                     |
| --------------- | ----- | --------------------------- |
| `MIN_LEVEL`     | `1`   | Fastest compression level   |
| `DEFAULT_LEVEL` | `6`   | Level used when none is set |
| `MAX_LEVEL`     | `9`   | Smallest compression level  |

## CompactorError {#compactorerror}

The only error Compactor throws.

```ts
class CompactorError extends Error {
  name: 'CompactorError';
  code: CompactorErrorCode;
}

type CompactorErrorCode =
  | 'INVALID_INPUT'
  | 'INVALID_OPTION'
  | 'NOT_COMPRESSED'
  | 'UNSUPPORTED_FORMAT'
  | 'INVALID_CHARACTER'
  | 'CORRUPT_DATA'
  | 'CHECKSUM_MISMATCH'
  | 'OUTPUT_TOO_LARGE';
```

What each code means and what to do: [Handling errors](./guides/errors.md#error-codes).

## isCompactorError(error, code?) {#iscompactorerror}

```ts
isCompactorError(error: unknown, code?: CompactorErrorCode): error is CompactorError
```

True when `error` is a Compactor error (with the given code, if one is passed). Safer than
`instanceof` when a bundle contains two copies of the package.

## Types {#types}

| Type                     | What it is                                                                                     |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| `Compressed<T>`          | A text value. A plain `string` at runtime; `T` remembers whether the original was a `string` or `Uint8Array`. |
| `CompressedBytes<T>`     | A binary value. A plain `Uint8Array` at runtime, with the same `T`.                             |
| `CompressOptions`        | Options of `compress`                                                                          |
| `TextOutputOptions`      | `CompressOptions` with `output?: 'text'`                                                       |
| `BytesOutputOptions`     | `CompressOptions` with `output: 'bytes'` and no `dictionary`                                   |
| `DecompressOptions`      | `{ maxOutputBytes?: number }`                                                                  |
| `StreamCompressOptions`  | `{ level?: CompressionLevel; checksum?: boolean }`                                             |
| `CompressionLevel`       | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 7 \| 8 \| 9`                                                   |
| `CompressedInfo`         | What [`inspect`](#inspect) returns                                                             |
| `Dictionary`, `DictionaryName` | See [DICTIONARIES](#dictionaries)                                                        |
| `CompactorErrorCode`       | See [CompactorError](#compactorerror)                                                              |
