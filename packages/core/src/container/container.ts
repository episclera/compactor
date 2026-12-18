import {
  CHECKSUM_BYTES,
  FORMAT_VERSION,
  HEADER_CHECKSUM_FLAG,
  KIND_BYTES,
  KIND_TEXT,
  LEVEL_PRESETS,
  LZ_EXPANSION_SLACK,
  MAX_LZ_EXPANSION,
  METHOD_BLOCKS,
  METHOD_LZ,
  METHOD_STORED,
  STREAM_BLOCK_BYTES,
} from '../constants/index.ts';
import { lzCompress } from '../engine/lz-encoder.ts';
import { lzDecompress } from '../engine/lz-decoder.ts';
import { CompactorError } from '../errors/compactor-error.ts';
import { formatBytes } from '../util/describe.ts';
import { crc32 } from './crc32.ts';
import { readVarint, varintSize, writeVarint } from './varint.ts';

/** See `constants/format.ts` for the byte layouts. */

export type Kind = typeof KIND_TEXT | typeof KIND_BYTES;
export type BlockMethod = typeof METHOD_STORED | typeof METHOD_LZ;
export type Method = BlockMethod | typeof METHOD_BLOCKS;

export interface PackOptions {
  readonly level: number;
  readonly checksum: boolean;
}

/** What the first byte of every value says. */
export interface Preamble {
  readonly version: number;
  readonly method: Method;
  readonly kind: Kind;
  readonly hasChecksum: boolean;
}

export interface ContainerHeader extends Preamble {
  /** Original size, or undefined for a streamed value (its blocks carry their own sizes). */
  readonly originalLength: number | undefined;
  /** The stored CRC-32 of a single-shot value, or undefined. */
  readonly checksum: number | undefined;
  /** Where the payload (or the first block) starts. */
  readonly payloadOffset: number;
}

export interface BlockHeader {
  /** 0 marks the end of a streamed value. */
  readonly originalLength: number;
  readonly method: BlockMethod;
  readonly payloadLength: number;
  readonly checksum: number | undefined;
  /** Bytes taken by this block header. */
  readonly size: number;
}

export function preambleByte(kind: Kind, method: Method, checksum: boolean): number {
  return (FORMAT_VERSION << 4) | (checksum ? HEADER_CHECKSUM_FLAG : 0) | (method << 1) | kind;
}

/** Compresses one block of data, falling back to storing it when compression doesn't help. */
export function encodeBlock(
  data: Uint8Array,
  level: number,
): { method: BlockMethod; payload: Uint8Array } {
  if (data.length > 0) {
    const compressed = lzCompress(data, LEVEL_PRESETS[level - 1]!);
    if (compressed.length < data.length) return { method: METHOD_LZ, payload: compressed };
  }
  return { method: METHOD_STORED, payload: data };
}

/**
 * Wraps `data` in a single-shot container. Incompressible input is stored as-is, so the worst case
 * is the original plus the header (2-14 bytes).
 */
export function pack(data: Uint8Array, kind: Kind, options: PackOptions): Uint8Array {
  const { method, payload } = encodeBlock(data, options.level);
  const checksumBytes = options.checksum ? CHECKSUM_BYTES : 0;
  const headerSize = 1 + varintSize(data.length) + checksumBytes;
  const out = new Uint8Array(headerSize + payload.length);
  out[0] = preambleByte(kind, method, options.checksum);
  let offset = writeVarint(out, 1, data.length);
  if (options.checksum) {
    new DataView(out.buffer, out.byteOffset).setUint32(offset, crc32(data));
    offset += CHECKSUM_BYTES;
  }
  out.set(payload, offset);
  return out;
}

/** One block of a streamed value, header included. */
export function packBlock(data: Uint8Array, level: number, checksum: boolean): Uint8Array {
  const { method, payload } = encodeBlock(data, level);
  const size =
    varintSize(data.length) +
    1 +
    (method === METHOD_LZ ? varintSize(payload.length) : 0) +
    (checksum ? CHECKSUM_BYTES : 0);
  const out = new Uint8Array(size + payload.length);
  let offset = writeVarint(out, 0, data.length);
  out[offset++] = method;
  if (method === METHOD_LZ) offset = writeVarint(out, offset, payload.length);
  if (checksum) {
    new DataView(out.buffer, out.byteOffset).setUint32(offset, crc32(data));
    offset += CHECKSUM_BYTES;
  }
  out.set(payload, offset);
  return out;
}

