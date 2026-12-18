import type { DictionaryName } from './dictionary/dictionary.ts';

export type CompressionLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface CompressOptions {
  /**
   * 1 (fastest) to 9 (smallest). Default 6. Only affects compression; `decompress` doesn't need
   * to know it.
   */
  readonly level?: CompressionLevel;
  /**
   * Which symbols the text output is written in. `'default'` (94 symbols: letters, digits and
   * ASCII punctuation) or `'url-safe'` (66 symbols, nothing to escape in a URL; ~9% longer).
   * Recorded in the value itself. Only for text output.
   */
  readonly dictionary?: DictionaryName;
  /**
   * Store a CRC-32 of the original so damage is detected on decompress. Default `true`;
   * `false` saves 4 bytes (5 characters).
   */
  readonly checksum?: boolean;
  /**
   * `'text'` (default): a string of dictionary symbols, safe to paste, store or send anywhere text
   * goes. `'bytes'`: a Uint8Array, ~18% smaller than text, for files and binary storage.
   */
  readonly output?: 'text' | 'bytes';
}

export interface TextOutputOptions extends CompressOptions {
  readonly output?: 'text';
}

export interface BytesOutputOptions extends Omit<CompressOptions, 'dictionary'> {
  readonly output: 'bytes';
}

/** Options of `createCompressStream()`. Streams always produce binary output. */
export interface StreamCompressOptions {
  /** 1 (fastest) to 9 (smallest). Default 6. */
  readonly level?: CompressionLevel;
  /** Store a CRC-32 per block so damage is detected. Default `true`. */
  readonly checksum?: boolean;
}

export interface DecompressOptions {
  /**
   * Refuse values that would decompress to more than this many bytes (checked before any work is
   * done). Use it when decompressing values from an untrusted source. Default: no limit.
   */
  readonly maxOutputBytes?: number;
}

declare const original: unique symbol;

/**
 * A compressed text value. It is a plain `string` at runtime; the type parameter only remembers
 * whether the original was a string or bytes, so `decompress` returns the matching type.
 */
export type Compressed<T extends string | Uint8Array = string | Uint8Array> = string & {
  readonly [original]?: T;
};

/** A compressed binary value (`output: 'bytes'`) — a plain Uint8Array at runtime. */
export type CompressedBytes<T extends string | Uint8Array = string | Uint8Array> = Uint8Array & {
  readonly [original]?: T;
};

/** What `inspect` reports about a compressed value. */
export interface CompressedInfo {
  /** Container format version. */
  readonly format: number;
  /**
   * `'lz'` when compressed, `'stored'` when compressing wouldn't have saved space, `'stream'` when
   * written by `createCompressStream()` (compressed in blocks).
   */
  readonly method: 'lz' | 'stored' | 'stream';
  /** What `decompress` returns: the original was a string or bytes. */
  readonly original: 'text' | 'bytes';
  /** Size of the original in bytes (UTF-8 for text). */
  readonly originalBytes: number;
  /** How the inspected value is written. */
  readonly output: 'text' | 'bytes';
  /** Dictionary of a text value; `null` for bytes. */
  readonly dictionary: DictionaryName | null;
  /** Length of the inspected value: characters for text, bytes for bytes. */
  readonly compressedLength: number;
  /** compressedLength / originalBytes — below 1 means it got smaller. */
  readonly ratio: number;
  /** Whether a CRC-32 is stored. */
  readonly checksum: boolean;
}
