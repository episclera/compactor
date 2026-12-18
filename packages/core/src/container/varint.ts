import { MAX_VARINT_BYTES } from '../constants/index.ts';

/** Unsigned LEB128, using arithmetic rather than bit ops so lengths above 2^31 work. */
export function varintSize(value: number): number {
  let size = 1;
  while (value >= 0x80) {
    value = Math.floor(value / 0x80);
    size++;
  }
  return size;
}

export function writeVarint(target: Uint8Array, offset: number, value: number): number {
  while (value >= 0x80) {
    target[offset++] = (value % 0x80) | 0x80;
    value = Math.floor(value / 0x80);
  }
  target[offset++] = value;
  return offset;
}

/** Returns `[value, nextOffset]`, or `undefined` when the varint is truncated or too long. */
export function readVarint(source: Uint8Array, offset: number): [number, number] | undefined {
  let value = 0;
  let scale = 1;
  for (let i = 0; i < MAX_VARINT_BYTES; i++) {
    if (offset >= source.length) return undefined;
    const byte = source[offset++]!;
    value += (byte & 0x7f) * scale;
    if ((byte & 0x80) === 0) return Number.isSafeInteger(value) ? [value, offset] : undefined;
    scale *= 0x80;
  }
  return undefined;
}
