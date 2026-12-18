---
id: text-and-bytes
title: Text and Bytes
sidebar_label: Text and Bytes
description: Compress strings, Uint8Arrays, Buffers, JSON and files with Compactor and get the same type back.
keywords: [compactor, compress string, compress uint8array, compress json, buffer, typescript types]
---

# Text and Bytes

Compactor compresses two kinds of input, and always gives you back the kind you put in.

| You pass                         | `decompress` returns |
| -------------------------------- | -------------------- |
| a `string`                       | a `string`           |
| a `Uint8Array` (or Node `Buffer`) | a `Uint8Array`       |

## Strings

Any string works: English, emoji, Chinese, line breaks, `\0`. It's stored as UTF-8 and comes back
character for character.

```ts
const value = compress('Ünïcödé — 日本語 — 🎉');
decompress(value); // 'Ünïcödé — 日本語 — 🎉'
```

:::caution Broken strings are refused
A JavaScript string can contain a *lone surrogate* — half of an emoji, usually from cutting a string
in the wrong place. It has no valid UTF-8 form, so Compactor refuses it (`INVALID_INPUT`) instead of
quietly replacing it with `�`. Fix the string, or compress its bytes instead.
:::

## Objects and JSON

Compactor compresses text, not objects. Serialize first:

```ts
const value = compress(JSON.stringify(settings));
const settings2 = JSON.parse(decompress(value));
```

JSON compresses very well: repeated keys cost almost nothing after their first appearance.

## Bytes and files

Use bytes for anything that isn't text (images, PDFs, archives) or when you already have a
`Uint8Array`:

```ts
import { readFile, writeFile } from 'node:fs/promises';

const packed = compress(await readFile('report.pdf'), { output: 'bytes' });
await writeFile('report.pdf.compactor', packed);

const restored = decompress(await readFile('report.pdf.compactor')); // Uint8Array
```

For big files, read [Large files and streams](./large-files-and-streams.md) instead: it never
loads the whole file into memory.

Got an `ArrayBuffer` or another typed array? Wrap it: `compress(new Uint8Array(buffer))`.

## TypeScript

The return types follow the input. A compressed value remembers whether it came from a string or
bytes, so `decompress` returns the right type without casts:

```ts
const a = compress('hello');            // Compressed<string>
const b = compress(new Uint8Array(4));  // Compressed<Uint8Array>

const s: string = decompress(a);
const u: Uint8Array = decompress(b);
```

`Compressed<T>` is just a `string` at runtime (and `CompressedBytes<T>` is just a `Uint8Array`), so
you can store and send it like any string. When a value comes back from storage as a plain
`string`, TypeScript no longer knows the original type and `decompress` returns
`string | Uint8Array`. Narrow it:

```ts
const result = decompress(valueFromDatabase);
if (typeof result === 'string') {
  // text
}
```
