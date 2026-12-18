/**
 * The Circuit container format. Every compressed value is self-describing: the decoder reads
 * everything it needs from the value itself, so `decompress()` takes no format options.
 *
 * Binary layout (what `compress(…, { output: 'bytes' })` returns):
 *
 *   byte 0      header: bits 7-4 format version, bit 3 has-checksum, bits 2-1 method, bit 0 kind
 *   varint      original length in bytes (unsigned LEB128)
 *   4 bytes     CRC-32 of the original bytes, big-endian (only when the checksum bit is set)
 *   …           payload (the original bytes when stored, the range-coded stream otherwise)
 *
 * Text layout (what `compress()` returns by default): one dictionary marker character followed by
 * the binary layout written in that dictionary's symbols (see `codec/base-n.ts`).
 *
 * Changing anything here changes the format: bump FORMAT_VERSION and keep reading the old one.
 */
export const FORMAT_VERSION = 1;

export const METHOD_STORED = 0;
export const METHOD_LZ = 1;

export const KIND_TEXT = 0;
export const KIND_BYTES = 1;

export const HEADER_CHECKSUM_FLAG = 0b1000;
export const CHECKSUM_BYTES = 4;

/** Longest varint the decoder accepts: 8 bytes covers every safe integer length. */
export const MAX_VARINT_BYTES = 8;
