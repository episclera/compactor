/**
 * Adaptive binary range coder (the arithmetic-coding family used by LZMA). Every decision the LZ
 * stage makes is coded as a bit against a probability that adapts to the data, so frequent
 * choices cost a fraction of a bit.
 *
 * Arithmetic stays inside exact double-precision integers: `range` < 2^32, `low` < 2^33.
 */

/** Probabilities are 11-bit fixed point: PROB_ONE = 1.0. */
export const PROB_BITS = 11;
export const PROB_ONE = 1 << PROB_BITS;
export const PROB_INIT = PROB_ONE >>> 1;
/** Adaptation speed: each update moves 1/32 of the way toward the observed bit. */
const MOVE_BITS = 5;
const TOP = 1 << 24;
const UINT32_LIMIT = 0x1_0000_0000;

export function createProbs(count: number): Uint16Array {
  return new Uint16Array(count).fill(PROB_INIT);
}

export class RangeEncoder {
  private low = 0;
  private range = 0xffffffff;
  private cache = 0;
  private cacheSize = 1;
  private buffer: Uint8Array;
  private length = 0;

  constructor(expectedBytes: number) {
    this.buffer = new Uint8Array(Math.max(64, expectedBytes));
  }

  encodeBit(probs: Uint16Array, index: number, bit: number): void {
    const prob = probs[index]!;
    const bound = (this.range >>> PROB_BITS) * prob;
    if (bit === 0) {
      this.range = bound;
      probs[index] = prob + ((PROB_ONE - prob) >>> MOVE_BITS);
    } else {
      this.low += bound;
      this.range -= bound;
      probs[index] = prob - (prob >>> MOVE_BITS);
    }
    while (this.range < TOP) {
      this.range = (this.range << 8) >>> 0;
      this.shiftLow();
    }
  }

  /** Bits with a fixed 50% probability — for the near-random low bits of long distances. */
  encodeDirect(value: number, bitCount: number): void {
    for (let i = bitCount - 1; i >= 0; i--) {
      this.range >>>= 1;
      if ((value >>> i) & 1) this.low += this.range;
      while (this.range < TOP) {
        this.range = (this.range << 8) >>> 0;
        this.shiftLow();
      }
    }
  }

  /** Most-significant-bit-first binary tree of `bitCount` bits rooted at `probs[base + 1]`. */
  encodeTree(probs: Uint16Array, base: number, bitCount: number, value: number): void {
    let node = 1;
    for (let i = bitCount - 1; i >= 0; i--) {
      const bit = (value >>> i) & 1;
      this.encodeBit(probs, base + node, bit);
      node = (node << 1) | bit;
    }
  }

  /** Least-significant-bit-first tree — suits the low bits of a distance. */
  encodeReverseTree(probs: Uint16Array, base: number, bitCount: number, value: number): void {
    let node = 1;
    for (let i = 0; i < bitCount; i++) {
      const bit = (value >>> i) & 1;
      this.encodeBit(probs, base + node, bit);
      node = (node << 1) | bit;
    }
  }

  finish(): Uint8Array {
    for (let i = 0; i < 5; i++) this.shiftLow();
    return this.buffer.subarray(0, this.length);
  }

  /** Emits the top byte of `low`, holding back 0xFF runs until a possible carry is known. */
  private shiftLow(): void {
    const low = this.low;
    if (low < 0xff000000 || low >= UINT32_LIMIT) {
      const carry = low >= UINT32_LIMIT ? 1 : 0;
      let pending = this.cache;
      do {
        this.write((pending + carry) & 0xff);
        pending = 0xff;
      } while (--this.cacheSize !== 0);
      this.cache = (low >>> 24) & 0xff;
    }
    this.cacheSize++;
    this.low = (low & 0x00ffffff) * 256;
  }

  private write(byte: number): void {
    if (this.length === this.buffer.length) {
      const grown = new Uint8Array(this.buffer.length * 2);
      grown.set(this.buffer);
      this.buffer = grown;
    }
    this.buffer[this.length++] = byte;
  }
}

export class RangeDecoder {
  private range = 0xffffffff;
  private code = 0;
  private position: number;
  private readonly input: Uint8Array;

  constructor(input: Uint8Array) {
    this.input = input;
    this.position = 0;
    for (let i = 0; i < 5; i++) this.code = ((this.code << 8) | this.next()) >>> 0;
  }

  /** The encoder always starts with a zero byte; anything else is not our stream. */
  get validStart(): boolean {
    return this.input.length >= 5 && this.input[0] === 0;
  }

  /** True when the decoder needed bytes past the end — a sure sign of truncation. */
  get overran(): boolean {
    return this.position > this.input.length;
  }

  decodeBit(probs: Uint16Array, index: number): number {
    const prob = probs[index]!;
    const bound = (this.range >>> PROB_BITS) * prob;
    let bit: number;
    if (this.code < bound) {
      this.range = bound;
      probs[index] = prob + ((PROB_ONE - prob) >>> MOVE_BITS);
      bit = 0;
    } else {
      this.code -= bound;
      this.range -= bound;
      probs[index] = prob - (prob >>> MOVE_BITS);
      bit = 1;
    }
    while (this.range < TOP) {
      this.range = (this.range << 8) >>> 0;
      this.code = ((this.code << 8) | this.next()) >>> 0;
    }
    return bit;
  }

  decodeDirect(bitCount: number): number {
    let value = 0;
    for (let i = 0; i < bitCount; i++) {
      this.range >>>= 1;
      let bit = 0;
      if (this.code >= this.range) {
        this.code -= this.range;
        bit = 1;
      }
      value = value * 2 + bit;
      while (this.range < TOP) {
        this.range = (this.range << 8) >>> 0;
        this.code = ((this.code << 8) | this.next()) >>> 0;
      }
    }
    return value;
  }

  decodeTree(probs: Uint16Array, base: number, bitCount: number): number {
    let node = 1;
    for (let i = 0; i < bitCount; i++) node = (node << 1) | this.decodeBit(probs, base + node);
    return node - (1 << bitCount);
  }

  decodeReverseTree(probs: Uint16Array, base: number, bitCount: number): number {
    let node = 1;
    let value = 0;
    for (let i = 0; i < bitCount; i++) {
      const bit = this.decodeBit(probs, base + node);
      node = (node << 1) | bit;
      value |= bit << i;
    }
    return value;
  }

  private next(): number {
    // Past the end reads as zero; `overran` reports it so truncation is caught.
    const byte = this.position < this.input.length ? this.input[this.position]! : 0;
    this.position++;
    return byte;
  }
}
