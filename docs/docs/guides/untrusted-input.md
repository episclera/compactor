---
id: untrusted-input
title: Untrusted Input
sidebar_label: Untrusted Input
description: Safely decompress values from users, URLs and the network with Compactor's maxOutputBytes limit.
keywords: [compactor, security, decompression bomb, zip bomb, maxOutputBytes, untrusted input]
---

# Untrusted Input

Decompressing a value someone else made is safe in the sense that matters most: a damaged or
malicious value can only make `decompress` **throw a `CompactorError`**. It can't crash the process or
run code, and it can't make the decoder loop forever.

What a hostile value _can_ do is be small and restore to something enormous. A 1.5 KB value can
legitimately decompress to 10 MB of zeros, and a crafted one to far more. This is called a
_decompression bomb_. If values come from users, URLs, uploads or another service, cap the output:

```ts
const MAX = 1024 * 1024; // 1 MB

const state = decompress(searchParams.get('state') ?? '', { maxOutputBytes: MAX });
```

The limit is checked **before any work is done**, using the size recorded in the value, so an
oversized value is refused instantly and nothing is allocated. Going over it throws
`OUTPUT_TOO_LARGE`.

Streams take the same option and enforce it block by block:

```ts
upload.pipeThrough(createDecompressStream({ maxOutputBytes: 200 * 1024 * 1024 }));
```

## Checklist for public endpoints

- Set `maxOutputBytes` to the largest original you expect, not "something huge".
- Keep checksums on (the default) so tampered values fail loudly instead of giving altered data.
- Treat the decompressed content like any other user input: validate it, and parse JSON defensively.
- Compression isn't encryption. Anyone can decompress a Compactor value, so don't use it to hide
  secrets. Encrypt or sign first if the content is private or must not be modified.
