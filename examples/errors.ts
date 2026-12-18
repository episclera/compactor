// npm run example:errors
// Every failure is a CompactorError with a stable `code` and a message that says what to do.
import { compress, decompress, isCompactorError } from '@compactor/core';

const attempts: [string, () => unknown][] = [
  ['not a Compactor value', () => decompress('hello world')],
  ['a character changed in transit', () => decompress(compress('some text').replace(/.$/, ' '))],
  [
    'cut off while copying',
    () => decompress(compress('a longer piece of text to compress').slice(0, 12)),
  ],
  ['a typo in an option', () => compress('x', { levle: 3 } as never)],
  ['an object instead of text', () => compress({ id: 1 } as never)],
  [
    'too big for the limit',
    () => decompress(compress(new Uint8Array(10_000_000)), { maxOutputBytes: 1_000_000 }),
  ],
];

for (const [label, attempt] of attempts) {
  try {
    attempt();
  } catch (error) {
    if (!isCompactorError(error)) throw error;
    console.log(`${label}\n  code:    ${error.code}\n  message: ${error.message}\n`);
  }
}
