import { decodeBaseN, encodeBaseN } from './codec/base-n.ts';
import {
  DEFAULT_CHECKSUM,
  DEFAULT_LEVEL,
  KIND_BYTES,
  KIND_TEXT,
  METHOD_BLOCKS,
  METHOD_LZ,
} from './constants/index.ts';
import { originalSize, pack, readHeader, unpack } from './container/container.ts';
import {
  DEFAULT_DICTIONARY_NAME,
  DICTIONARIES,
  dictionaryForMarker,
  getDictionaryTable,
  resolveDictionary,
  type Dictionary,
} from './dictionary/dictionary.ts';
import { CompactorError } from './errors/compactor-error.ts';
import type {
  BytesOutputOptions,
  Compressed,
  CompressedBytes,
  CompressedInfo,
  CompressOptions,
  DecompressOptions,
  TextOutputOptions,
} from './options.ts';
import {
  assertOptionsObject,
  formatValue,
  resolveChecksum,
  resolveLevel,
  resolveMaxOutputBytes,
} from './options-validation.ts';
import { describeChar, describeType } from './util/describe.ts';
import { utf8Decode, utf8Encode } from './util/utf8.ts';

const COMPRESS_OPTIONS = ['level', 'dictionary', 'checksum', 'output'] as const;

/**
 * Compresses a string or bytes into a self-describing value: everything needed to restore it
 * (format, method, dictionary, original type, checksum) travels inside the value.
 *
 * @example
 * const packed = compress('tick tock tick tock tick tock tick tock tick tock tick tock'); // 'C8}nT)rh144B9lL(E@8U^0jp;x]#'
 * decompress(packed); // 'tick tock tick tock tick tock tick tock tick tock tick tock'
 */
export function compress(input: string, options?: TextOutputOptions): Compressed<string>;
export function compress(input: Uint8Array, options?: TextOutputOptions): Compressed<Uint8Array>;
export function compress(input: string, options: BytesOutputOptions): CompressedBytes<string>;
export function compress(
  input: Uint8Array,
  options: BytesOutputOptions,
): CompressedBytes<Uint8Array>;
export function compress(
  input: string | Uint8Array,
  options?: CompressOptions,
): Compressed | CompressedBytes;
export function compress(
  input: string | Uint8Array,
  options: CompressOptions = {},
): Compressed | CompressedBytes {
  const settings = resolveCompressOptions(options);
  let bytes: Uint8Array;
  let kind: typeof KIND_TEXT | typeof KIND_BYTES;
  if (typeof input === 'string') {
    bytes = utf8Encode(input);
    kind = KIND_TEXT;
  } else if (input instanceof Uint8Array) {
    bytes = input;
    kind = KIND_BYTES;
  } else {
    throw invalidInput(input);
  }

  const packed = pack(bytes, kind, settings);
  if (settings.output === 'bytes') return packed;
  const { dictionary } = settings;
  return dictionary.marker + encodeBaseN(packed, getDictionaryTable(dictionary));
}

/**
 * Restores the original value from anything `compress` returned. Returns a string when a string
 * was compressed and a Uint8Array when bytes were. Surrounding whitespace is ignored.
 *
 * @throws {CompactorError} with a `code` saying what's wrong when the value isn't a Compactor value,
 * is damaged, or was made by a newer version.
 */
export function decompress<T extends string | Uint8Array = string | Uint8Array>(
  compressed: Compressed<T> | CompressedBytes<T>,
  options: DecompressOptions = {},
): T {
  const maxOutputBytes = resolveMaxOutputBytes(options, 'decompress');
  const { kind, data } = unpack(toPacked(compressed, 'decompress'), maxOutputBytes);
  return (kind === KIND_TEXT ? utf8Decode(data) : data) as T;
}

