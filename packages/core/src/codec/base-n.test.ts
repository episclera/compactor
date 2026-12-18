import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DICTIONARIES, getDictionaryTable } from '../dictionary/dictionary.ts';
import { isCompactorError } from '../errors/compactor-error.ts';
import { randomBytes } from '../test-utils/data.ts';
import { decodeBaseN, encodeBaseN, getLayout } from './base-n.ts';

const defaultTable = getDictionaryTable(DICTIONARIES.default);
const urlTable = getDictionaryTable(DICTIONARIES['url-safe']);

describe('base-N layout', () => {
  it('packs 9 bytes into 11 symbols for the 94-symbol dictionary', () => {
    const layout = getLayout(94);
    assert.equal(layout.chunkBytes, 9);
    assert.equal(layout.chunkDigits, 11);
  });

  it('gives every partial chunk a distinct symbol count', () => {
    for (let radix = 2; radix <= 256; radix++) {
      const { digitsForBytes, chunkDigits } = getLayout(radix);
      for (let j = 1; j < digitsForBytes.length; j++) {
        assert.ok(digitsForBytes[j]! > digitsForBytes[j - 1]!, `radix ${radix}, ${j} bytes`);
      }
      assert.equal(digitsForBytes.at(-1), chunkDigits);
    }
  });
});

describe('encodeBaseN / decodeBaseN', () => {
  for (const [name, table] of [
    ['default', defaultTable],
    ['url-safe', urlTable],
  ] as const) {
    it(`round-trips every length from 0 to 64 with the ${name} dictionary`, () => {
      for (let length = 0; length <= 64; length++) {
        const bytes = randomBytes(length, length + 1);
        const text = encodeBaseN(bytes, table);
        assert.deepEqual(decodeBaseN(text, table), bytes);
        for (const char of text) assert.ok(table.dictionary.symbols.includes(char));
      }
    });
  }

  it('round-trips the extremes: all zero and all 0xFF bytes', () => {
    for (const fill of [0, 0xff]) {
      const bytes = new Uint8Array(100).fill(fill);
      assert.deepEqual(decodeBaseN(encodeBaseN(bytes, defaultTable), defaultTable), bytes);
    }
  });

  it('rejects a character outside the dictionary, with its position', () => {
    const text = encodeBaseN(randomBytes(20), urlTable);
    const broken = text.slice(0, 5) + '!' + text.slice(6);
    assert.throws(
      () => decodeBaseN(broken, urlTable),
      (error) => isCompactorError(error, 'INVALID_CHARACTER') && /position 6/.test(error.message),
    );
  });

  it('rejects an impossible length', () => {
    const text = encodeBaseN(randomBytes(9), defaultTable); // one full chunk of 11
    assert.throws(
      () => decodeBaseN(text + '0', defaultTable),
      (e) => isCompactorError(e, 'CORRUPT_DATA'),
    );
  });

  it('rejects a chunk whose value overflows its byte count', () => {
    const top = DICTIONARIES.default.symbols.at(-1)!;
    assert.throws(
      () => decodeBaseN(top.repeat(11), defaultTable),
      (e) => isCompactorError(e, 'CORRUPT_DATA'),
    );
  });
});
