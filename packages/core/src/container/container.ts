import {
  CHECKSUM_BYTES,
  FORMAT_VERSION,
  HEADER_CHECKSUM_FLAG,
  KIND_BYTES,
  KIND_TEXT,
  LEVEL_PRESETS,
  METHOD_LZ,
  METHOD_STORED,
} from '../constants/index.ts';
import { lzCompress } from '../engine/lz-encoder.ts';
import { lzDecompress } from '../engine/lz-decoder.ts';
import { CircuitError } from '../errors/circuit-error.ts';
import { formatBytes } from '../util/describe.ts';
import { crc32 } from './crc32.ts';
import { readVarint, varintSize, writeVarint } from './varint.ts';

/** See `constants/format.ts` for the byte layout. */

export type Kind = typeof KIND_TEXT | typeof KIND_BYTES;
export type Method = typeof METHOD_STORED | typeof METHOD_LZ;

export interface PackOptions {
  readonly level: number;
  readonly checksum: boolean;
}

export interface ContainerHeader {
  readonly version: number;
  readonly method: Method;
  readonly kind: Kind;
  readonly originalLength: number;
  /** The stored CRC-32, or undefined when the value carries no checksum. */
  readonly checksum: number | undefined;
  /** Where the payload starts. */
  readonly payloadOffset: number;
}

/**
 * Wraps `data` in a container. The LZ stage is used only when it actually saves space; otherwise
 * the bytes are stored as-is, so incompressible input grows by the header alone (2-14 bytes).
 */
export function pack(data: Uint8Array, kind: Kind, options: PackOptions): Uint8Array {
  let method: Method = METHOD_STORED;
  let payload = data;
  if (data.length > 0) {
    const compressed = lzCompress(data, LEVEL_PRESETS[options.level - 1]!);
    if (compressed.length < data.length) {
      method = METHOD_LZ;
      payload = compressed;
    }
  }

  const checksumBytes = options.checksum ? CHECKSUM_BYTES : 0;
  const headerSize = 1 + varintSize(data.length) + checksumBytes;
  const out = new Uint8Array(headerSize + payload.length);
  out[0] =
    (FORMAT_VERSION << 4) | (options.checksum ? HEADER_CHECKSUM_FLAG : 0) | (method << 1) | kind;
  let offset = writeVarint(out, 1, data.length);
  if (options.checksum) {
    new DataView(out.buffer, out.byteOffset).setUint32(offset, crc32(data));
    offset += CHECKSUM_BYTES;
  }
  out.set(payload, offset);
  return out;
}

export function readHeader(bytes: Uint8Array): ContainerHeader {
  if (bytes.length === 0) {
    throw new CircuitError('NOT_COMPRESSED', 'The compressed value is empty.');
  }
  const first = bytes[0]!;
  const version = first >>> 4;
  if (version === 0) {
    throw new CircuitError(
      'NOT_COMPRESSED',
      `These bytes were not produced by Circuit: they don't start with a Circuit header.`,
    );
  }
  if (version > FORMAT_VERSION) {
    throw new CircuitError(
      'UNSUPPORTED_FORMAT',
      `This value was made by a newer version of Circuit (format ${version}; this version reads ` +
        `up to format ${FORMAT_VERSION}). Upgrade @circuit/core to decompress it.`,
    );
  }
  const method = (first >>> 1) & 0b11;
  if (method !== METHOD_STORED && method !== METHOD_LZ) {
    throw new CircuitError(
      'UNSUPPORTED_FORMAT',
      `This value uses compression method ${method}, which this version of Circuit doesn't ` +
        `know. It was made by a newer version, or it is damaged.`,
    );
  }
  const kind = (first & 1) as Kind;

  const length = readVarint(bytes, 1);
  if (!length) throw truncated();
  let [originalLength, offset] = length;

  let checksum: number | undefined;
  if (first & HEADER_CHECKSUM_FLAG) {
    if (offset + CHECKSUM_BYTES > bytes.length) throw truncated();
    checksum = new DataView(bytes.buffer, bytes.byteOffset).getUint32(offset);
    offset += CHECKSUM_BYTES;
  }
  return { version, method, kind, originalLength, checksum, payloadOffset: offset };
}

export interface UnpackResult {
  readonly kind: Kind;
  readonly data: Uint8Array;
}

export function unpack(bytes: Uint8Array, maxOutputBytes: number): UnpackResult {
  const header = readHeader(bytes);
  const { originalLength, payloadOffset } = header;
  if (originalLength > maxOutputBytes) {
    throw new CircuitError(
      'OUTPUT_TOO_LARGE',
      `This value would decompress to ${formatBytes(originalLength)}, more than the ` +
        `${formatBytes(maxOutputBytes)} allowed by \`maxOutputBytes\`. Raise the limit if you ` +
        `trust the source of this value.`,
    );
  }

  const payload = bytes.subarray(payloadOffset);
  let data: Uint8Array;
  if (header.method === METHOD_STORED) {
    if (payload.length !== originalLength) throw truncated();
    data = payload.slice();
  } else {
    data = lzDecompress(payload, originalLength);
  }

  if (header.checksum !== undefined && crc32(data) !== header.checksum) {
    throw new CircuitError(
      'CHECKSUM_MISMATCH',
      `The value decompressed, but the result doesn't match the checksum stored in it, so the ` +
        `value was altered or damaged. Make sure it was copied exactly.`,
    );
  }
  return { kind: header.kind, data };
}

function truncated(): CircuitError {
  return new CircuitError(
    'CORRUPT_DATA',
    'The compressed value is incomplete: it ends before all of its data. Make sure the whole ' +
      'value was copied, with nothing cut off.',
  );
}