/** Describes a compressed value without decompressing it. */
export function inspect(compressed: Compressed | CompressedBytes): CompressedInfo {
  const packed = toPacked(compressed, 'inspect');
  const header = readHeader(packed);
  const isText = typeof compressed === 'string';
  const compressedLength = isText ? compressed.trim().length : packed.length;
  const originalBytes = originalSize(packed);
  return {
    format: header.version,
    method:
      header.method === METHOD_BLOCKS ? 'stream' : header.method === METHOD_LZ ? 'lz' : 'stored',
    original: header.kind === KIND_TEXT ? 'text' : 'bytes',
    originalBytes,
    output: isText ? 'text' : 'bytes',
    dictionary: isText ? dictionaryOf(compressed.trim()).name : null,
    compressedLength,
    ratio: originalBytes === 0 ? Infinity : compressedLength / originalBytes,
    checksum: header.hasChecksum,
  };
}

/** The value's binary container, decoding the text form first. */
function toPacked(value: unknown, method: string): Uint8Array {
  if (value instanceof Uint8Array) return value;
  if (typeof value !== 'string') {
    throw new CompactorError(
      'NOT_COMPRESSED',
      `${method}() expects the string or Uint8Array returned by compress(), but received ` +
        `${describeType(value)}.`,
    );
  }
  const text = value.trim();
  const dictionary = dictionaryOf(text);
  return decodeBaseN(text, getDictionaryTable(dictionary), 1);
}

function dictionaryOf(text: string): Dictionary {
  if (text.length === 0) {
    throw new CompactorError('NOT_COMPRESSED', 'The compressed value is an empty string.');
  }
  const dictionary = dictionaryForMarker(text[0]!);
  if (dictionary) return dictionary;
  const markers = Object.values(DICTIONARIES)
    .map((d) => `'${d.marker}'`)
    .join(' or ');
  throw new CompactorError(
    'NOT_COMPRESSED',
    `This string is not a Compactor value: compressed values start with ${markers}, but this one ` +
      `starts with ${describeChar(String.fromCodePoint(text.codePointAt(0)!))}. Was it already ` +
      `decompressed, or was the beginning cut off?`,
  );
}

interface CompressSettings {
  readonly level: number;
  readonly checksum: boolean;
  readonly output: 'text' | 'bytes';
  readonly dictionary: Dictionary;
}

function resolveCompressOptions(options: CompressOptions): CompressSettings {
  assertOptionsObject(options, 'compress', COMPRESS_OPTIONS);
  const { level = DEFAULT_LEVEL, checksum = DEFAULT_CHECKSUM, output = 'text' } = options;

  if (output !== 'text' && output !== 'bytes') {
    throw new CompactorError(
      'INVALID_OPTION',
      `Option \`output\` must be 'text' or 'bytes', but received ${formatValue(output)}.`,
    );
  }
  if (output === 'bytes' && options.dictionary !== undefined) {
    throw new CompactorError(
      'INVALID_OPTION',
      `Option \`dictionary\` only applies to text output, but \`output\` is 'bytes'. Remove one ` +
        `of the two.`,
    );
  }
  const dictionary = resolveDictionary(options.dictionary ?? DEFAULT_DICTIONARY_NAME);
  return { level: resolveLevel(level), checksum: resolveChecksum(checksum), output, dictionary };
}

function invalidInput(input: unknown): CompactorError {
  const hint =
    input instanceof ArrayBuffer
      ? ' Wrap it first: compress(new Uint8Array(buffer)).'
      : ArrayBuffer.isView(input)
        ? ' Pass its bytes: compress(new Uint8Array(view.buffer, view.byteOffset, view.byteLength)).'
        : typeof input === 'object' && input !== null
          ? ' To compress an object, serialize it first: compress(JSON.stringify(value)).'
          : typeof input === 'number' || typeof input === 'boolean' || typeof input === 'bigint'
            ? ' Convert it to a string first: compress(String(value)).'
            : '';
  return new CompactorError(
    'INVALID_INPUT',
    `compress() expects a string or a Uint8Array, but received ${describeType(input)}.${hint}`,
  );
}