/** The end marker of a streamed value. */
export const END_OF_BLOCKS = new Uint8Array([0]);

export function readPreamble(bytes: Uint8Array): Preamble {
  if (bytes.length === 0) {
    throw new CompactorError('NOT_COMPRESSED', 'The compressed value is empty.');
  }
  const first = bytes[0]!;
  const version = first >>> 4;
  if (version === 0) {
    throw new CompactorError(
      'NOT_COMPRESSED',
      `This is not a Compactor value (it doesn't start with a Compactor header), or its beginning ` +
        `is damaged.`,
    );
  }
  if (version > FORMAT_VERSION) {
    throw new CompactorError(
      'UNSUPPORTED_FORMAT',
      `This value says it was made by a newer version of Compactor (format ${version}; this ` +
        `version reads up to format ${FORMAT_VERSION}). Upgrade @compactor/core to decompress it. ` +
        `If it was made by this same version, the value is damaged or incomplete instead.`,
    );
  }
  const method = (first >>> 1) & 0b11;
  if (method !== METHOD_STORED && method !== METHOD_LZ && method !== METHOD_BLOCKS) {
    throw new CompactorError(
      'UNSUPPORTED_FORMAT',
      `This value uses compression method ${method}, which this version of Compactor doesn't ` +
        `know. It was made by a newer version, or it is damaged.`,
    );
  }
  return {
    version,
    method,
    kind: (first & 1) as Kind,
    hasChecksum: (first & HEADER_CHECKSUM_FLAG) !== 0,
  };
}

export function readHeader(bytes: Uint8Array): ContainerHeader {
  const preamble = readPreamble(bytes);
  if (preamble.method === METHOD_BLOCKS) {
    return { ...preamble, originalLength: undefined, checksum: undefined, payloadOffset: 1 };
  }
  const length = readVarint(bytes, 1);
  if (!length) throw truncated();
  const originalLength = length[0];
  let offset = length[1];
  let checksum: number | undefined;
  if (preamble.hasChecksum) {
    if (offset + CHECKSUM_BYTES > bytes.length) throw truncated();
    checksum = new DataView(bytes.buffer, bytes.byteOffset).getUint32(offset);
    offset += CHECKSUM_BYTES;
  }
  return { ...preamble, originalLength, checksum, payloadOffset: offset };
}

/**
 * Reads the block header at `offset`. Returns undefined when `bytes` ends before the header does
 * (a stream needs more input; a whole value is truncated).
 */
export function readBlockHeader(
  bytes: Uint8Array,
  offset: number,
  hasChecksum: boolean,
): BlockHeader | undefined {
  const start = offset;
  const length = readVarint(bytes, offset);
  if (!length) return bytes.length - offset >= 8 ? throwDamaged() : undefined;
  const [originalLength, afterLength] = length;
  offset = afterLength;
  if (originalLength === 0) {
    return {
      originalLength,
      method: METHOD_STORED,
      payloadLength: 0,
      checksum: undefined,
      size: offset - start,
    };
  }
  if (offset >= bytes.length) return undefined;
  const method = bytes[offset++]!;
  if (method !== METHOD_STORED && method !== METHOD_LZ) throwDamaged();
  // The encoder never writes a block larger than STREAM_BLOCK_BYTES, and only compresses a block
  // when that makes it smaller. Enforcing both bounds what a forged stream can make us buffer.
  if (originalLength > STREAM_BLOCK_BYTES) throwDamaged();
  let payloadLength = originalLength;
  if (method === METHOD_LZ) {
    const payload = readVarint(bytes, offset);
    if (!payload) return bytes.length - offset >= 8 ? throwDamaged() : undefined;
    [payloadLength, offset] = payload;
    if (payloadLength >= originalLength) throwDamaged();
  }
  let checksum: number | undefined;
  if (hasChecksum) {
    if (offset + CHECKSUM_BYTES > bytes.length) return undefined;
    checksum = new DataView(bytes.buffer, bytes.byteOffset).getUint32(offset);
    offset += CHECKSUM_BYTES;
  }
  return {
    originalLength,
    method: method as BlockMethod,
    payloadLength,
    checksum,
    size: offset - start,
  };
}

