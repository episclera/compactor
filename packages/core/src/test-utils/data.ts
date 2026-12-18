/** Deterministic pseudo-random bytes (xorshift32) so failures are reproducible. */
export function randomBytes(length: number, seed = 1): Uint8Array {
  const out = new Uint8Array(length);
  let x = seed || 1;
  for (let i = 0; i < length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    out[i] = x & 0xff;
  }
  return out;
}

/** English-like text with plenty of repetition at several distances. */
export function sampleText(words: number, seed = 7): string {
  const vocabulary = [
    'compactor',
    'the',
    'compress',
    'value',
    'symbol',
    'dictionary',
    'of',
    'and',
    'a',
    'to',
    'lossless',
    'data',
    'in',
    'is',
    'every',
    'byte',
    'match',
    'range',
    'coder',
    'window',
  ];
  const bytes = randomBytes(words, seed);
  const parts: string[] = [];
  for (let i = 0; i < words; i++) {
    parts.push(vocabulary[bytes[i]! % vocabulary.length]!);
    if (bytes[i]! % 13 === 0) parts.push('.\n');
  }
  return parts.join(' ');
}

export function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}
