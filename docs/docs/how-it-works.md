---
id: how-it-works
title: How It Works
sidebar_label: How It Works
description: A friendly tour of how Compactor compresses — finding repeats, coding them in fractions of a bit, and writing the result in keyboard symbols.
keywords: [compactor, how compression works, lz77, range coding, arithmetic coding, base94, lossless]
---

# How It Works

You don't need any of this to use Compactor, but it helps to know what to expect. A value goes through
three steps.

```text
your data ──► 1. find repeats ──► 2. code them compactly ──► 3. write in symbols ──► "C8}nT)rh144B9lL(E@8U^0jp;x]#"
```

## 1. Find repeats

Most real data repeats itself: the same JSON keys, the same words, the same HTML tags, the same log
prefix on every line. Compactor walks through the input and, at every position, looks back for the
longest earlier copy of what comes next. When it finds one, it doesn't store the bytes again. It
stores a short instruction instead: *"copy 23 bytes from 1,400 bytes back"*. Anything new is stored
as a plain byte (a *literal*).

This family of techniques is called LZ77, after its inventors. It's the same core idea behind ZIP,
gzip and PNG. Compactor adds a shortcut for structured data: when the next copy is at the **same
distance** as the previous one (rows of a table, records of a fixed size), it says "same distance
again" instead of repeating the number.

The [compression level](./guides/compression-levels.md) decides how far back and how hard it looks.

## 2. Code them in fractions of a bit

Next, every decision ("literal or copy?", "which byte?", "how long?", "how far?") is written with
an **adaptive range coder**. It keeps running statistics of what usually happens and gives frequent
choices very short codes. Often that's a fraction of a single bit. If the text is mostly lowercase
letters, a lowercase letter costs much less than 8 bits; if copies are usually short, a short copy is
nearly free.

The statistics are learned as the data is read, by the compressor and the decompressor in lockstep,
so they never have to be stored in the value.

This step is why Compactor beats gzip on typical text: gzip codes its choices with fixed tables per
block, while a range coder adapts continuously.

## 3. Write in symbols

The result of step 2 is bytes. For text output, Compactor rewrites those bytes using its
**dictionary**: 94 symbols for the default (letters, digits and punctuation), 66 for url-safe.

It takes the bytes 9 at a time, treats them as one big number, and repeatedly **divides by the
dictionary size**. Every remainder is one symbol, and the quotient carries on to the next division.
Decoding multiplies back. With 94 symbols, 9 bytes become exactly 11 symbols (99.9% efficient).

:::note Why keep every remainder?
The original Compactor whitepaper imagined compressing by dividing a big number by a constant and
multiplying back later. Division throws information away (1234 ÷ 13 isn't a whole number), so the
remainders are exactly what makes the trip reversible. Keeping them all is what this step does. That
makes it a lossless way to *write* bytes as symbols, not a way to make them smaller. The shrinking
happens in steps 1 and 2.
:::

Finally, the value starts with a small header: format version, method, whether the original was
text or bytes, the original length and a checksum. Text values start with a dictionary marker
(`C` or `U`). That's how `decompress` knows everything without being told. The exact layout is in
[Format](./format.md).

## What compresses well {#what-compresses-well}

**No lossless compressor can make every input smaller.** That's a mathematical fact: there are more
possible long inputs than short outputs, so if some inputs shrink, others can't. What a compressor
can do is shrink the data people actually have, which is full of patterns.

| Data                                          | What to expect                                              |
| --------------------------------------------- | ----------------------------------------------------------- |
| JSON, logs, CSV, HTML, source code            | Often 3–10× smaller                                         |
| Natural-language text                         | Roughly 2.5–4× smaller                                      |
| Already compressed: JPEG, PNG, MP4, ZIP, gzip | Same size plus a few bytes (stored as-is)                   |
| Random data, encrypted data                   | Same size plus a few bytes (stored as-is)                   |
| Very short strings (a few words)              | Slightly longer: the header outweighs any saving            |

When compressing doesn't help, Compactor stores the data unchanged instead, so binary output is never
more than a few bytes bigger than the input. Text output additionally costs about 22% for writing
bytes as symbols: the price of using only keyboard symbols.

### Real numbers

Binary output at the default level (6), compared with `gzip -9` and `brotli` (default quality):

| File                         | Original     | gzip -9      | Compactor      | brotli       |
| ---------------------------- | ------------ | ------------ | ------------ | ------------ |
| English word list            | 2,493,885    | 758,821      | **752,557**  | 649,943      |
| `typescript.js`              | 9,112,572    | 1,635,795    | **1,404,669** | 1,150,586   |
| `lib.dom.d.ts`               | 1,874,901    | 264,464      | **224,394**  | 193,201      |
| a PNG image                  | 94,456       | 93,665       | 93,748       | 93,307       |

Compactor sits between gzip and brotli. It's smaller than `gzip -9` on text, while brotli (which ships
a large built-in dictionary of common web text) is smaller still. Compactor's advantages are
elsewhere: zero dependencies, identical behaviour everywhere JavaScript runs, plain-text output
output, and self-describing values.
