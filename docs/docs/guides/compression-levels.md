---
id: compression-levels
title: Compression Levels
sidebar_label: Compression Levels
description: Trade speed for size with Compactor's compression levels 1 to 9.
keywords: [compactor, compression level, speed, ratio]
---

# Compression Levels

`level` goes from **1** (fastest) to **9** (smallest). The default is **6**, a good balance for
almost everything.

```ts
compress(input, { level: 1 }); // fastest
compress(input);               // level 6
compress(input, { level: 9 }); // smallest
```

The level only affects compressing. Decompressing is equally fast at every level, and `decompress`
never needs to know which level was used.

## What the levels cost

Measured on real files (binary output, single run on a laptop):

| File                     | Original | Level 1    | Level 6    | Level 9    |
| ------------------------ | -------- | ---------- | ---------- | ---------- |
| `typescript.js` (source) | 9.1 MB   | 1.75 MB    | 1.40 MB    | 1.30 MB    |
| time to compress         |          | ~0.3 s     | ~0.9 s     | ~4.9 s     |
| `lib.dom.d.ts` (types)   | 1.9 MB   | 269 KB     | 224 KB     | 216 KB     |
| time to compress         |          | ~50 ms     | ~110 ms    | ~400 ms    |

Rules of thumb:

- **Level 1–3**: compressing on every request, or lots of data where speed matters more than a few
  percent.
- **Level 6**: everything else.
- **Level 9**: compress once, store or send many times (assets, archives, cached responses).

Higher levels look further back for repeats and try harder to find the longest ones. On small
inputs (a few KB) all levels give nearly the same result.

The constants are exported if you want to build a setting around them:

```ts
import { MIN_LEVEL, DEFAULT_LEVEL, MAX_LEVEL } from '@compactor/core'; // 1, 6, 9
```
