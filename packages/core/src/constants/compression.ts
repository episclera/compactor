/** Every caller-overridable default and every fixed bound of the compression engine. */

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 9;
export const DEFAULT_LEVEL = 6;

export const DEFAULT_CHECKSUM = true;

/** Shortest and longest match the LZ stage emits. MAX_MATCH follows from the length coder. */
export const MIN_MATCH = 3;
export const LEN_LOW_SYMBOLS = 8;
export const LEN_MID_SYMBOLS = 8;
export const LEN_HIGH_SYMBOLS = 256;
export const MAX_MATCH = MIN_MATCH + LEN_LOW_SYMBOLS + LEN_MID_SYMBOLS + LEN_HIGH_SYMBOLS - 1;

/** A 3-byte match farther away than this costs more bits than three literals. */
export const MAX_MIN_MATCH_DISTANCE = 1 << 12;

/** Size of the match finder's hash table (2^HASH_BITS heads). */
export const HASH_BITS = 16;

export interface LevelPreset {
  /** How many earlier candidates the match finder inspects per position. */
  readonly maxChain: number;
  /** A match at least this long is taken immediately without searching further. */
  readonly niceLength: number;
  /** Defer a match by one byte when the next position has a longer one. */
  readonly lazy: boolean;
  /** log2 of the sliding window — how far back a match may reach. */
  readonly windowBits: number;
}

/** Index `level - 1`. Higher levels search harder and look further back, trading speed for size. */
export const LEVEL_PRESETS: readonly LevelPreset[] = [
  { maxChain: 4, niceLength: 32, lazy: false, windowBits: 20 },
  { maxChain: 8, niceLength: 48, lazy: false, windowBits: 21 },
  { maxChain: 16, niceLength: 64, lazy: false, windowBits: 22 },
  { maxChain: 16, niceLength: 64, lazy: true, windowBits: 22 },
  { maxChain: 32, niceLength: 128, lazy: true, windowBits: 22 },
  { maxChain: 64, niceLength: 128, lazy: true, windowBits: 23 },
  { maxChain: 128, niceLength: 192, lazy: true, windowBits: 23 },
  { maxChain: 256, niceLength: MAX_MATCH, lazy: true, windowBits: 24 },
  { maxChain: 512, niceLength: MAX_MATCH, lazy: true, windowBits: 24 },
];
