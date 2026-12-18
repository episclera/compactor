import { HASH_BITS, MAX_MATCH, MIN_MATCH, type LevelPreset } from '../constants/index.ts';

/**
 * Hash-chain match finder: for each position, finds the longest earlier occurrence of the bytes
 * that follow it within the sliding window. `head` maps a 3-byte hash to the newest position with
 * that hash; `chain` links each position to the previous one with the same hash.
 */
export class MatchFinder {
  /** Result of the last `find`: 0 when no match of at least MIN_MATCH bytes exists. */
  length = 0;
  distance = 0;

  private readonly data: Uint8Array;
  private readonly head: Int32Array;
  private readonly chain: Int32Array;
  private readonly windowSize: number;
  private readonly mask: number;
  private readonly maxChain: number;
  private readonly niceLength: number;

  constructor(data: Uint8Array, preset: LevelPreset) {
    this.data = data;
    // No point allocating a window larger than the input.
    let windowSize = 1 << preset.windowBits;
    while (windowSize > 1024 && windowSize >>> 1 >= data.length) windowSize >>>= 1;
    this.windowSize = windowSize;
    this.mask = windowSize - 1;
    this.head = new Int32Array(1 << HASH_BITS).fill(-1);
    this.chain = new Int32Array(windowSize);
    this.maxChain = preset.maxChain;
    this.niceLength = preset.niceLength;
  }

  /** Records `position` so later positions can match it. Needs MIN_MATCH bytes available. */
  insert(position: number): void {
    const hash = this.hash(position);
    this.chain[position & this.mask] = this.head[hash]!;
    this.head[hash] = position;
  }

  /** Searches for the longest match at `position` (which must not be inserted yet). */
  find(position: number): void {
    const { data, chain, mask, windowSize, niceLength } = this;
    const limit = Math.min(MAX_MATCH, data.length - position);
    let bestLength = 0;
    let bestDistance = 0;
    let candidate = this.head[this.hash(position)]!;
    let remaining = this.maxChain;

    while (candidate >= 0 && remaining-- > 0) {
      const distance = position - candidate;
      if (distance <= 0 || distance >= windowSize) break;
      // Cheap reject: a longer match must also agree at the current best length.
      if (data[candidate + bestLength] === data[position + bestLength]) {
        let length = 0;
        while (length < limit && data[candidate + length] === data[position + length]) length++;
        // Candidates come nearest first, so a later one is farther away and its distance costs
        // more bits: one extra byte of length is only worth it if it isn't much farther.
        if (length > bestLength && (length > bestLength + 1 || distance <= bestDistance * 32)) {
          bestLength = length;
          bestDistance = distance;
          if (length >= niceLength || length === limit) break;
        }
      }
      candidate = chain[candidate & mask]!;
    }

    if (bestLength >= MIN_MATCH) {
      this.length = bestLength;
      this.distance = bestDistance;
    } else {
      this.length = 0;
      this.distance = 0;
    }
  }

  private hash(position: number): number {
    const { data } = this;
    const key = (data[position]! << 16) | (data[position + 1]! << 8) | data[position + 2]!;
    return Math.imul(key, 0x9e3779b1) >>> (32 - HASH_BITS);
  }
}
