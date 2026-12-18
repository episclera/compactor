import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import compactor, {
  CompactorError,
  compress,
  decompress,
  DICTIONARIES,
  inspect,
  isCompactorError,
  type CompactorErrorCode,
} from './index.ts';
import { randomBytes, sampleText } from './test-utils/data.ts';

function throwsCode(fn: () => unknown, code: CompactorErrorCode, message?: RegExp): void {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof CompactorError, `expected CompactorError, got ${String(error)}`);
    assert.equal(error.code, code, error.message);
    if (message) assert.match(error.message, message);
    return true;
  });
}

describe('compress / decompress', () => {
  it('round-trips the README example', () => {
    const packed = compactor.compress('ABCD');
    assert.equal(compactor.decompress(packed), 'ABCD');
  });

  it('round-trips all kinds of text', () => {
    for (const text of [
      '',
      'a',
      'hello world',
      'Ünïcödé — 日本語 — 🎉🚀',
      '\u0000\n\t\r',
      sampleText(5000),
      JSON.stringify({
        users: Array.from({ length: 200 }, (_, id) => ({ id, active: id % 2 === 0 })),
      }),
    ]) {
      const packed: string = compress(text);
      const restored: string = decompress(compress(text));
      assert.equal(restored, text);
      assert.ok(packed.startsWith('C'));
    }
  });

  it('returns the original type: bytes come back as bytes', () => {
    const bytes = randomBytes(3000);
    const restored: Uint8Array = decompress(compress(bytes));
    assert.ok(restored instanceof Uint8Array);
    assert.deepEqual(restored, bytes);
  });

  it('accepts Node Buffers as bytes', () => {
    const buffer = Buffer.from('buffer contents');
    assert.deepEqual(Buffer.from(decompress(compress(buffer))), buffer);
  });

  it('writes text output only with dictionary symbols', () => {
    for (const name of ['default', 'url-safe'] as const) {
      const packed = compress(sampleText(500), { dictionary: name });
      const { symbols, marker } = DICTIONARIES[name];
      assert.equal(packed[0], marker);
      for (const char of packed) assert.ok(symbols.includes(char), `${char} in ${name}`);
      assert.equal(decompress(packed), sampleText(500));
    }
  });

  it('produces binary output with output: "bytes"', () => {
    const text = sampleText(2000);
    const packed = compress(text, { output: 'bytes' });
    assert.ok(packed instanceof Uint8Array);
    const restored: string = decompress(packed);
    assert.equal(restored, text);
    assert.ok(packed.length < compress(text).length);
  });

  it('actually compresses repetitive text', () => {
    const text = sampleText(20_000);
    const packed = compress(text);
    assert.ok(packed.length < text.length / 3, `${packed.length} vs ${text.length}`);
  });

  it('works at every level without telling decompress the level', () => {
    const text = sampleText(3000);
    for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9] as const) {
      assert.equal(decompress(compress(text, { level })), text);
    }
  });

  it('works without a checksum', () => {
    const packed = compress('no checksum here', { checksum: false });
    assert.equal(decompress(packed), 'no checksum here');
    assert.ok(packed.length < compress('no checksum here').length);
  });

  it('ignores whitespace around a copied value', () => {
    assert.equal(decompress(`  ${compress('padded')}\n`), 'padded');
  });

  it('keeps the format stable (golden values)', () => {
    assert.equal(compress('ABCD'), "C8LO7Y,5+a4.0'");
    assert.equal(decompress("C8LO7Y,5+a4.0'"), 'ABCD');
    assert.equal(compress('ABCD', { dictionary: 'url-safe' }), 'U5VO75H-zEvs312');
  });
});

describe('inspect', () => {
  it('describes a value without decompressing it', () => {
    const text = sampleText(1000);
    const packed = compress(text, { dictionary: 'url-safe' });
    assert.deepEqual(inspect(packed), {
      format: 1,
      method: 'lz',
      original: 'text',
      originalBytes: Buffer.byteLength(text),
      output: 'text',
      dictionary: 'url-safe',
      compressedLength: packed.length,
      ratio: packed.length / Buffer.byteLength(text),
      checksum: true,
    });
    const info = inspect(compress(randomBytes(10), { output: 'bytes', checksum: false }));
    assert.equal(info.method, 'stored');
    assert.equal(info.original, 'bytes');
    assert.equal(info.dictionary, null);
    assert.equal(info.checksum, false);
  });
});

