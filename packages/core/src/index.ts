import { compress, decompress, inspect } from './circuit.ts';

export { compress, decompress, inspect };
export { createCompressStream, createDecompressStream } from './stream.ts';
export { DEFAULT_LEVEL, MAX_LEVEL, MIN_LEVEL } from './constants/index.ts';
export { DICTIONARIES, type Dictionary, type DictionaryName } from './dictionary/dictionary.ts';
export { CircuitError, isCircuitError, type CircuitErrorCode } from './errors/circuit-error.ts';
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

/** `import circuit from '@circuit/core'` — the same three functions on one object. */
const circuit = { compress, decompress, inspect } as const;
export default circuit;
