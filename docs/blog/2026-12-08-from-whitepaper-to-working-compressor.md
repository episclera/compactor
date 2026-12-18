---
slug: from-whitepaper-to-working-compressor
title: From Whitepaper to Working Compressor
authors: [gheorghe]
tags: [design]
description: How Compactor's original idea — divide a big number, multiply it back — became a real lossless compressor, and what we learned about remainders along the way.
keywords:
  [compactor, compression, whitepaper, lossless, base94, lz77, range coding, pigeonhole principle]
---

Compactor started as a short whitepaper with a bold idea: map each character to a number, divide the
resulting big number by a constant to make it small, and multiply it back to decompress. This post
is the honest story of what happened when we tried to build it, and why the library you can install
today works differently while keeping the spirit of the original.

<!-- truncate -->

## The original idea

The whitepaper's example went like this: take `ABCD`, map it through a dictionary (`A`=1, `B`=2, …) to
get `1234`, divide by 13 to get `95`, and later multiply `95 × 13` to get `1234` back. Four symbols
in, two digits out.

It's an appealing picture. It's also where the first surprise was: `1234 ÷ 13` is `94.92…`, and
`95 × 13` is `1235`. Rounding to a whole number threw information away, and multiplying can't bring
it back.

## Remainders are the information

To make division reversible you have to keep the remainder: `1234 = 94 × 13 + 12`. Keep both `94`
and `12`, and you can always rebuild `1234`. But now you're storing two numbers whose digits add up
to about as much as the original. Division moved the information around; it didn't remove any.

This isn't a quirk of the example. It's a law: **no lossless method can make every input
smaller.** There are more possible long inputs than short outputs, so if every input had a shorter
code, two inputs would have to share one and you couldn't tell them apart when decompressing. This
is the _pigeonhole principle_, and it's why "compress anything to a few symbols" can't exist, for
Compactor or anyone else.

## Where the idea lives on

Repeated division _with every remainder kept_ turns out to be exactly the right tool for a different
job: **writing bytes as symbols.** Divide a number by 94 again and again, and each remainder is a
digit in base 94, one of 94 keyboard symbols. Multiply back and you get the bytes. It's lossless and
nearly perfectly efficient: Compactor packs 9 bytes into 11 symbols.

That became the last step of Compactor's pipeline. It's why its values are plain text you can store
anywhere, and why the "dictionary" from the whitepaper is still at the heart of the library: the
English alphabet, digits and keyboard symbols.

## Where the compression actually comes from

Real data has patterns, and that's what a compressor can remove. Compactor does it in two steps:

1. **Find repeats** (LZ77). Instead of storing a phrase again, store "copy 23 bytes from 1,400
   bytes back".
2. **Code every decision compactly** (adaptive range coding). Learn what's common as you go, and give
   common things codes shorter than a bit.

Together those make JSON, logs and source code several times smaller. In our tests that's smaller
than `gzip -9`. Then step 3, the whitepaper's division, writes the result in symbols.

## What we kept from the whitepaper

- **The dictionary**: values are written in the English alphabet, digits and keyboard symbols.
- **The math**: repeated division by the dictionary size, now with every remainder kept.
- **The goal**: make values as small as the data allows, and make them easy to carry around.

And we added what a real library needs: values that describe themselves, checksums, streaming for
big files, and errors that tell you what to do. The details are in
[How it works](/docs/how-it-works).