/** Restores one block (or a single-shot payload) and verifies its checksum. */
export function decodeBlock(
  method: BlockMethod,
  payload: Uint8Array,
  originalLength: number,
  checksum: number | undefined,
): Uint8Array {
  let data: Uint8Array;
  if (method === METHOD_STORED) {
    if (payload.length !== originalLength) throw truncated();
    data = payload.slice();
  } else {
    // A forged header can claim any size; refuse one the payload could never produce before
    // allocating memory for it.
    if (originalLength > payload.length * MAX_LZ_EXPANSION + LZ_EXPANSION_SLACK) {
      throw new CompactorError(
        'CORRUPT_DATA',
        `The compressed value claims to restore to ${formatBytes(originalLength)}, which its ` +
          `${formatBytes(payload.length)} of data could never hold, so it is damaged or forged.`,
      );
    }
    data = lzDecompress(payload, originalLength);
  }
  if (checksum !== undefined && crc32(data) !== checksum) {
    throw new CompactorError(
      'CHECKSUM_MISMATCH',
      `The value decompressed, but the result doesn't match the checksum stored in it, so the ` +
        `value was altered or damaged. Make sure it was copied exactly.`,
    );
  }
  return data;
}

export interface UnpackResult {
  readonly kind: Kind;
  readonly data: Uint8Array;
}

export function unpack(bytes: Uint8Array, maxOutputBytes: number): UnpackResult {
  const header = readHeader(bytes);
  const { originalLength, payloadOffset } = header;

  if (originalLength === undefined) {
    const blocks: Uint8Array[] = [];
    let total = 0;
    let offset = payloadOffset;
    for (;;) {
      const block = readBlockHeader(bytes, offset, header.hasChecksum);
      if (!block) throw truncated();
      offset += block.size;
      if (block.originalLength === 0) break;
      total += block.originalLength;
      assertWithinLimit(total, maxOutputBytes);
      const end =
        offset + (block.method === METHOD_LZ ? block.payloadLength : block.originalLength);
      if (end > bytes.length) throw truncated();
      blocks.push(
        decodeBlock(
          block.method,
          bytes.subarray(offset, end),
          block.originalLength,
          block.checksum,
        ),
      );
      offset = end;
    }
    if (offset !== bytes.length) throw trailingData();
    return { kind: header.kind, data: concat(blocks, total) };
  }

  assertWithinLimit(originalLength, maxOutputBytes);
  const data = decodeBlock(
    header.method as BlockMethod,
    bytes.subarray(payloadOffset),
    originalLength,
    header.checksum,
  );
  return { kind: header.kind, data };
}

/** Total original size of a value, reading only headers (streamed values: every block header). */
export function originalSize(bytes: Uint8Array): number {
  const header = readHeader(bytes);
  if (header.originalLength !== undefined) return header.originalLength;
  let total = 0;
  let offset = header.payloadOffset;
  for (;;) {
    const block = readBlockHeader(bytes, offset, header.hasChecksum);
    if (!block) throw truncated();
    offset += block.size;
    if (block.originalLength === 0) return total;
    total += block.originalLength;
    offset += block.method === METHOD_LZ ? block.payloadLength : block.originalLength;
  }
}

export function assertWithinLimit(total: number, maxOutputBytes: number): void {
  if (total > maxOutputBytes) {
    throw new CompactorError(
      'OUTPUT_TOO_LARGE',
      `This value would decompress to ${formatBytes(total)}, ` +
        `more than the ${formatBytes(maxOutputBytes)} allowed by \`maxOutputBytes\`. Raise the ` +
        `limit if you trust the source of this value.`,
    );
  }
}

export function concat(chunks: readonly Uint8Array[], total: number): Uint8Array {
  if (chunks.length === 1) return chunks[0]!;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

export function truncated(): CompactorError {
  return new CompactorError(
    'CORRUPT_DATA',
    'The compressed value is incomplete: it ends before all of its data. Make sure the whole ' +
      'value was copied, with nothing cut off.',
  );
}

export function trailingData(): CompactorError {
  return new CompactorError(
    'CORRUPT_DATA',
    'The compressed value has extra data after its end. Two values may have been joined ' +
      'together, or something was appended to it.',
  );
}

function throwDamaged(): never {
  throw new CompactorError(
    'CORRUPT_DATA',
    'The compressed value is damaged: one of its block headers is invalid. Make sure it was ' +
      'copied exactly.',
  );
}
