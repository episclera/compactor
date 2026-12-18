---
id: output-and-dictionaries
title: Output and Dictionaries
sidebar_label: Output & Dictionaries
description: Choose between paste-safe text output and compact binary, and between the default and url-safe dictionaries.
keywords: [circuit, url-safe compression, base94, text output, binary output, dictionary]
---

# Output and Dictionaries

## Text or bytes

`compress` returns **text** by default: a string you can paste, email, put in a URL, a database text
column, a JSON field or a `localStorage` entry.

```ts
compress(input);                      // string, e.g. "C8}nT)rh144B9lL(E@8U^0jp;x]#"
compress(input, { output: 'bytes' }); // Uint8Array
```

Use `output: 'bytes'` when the destination stores binary anyway (files, `BYTEA`/`BLOB` columns,
network protocols, IndexedDB). It's about **18% smaller** than text, because text spends room on
staying readable.

`decompress` accepts both forms. You never tell it which one you're passing.

## Dictionaries

The **dictionary** is the set of characters a text value is written with. Pick it with the
`dictionary` option:

| Name                | Symbols | Characters                                              | Good for                       |
| ------------------- | ------- | ------------------------------------------------------- | ------------------------------ |
| `default`           | 94      | `A-Z a-z 0-9` and all 32 ASCII punctuation marks        | databases, JSON, files, chat   |
| `url-safe`          | 66      | `A-Z a-z 0-9` and `- . _ ~`                             | URLs, query strings, filenames |

```ts
const link = `https://example.com/share?state=${compress(state, { dictionary: 'url-safe' })}`;
```

A url-safe value needs **no escaping** in a URL, so it stays the same length inside one. It is about
**9% longer** than a default-dictionary value of the same input, because it has fewer symbols to work
with.

The dictionary is recorded in the value (its first character: `C` for default, `U` for url-safe), so
`decompress` picks the right one by itself.

:::tip What's in the default dictionary?
Everything you can type on an English keyboard except space: the English alphabet in both cases,
the digits and `` ! " # $ % & ' ( ) * + , - . / : ; < = > ? @ [ \ ] ^ _ ` { | } ~ ``. No spaces or line
breaks, so a value never gets broken up by word wrap, and whitespace around it is ignored.
:::

The exact symbol lists are exported if you need them, for example to validate input:

```ts
import { DICTIONARIES } from '@circuit/core';

DICTIONARIES['url-safe'].symbols; // '0123456789ABC…xyz-._~'
DICTIONARIES.default.size;        // 94
```

## The checksum

Every value carries a 4-byte checksum (a CRC-32) of the original. If the value is damaged or cut off,
`decompress` notices and throws instead of returning wrong data. For the smallest possible
output you can drop it, which saves 5 characters:

```ts
compress(input, { checksum: false });
```

Only do this when something else already guarantees integrity (for example a signed token).

## Size cheat sheet

The same 5.6 KB JSON document, compressed at the default level:

| Output                       | Size                 |
| ---------------------------- | -------------------- |
| original                     | 5,607 bytes          |
| `output: 'bytes'`            | 416 bytes            |
| text, `default` dictionary   | 510 characters       |
| text, `url-safe` dictionary  | 556 characters       |
