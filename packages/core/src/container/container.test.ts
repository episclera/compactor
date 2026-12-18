import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { KIND_BYTES, KIND_TEXT, METHOD_LZ, METHOD_STORED } from '../constants/index.ts';
import { isCompactorError } from '../errors/compactor-error.ts';
import { randomBytes } from '../test-utils/data.ts';
import { pack, readHeader, unpack } from './container.ts';
import { crc32 } from './crc32.ts';
import { readVarint, varintSize, writeVarint } from './varint.ts';

const options = { level: 6, checksum: true };

describe('crc32', () => {
  it('matches the standard check value', () => {
    assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
    assert.equal(crc32(new Uint8Array()), 0);
  });
});

describe('varint', () => {
  it('round-trips small and huge lengths', () => {
    for (const value of [0, 1, 127, 128, 300, 2 ** 31, 2 ** 40 + 5, Number.MAX_SAFE_INTEGER]) {
      const buffer = new Uint8Array(10);
      const end = writeVarint(buffer, 0, value);
      assert.equal(end, varintSize(value));
      assert.deepEqual(readVarint(buffer, 0), [value, end]);
    }
  });

  it('reports truncation', () => {
    assert.equal(readVarint(new Uint8Array([0x80, 0x80]), 0), undefined);
  });
});

describe('container', () => {
  it('stores incompressible data with only the header as overhead', () => {
    const data = randomBytes(1000);
    const packed = pack(data, KIND_BYTES, options);
    assert.equal(packed.length, data.length + 1 + 2 + 4);
    assert.equal(readHeader(packed).method, METHOD_STORED);
    assert.deepEqual(unpack(packed, Infinity), { kind: KIND_BYTES, data });
  });

  it('compresses repetitive data and records kind, length and checksum', () => {
    const data = new TextEncoder().encode('abc'.repeat(1000));
    const packed = pack(data, KIND_TEXT, options);
    const header = readHeader(packed);
    assert.equal(header.method, METHOD_LZ);
    assert.equal(header.kind, KIND_TEXT);
    assert.equal(header.originalLength, 3000);
    assert.equal(header.checksum, crc32(data));
    assert.deepEqual(unpack(packed, Infinity).data, data);
  });

  it('omits the checksum when asked', () => {
    const packed = pack(new Uint8Array([1, 2, 3]), KIND_BYTES, { level: 6, checksum: false });
    assert.equal(packed.length, 1 + 1 + 3);
    assert.equal(readHeader(packed).checksum, undefined);
  });

  it('detects a changed byte through the checksum', () => {
    const packed = pack(randomBytes(100), KIND_BYTES, options);
    packed[50] = packed[50]! ^ 1;
    assert.throws(
      () => unpack(packed, Infinity),
      (e) => isCompactorError(e, 'CHECKSUM_MISMATCH'),
    );
  });

  it('refuses newer formats with an upgrade hint', () => {
    const packed = pack(new Uint8Array([1]), KIND_BYTES, options);
    packed[0] = (packed[0]! & 0x0f) | 0x20;
    assert.throws(
      () => unpack(packed, Infinity),
      (e) =>
        isCompactorError(e, 'UNSUPPORTED_FORMAT') && /Upgrade @compactor\/core/.test(e.message),
    );
  });

  it('enforces maxOutputBytes before decoding', () => {
    const packed = pack(new Uint8Array(5000), KIND_BYTES, options);
    assert.throws(
      () => unpack(packed, 4999),
      (e) => isCompactorError(e, 'OUTPUT_TOO_LARGE'),
    );
    assert.equal(unpack(packed, 5000).data.length, 5000);
  });

  it('reports truncation', () => {
    const packed = pack(randomBytes(100), KIND_BYTES, options);
    for (const length of [1, 3, 50]) {
      assert.throws(
        () => unpack(packed.subarray(0, length), Infinity),
        (e) => isCompactorError(e, 'CORRUPT_DATA'),
      );
    }
  });
});

describe('container hardening against forged values', () => {
  it('rejects a tiny value that claims a huge size, before allocating', () => {
    const packed = pack(new TextEncoder().encode('abc'.repeat(1000)), KIND_TEXT, options);
    const header = readHeader(packed);
    const payload = packed.subarray(header.payloadOffset);
    const forged = new Uint8Array(1 + 8 + 4 + payload.length);
    forged[0] = packed[0]!;
    const end = writeVarint(forged, 1, 2 ** 45); // 32 TB
    forged.set(packed.subarray(1 + varintSize(3000), header.payloadOffset), end);
    const body = forged.subarray(0, end + 4 + payload.length);
    body.set(payload, end + 4);
    assert.throws(
      () => unpack(body, Infinity),
      (e) => isCompactorError(e, 'CORRUPT_DATA') && /could never hold/.test(e.message),
    );
  });

  it('rejects stream blocks larger than the block size or "compressed" to no gain', () => {
    const bytes = new Uint8Array(16);
    const flags = (1 << 4) | (2 << 1) | KIND_BYTES; // format 1, blocks, no checksum
    bytes[0] = flags;
    let end = writeVarint(bytes, 1, 64 * 1024 * 1024);
    bytes[end] = 0;
    assert.throws(
      () => unpack(bytes.subarray(0, end + 1), Infinity),
      (e) => isCompactorError(e, 'CORRUPT_DATA'),
    );
    end = writeVarint(bytes, 1, 10);
    bytes[end++] = METHOD_LZ;
    end = writeVarint(bytes, end, 10);
    assert.throws(
      () => unpack(bytes.subarray(0, end), Infinity),
      (e) => isCompactorError(e, 'CORRUPT_DATA'),
    );
  });
});
