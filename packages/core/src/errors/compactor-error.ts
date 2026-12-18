/**
 * What went wrong, as a stable machine-readable code. The message is for humans and may change
 * between versions; branch on `code`.
 */
export type CompactorErrorCode =
  /** `compress()` got something it can't compress (not a string or Uint8Array, or a broken string). */
  | 'INVALID_INPUT'
  /** An option has the wrong type or is out of range. */
  | 'INVALID_OPTION'
  /** The value isn't a Compactor value: wrong type, empty, or an unknown first character/byte. */
  | 'NOT_COMPRESSED'
  /** The value was made by a newer version of Compactor than the one installed. */
  | 'UNSUPPORTED_FORMAT'
  /** The text contains a character that isn't in its dictionary. */
  | 'INVALID_CHARACTER'
  /** The value is truncated or damaged and can't be decoded. */
  | 'CORRUPT_DATA'
  /** The value decoded, but the result doesn't match the checksum stored in it. */
  | 'CHECKSUM_MISMATCH'
  /** The value would decompress to more bytes than `maxOutputBytes` allows. */
  | 'OUTPUT_TOO_LARGE';

/** The only error type Compactor throws. */
export class CompactorError extends Error {
  readonly code: CompactorErrorCode;

  constructor(code: CompactorErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'CompactorError';
    this.code = code;
  }
}

/** Is `error` a CompactorError (optionally with a given code)? Works across package copies. */
export function isCompactorError(
  error: unknown,
  code?: CompactorErrorCode,
): error is CompactorError {
  if (!(error instanceof Error) || error.name !== 'CompactorError') return false;
  const actual = (error as { code?: unknown }).code;
  return typeof actual === 'string' && (code === undefined || actual === code);
}