describe('friendly errors', () => {
  it('explains bad input types with a fix', () => {
    throwsCode(() => compress(42 as never), 'INVALID_INPUT', /String\(value\)/);
    throwsCode(() => compress({ a: 1 } as never), 'INVALID_INPUT', /JSON\.stringify/);
    throwsCode(() => compress(new ArrayBuffer(4) as never), 'INVALID_INPUT', /new Uint8Array/);
    throwsCode(() => compress(null as never), 'INVALID_INPUT', /received null/);
  });

  it('refuses broken strings instead of silently altering them', () => {
    throwsCode(() => compress('ok \ud83d'), 'INVALID_INPUT', /index 3/);
  });

  it('explains bad options', () => {
    throwsCode(() => compress('x', { level: 12 as never }), 'INVALID_OPTION', /1 \(fastest\) to 9/);
    throwsCode(
      () => compress('x', { levle: 3 } as never),
      'INVALID_OPTION',
      /Unknown option `levle`/,
    );
    throwsCode(
      () => compress('x', { dictionary: 'emoji' as never }),
      'INVALID_OPTION',
      /'default' or 'url-safe'/,
    );
    throwsCode(
      () => compress('x', { output: 'bytes', dictionary: 'default' } as never),
      'INVALID_OPTION',
    );
    throwsCode(() => compress('x', { checksum: 'yes' as never }), 'INVALID_OPTION');
    throwsCode(() => decompress(compress('x'), { maxOutputBytes: -1 }), 'INVALID_OPTION');
  });

  it('recognises values that are not Compactor values', () => {
    throwsCode(() => decompress(''), 'NOT_COMPRESSED', /empty/);
    throwsCode(() => decompress('hello world'), 'NOT_COMPRESSED', /starts with 'h'/);
    throwsCode(() => decompress(123 as never), 'NOT_COMPRESSED', /received a number/);
    throwsCode(() => decompress(new Uint8Array([0x00, 1, 2])), 'NOT_COMPRESSED');
  });

  it('points at a character that does not belong', () => {
    const packed = compress('some text to damage');
    throwsCode(
      () => decompress(packed.slice(0, 4) + ' ' + packed.slice(5)),
      'INVALID_CHARACTER',
      /position 5/,
    );
    throwsCode(() => decompress('U' + 'a!b'), 'INVALID_CHARACTER', /'url-safe'/);
  });

  it('detects damaged and truncated values', () => {
    const packed = compress(sampleText(500));
    const codes: string[] = [];
    for (const cut of [packed.length - 1, packed.length - 11, 5]) {
      try {
        decompress(packed.slice(0, cut));
        assert.fail('expected an error');
      } catch (error) {
        assert.ok(isCompactorError(error));
        codes.push(error.code);
      }
    }
    for (const code of codes)
      assert.ok(
        ['CORRUPT_DATA', 'CHECKSUM_MISMATCH', 'UNSUPPORTED_FORMAT', 'NOT_COMPRESSED'].includes(
          code,
        ),
        code,
      );
  });

  it('stops decompression bombs with maxOutputBytes', () => {
    const packed = compress(new Uint8Array(1_000_000));
    assert.ok(packed.length < 2000);
    throwsCode(() => decompress(packed, { maxOutputBytes: 1024 }), 'OUTPUT_TOO_LARGE', /977 KB/);
  });

  it('is recognisable with isCompactorError', () => {
    const error = new CompactorError('CORRUPT_DATA', 'x');
    assert.ok(isCompactorError(error));
    assert.ok(isCompactorError(error, 'CORRUPT_DATA'));
    assert.ok(!isCompactorError(error, 'NOT_COMPRESSED'));
    assert.ok(!isCompactorError(new Error('x')));
  });
});
