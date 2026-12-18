import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LEVEL_PRESETS, MAX_MATCH } from '../constants/index.ts';
import { isCompactorError } from '../errors/compactor-error.ts';
import { equalBytes, randomBytes, sampleText } from '../test-utils/data.ts';
import { lzDecompress } from './lz-decoder.ts';
import { lzCompress } from './lz-encoder.ts';
import { getPosSlot, slotBase, slotExtraBits } from './model.ts';

const text = new TextEncoder().encode(sampleText(20_000));

function roundTrip(data: Uint8Array, level: number): Uint8Array {
  const packed = lzCompress(data, LEVEL_PRESETS[level - 1]!);
  const restored = lzDecompress(packed, data.length);
  assert.ok(equalBytes(restored, data), `level ${level}, ${data.length} bytes`);
  return packed;
}

describe('distance slots', () => {
  it('map every value back through base + extra bits', () => {
    for (const value of [0, 1, 2, 3, 4, 5, 7, 8, 100, 4095, 4096, 65_535, 1 << 20, (1 << 24) - 1]) {
      const slot = getPosSlot(value);
      if (slot < 4) assert.equal(slot, value);
      else {
        const base = slotBase(slot);
        assert.ok(value >= base && value < base + 2 ** slotExtraBits(slot), `value ${value}`);
      }
    }
  });
});

describe('LZ engine', () => {
  for (let level = 1; level <= 9; level++) {
    it(`round-trips text at level ${level} and shrinks it`, () => {
      const packed = roundTrip(text, level);
      assert.ok(packed.length < text.length / 3, `${packed.length} vs ${text.length}`);
    });
  }

  it('round-trips random (incompressible) data', () => {
    roundTrip(randomBytes(50_000, 3), 6);
  });

  it('round-trips tiny inputs and runs', () => {
    for (let length = 1; length <= 40; length++) {
      roundTrip(randomBytes(length, length), 6);
      roundTrip(new Uint8Array(length).fill(65), 6);
    }
  });

  it('compresses long runs to almost nothing (overlapping copies, max-length matches)', () => {
    const run = new Uint8Array(MAX_MATCH * 400).fill(7);
    assert.ok(roundTrip(run, 6).length < 200);
  });

  it('uses repeated distances for record-like data', () => {
    const records = new Uint8Array(30_000);
    for (let i = 0; i < records.length; i++) records[i] = i % 30 < 20 ? i % 30 : (i * 7) & 0xff;
    roundTrip(records, 6);
  });

  it('round-trips data larger than the smallest window', () => {
    const big = new Uint8Array(3 << 20);
    const chunk = randomBytes(200_000, 9);
    for (let i = 0; i < big.length; i += chunk.length)
      big.set(chunk.subarray(0, big.length - i), i);
    roundTrip(big, 1);
  });

  it('detects a truncated stream', () => {
    const packed = lzCompress(text, LEVEL_PRESETS[5]!);
    assert.throws(
      () => lzDecompress(packed.subarray(0, packed.length >> 1), text.length),
      (e) => isCompactorError(e, 'CORRUPT_DATA'),
    );
  });

  it('never crashes or loops on corrupted streams', () => {
    const packed = lzCompress(text, LEVEL_PRESETS[5]!);
    for (let i = 0; i < 300; i++) {
      const broken = packed.slice();
      const noise = randomBytes(4, i + 1);
      const index = 1 + ((noise[0]! * 256 + noise[1]!) % (broken.length - 1));
      broken[index] = broken[index]! ^ (noise[2]! | 1);
      try {
        lzDecompress(broken, text.length);
      } catch (error) {
        assert.ok(isCompactorError(error, 'CORRUPT_DATA'), String(error));
      }
    }
  });
});
