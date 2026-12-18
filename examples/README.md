# Examples

Small, runnable programs showing how to use `@compactor/core`. Run any of them from the repo root —
the launcher builds the library from your working tree first:

| Example | Command | Shows |
|---|---|---|
| [basic.ts](./basic.ts) | `npm run example:basic` | Compress a string, restore it, inspect the value |
| [bytes.ts](./bytes.ts) | `npm run example:bytes` | Bytes in and out, text vs binary output, levels |
| [url-safe.ts](./url-safe.ts) | `npm run example:url-safe` | Keep app state in a URL with the url-safe dictionary |
| [streams.ts](./streams.ts) | `npm run example:streams` | Compress and restore a large file with flat memory |
| [errors.ts](./errors.ts) | `npm run example:errors` | What each error looks like and how to handle it |

The examples run on Node 24 directly from TypeScript (no build step for the example itself).
