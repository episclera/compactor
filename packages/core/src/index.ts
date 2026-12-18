import { compress, decompress, inspect } from './compactor.ts';

export { compress, decompress, inspect };
export { createCompressStream, createDecompressStream } from './stream.ts';
export { DEFAULT_LEVEL, MAX_LEVEL, MIN_LEVEL } from './constants/index.ts';
export { DICTIONARIES, type Dictionary, type DictionaryName } from './dictionary/dictionary.ts';
export {
  CompactorError,
  isCompactorError,
  type CompactorErrorCode,
} from './errors/compactor-error.ts';
export type {
  BytesOutputOptions,
  Compressed,
  CompressedBytes,
  CompressedInfo,
  CompressionLevel,
  CompressOptions,
  DecompressOptions,
  StreamCompressOptions,
  TextOutputOptions,
} from './options.ts';

/** `import compactor from '@compactor/core'` — the same three functions on one object. */
const compactor = { compress, decompress, inspect } as const;
export default compactor;
