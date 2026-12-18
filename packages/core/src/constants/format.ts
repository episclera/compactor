/**
 * The Compactor container format. Every compressed value is self-describing: the decoder reads
 * everything it needs from the value itself, so `decompress()` takes no format options.
 *
 * Binary layout (what `compress(…, { output: 'bytes' })` returns):
 *
 *   byte 0      header: bits 7-4 format version, bit 3 has-checksum, bits 2-1 method, bit 0 kind
 *   varint      original length in bytes (unsigned LEB128)
 *   4 bytes     CRC-32 of the original bytes, big-endian (only when the checksum bit is set)
 *   …           payload (the original bytes when stored, the range-coded stream otherwise)
 *
 * Streamed layout (method BLOCKS, what `createCompressStream()` writes): the header byte alone,
 * then blocks of at most STREAM_BLOCK_BYTES original bytes each, then a zero varint:
 *
 *   varint      block original length (0 ends the stream)
 *   byte        block method (stored or LZ)
 *   varint      block payload length (LZ blocks only; a stored block's payload is its original)
 *   4 bytes     CRC-32 of the block's original bytes (only when the checksum bit is set)
 *   …           block payload
 *
 * Text layout (what `compress()` returns by default): one dictionary marker character followed by
 * the binary layout written in that dictionary's symbols (see `codec/base-n.ts`).
 *
 * Changing anything here changes the format: bump FORMAT_VERSION and keep reading the old one.
 */
export const FORMAT_VERSION = 1;

export const METHOD_STORED = 0;
export const METHOD_LZ = 1;
export const METHOD_BLOCKS = 2;

/** Original bytes per block in a streamed value — what bounds a stream's memory use. */
export const STREAM_BLOCK_BYTES = 8 * 1024 * 1024;

/**
 * The most output one byte of LZ payload can ever produce. Adaptive probabilities bottom out at
 * 31/2048, so a maximal 274-byte repeat costs at least ~0.26 bits: about 8,300 bytes per payload
 * byte, and ~8,200:1 is what long runs really reach. Twice that is a safe ceiling, which lets the
 * decoder reject a forged size before allocating memory for it.
 */
export const MAX_LZ_EXPANSION = 16384;
/** Fixed allowance on top of MAX_LZ_EXPANSION for very small payloads. */
export const LZ_EXPANSION_SLACK = 64 * 1024;

export const KIND_TEXT = 0;
export const KIND_BYTES = 1;

export const HEADER_CHECKSUM_FLAG = 0b1000;
export const CHECKSUM_BYTES = 4;

/** Longest varint the decoder accepts: 8 bytes covers every safe integer length. */
export const MAX_VARINT_BYTES = 8;
