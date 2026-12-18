import { CompactorError } from '../errors/compactor-error.ts';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

/**
 * UTF-8 bytes of `text`. A string with a lone surrogate can't round-trip through UTF-8 (it would
 * come back as U+FFFD), so it is refused rather than silently altered.
 */
export function utf8Encode(text: string): Uint8Array {
  if (!text.isWellFormed()) {
    const index = findLoneSurrogate(text);
    throw new CompactorError(
      'INVALID_INPUT',
      `The input string has a broken character at index ${index} (a lone UTF-16 surrogate, ` +
        `usually an emoji or symbol cut in half). It can't be stored losslessly as text. ` +
        `Fix the string, or compress its raw bytes (a Uint8Array) instead.`,
    );
  }
  return encoder.encode(text);
}

export function utf8Decode(bytes: Uint8Array): string {
  try {
    return decoder.decode(bytes);
  } catch (cause) {
    throw new CompactorError(
      'CORRUPT_DATA',
      'The value decompressed, but the result is not valid text, so the value is damaged.',
      { cause },
    );
  }
}

function findLoneSurrogate(text: string): number {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) i++;
      else return i;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return i;
    }
  }
  return -1;
}
