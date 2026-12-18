---
id: errors
title: Handling Errors
sidebar_label: Handling Errors
description: Every Compactor error code, what it means and what to do about it.
keywords: [compactor, errors, compactorerror, error codes, corrupt data, checksum]
---

# Handling Errors

Compactor throws one error type, `CompactorError`. Each has:

- **`code`**: a stable string to branch on (listed below),
- **`message`**: a sentence that says what went wrong and what to do. Good enough to show a user or
  log as-is. The wording can improve between versions, so don't parse it.

```ts
import { decompress, isCompactorError } from '@compactor/core';

try {
  const original = decompress(value);
} catch (error) {
  if (isCompactorError(error, 'CHECKSUM_MISMATCH') || isCompactorError(error, 'CORRUPT_DATA')) {
    return showWarning('This link is damaged — ask for a new one.');
  }
  throw error;
}
```

`isCompactorError(error)` is true for any Compactor error; pass a code to check for one specifically.
It also works when two copies of `@compactor/core` end up in your bundle, where `instanceof` would
fail.

## Error codes

| Code                 | What happened                                                                                                                | What to do                                                                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `INVALID_INPUT`      | `compress` got something it can't compress: a number, an object, `null`, or a string with a broken character.               | Pass a string or a `Uint8Array`. Serialize objects with `JSON.stringify` first.                                                             |
| `INVALID_OPTION`     | An option is misspelled, has the wrong type, or is out of range.                                                             | The message names the option and the allowed values.                                                                                        |
| `NOT_COMPRESSED`     | The value isn't a Compactor value: empty, the wrong type, or it doesn't start with `C`/`U` (text) or a Compactor header (bytes). | Check you're passing the compressed value, not the original. It may also have lost its first characters.                                    |
| `UNSUPPORTED_FORMAT` | The value says it was made by a newer version of Compactor.                                                                    | Upgrade `@compactor/core`. If it came from the same version, treat it as damaged.                                                             |
| `INVALID_CHARACTER`  | A text value contains a character outside its dictionary. The message gives the position.                                    | Something changed the value: URL encoding, HTML escaping, smart quotes, an inserted space. Pass the value exactly as `compress` returned it. |
| `CORRUPT_DATA`       | The value is cut off, has extra data after its end, or its contents don't add up.                                           | Make sure the whole value was stored or sent. Check column length limits and truncated uploads.                                             |
| `CHECKSUM_MISMATCH`  | The value decoded, but the result doesn't match its checksum.                                                                | The value was altered or damaged. Get a fresh copy.                                                                                         |
| `OUTPUT_TOO_LARGE`   | The value would restore to more than `maxOutputBytes`.                                                                       | Raise the limit if you trust the source. See [Untrusted input](./untrusted-input.md).                                                       |

## Example messages

```text
NOT_COMPRESSED: This string is not a Compactor value: compressed values start with 'C' or 'U', but this
one starts with 'h' (U+0068). Was it already decompressed, or was the beginning cut off?

INVALID_INPUT: compress() expects a string or a Uint8Array, but received a number. Convert it to a
string first: compress(String(value)).

INVALID_OPTION: Unknown option `levle` for compress(). Valid options: `level`, `dictionary`,
`checksum`, `output`.

OUTPUT_TOO_LARGE: This value would decompress to 9.5 MB, more than the 977 KB allowed by
`maxOutputBytes`. Raise the limit if you trust the source of this value.
```

## Whitespace is forgiven

Spaces and line breaks _around_ a text value are ignored, so values copied from a terminal or a
text file just work. Whitespace _inside_ a value is an `INVALID_CHARACTER`, since no dictionary
contains it.

## Errors from streams

Stream errors are the same `CompactorError`s. They reject the pipe, so wrap the `await`:

```ts
try {
  await source.pipeThrough(createDecompressStream()).pipeTo(destination);
} catch (error) {
  if (isCompactorError(error)) console.error(error.message);
}
```
