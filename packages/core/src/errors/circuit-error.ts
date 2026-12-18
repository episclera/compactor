/**
 * What went wrong, as a stable machine-readable code. The message is for humans and may change
 * between versions; branch on `code`.
 */
export type CircuitErrorCode =
  /** `compress()` got something it can't compress (not a string or Uint8Array, or a broken string). */
  | 'INVALID_INPUT'
  /** An option has the wrong type or is out of range. */
  | 'INVALID_OPTION'
  /** The value isn't a Circuit value: wrong type, empty, or an unknown first character/byte. */
  | 'NOT_COMPRESSED'
  /** The value was made by a newer version of Circuit than the one installed. */
  | 'UNSUPPORTED_FORMAT'
  /** The text contains a character that isn't in its dictionary. */
  | 'INVALID_CHARACTER'
  /** The value is truncated or damaged and can't be decoded. */
  | 'CORRUPT_DATA'
  /** The value decoded, but the result doesn't match the checksum stored in it. */
  | 'CHECKSUM_MISMATCH'
  /** The value would decompress to more bytes than `maxOutputBytes` allows. */
  | 'OUTPUT_TOO_LARGE';

/** The only error type Circuit throws. */
export class CircuitError extends Error {
  readonly code: CircuitErrorCode;

  constructor(code: CircuitErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'CircuitError';
    this.code = code;
  }
}

/** Is `error` a CircuitError (optionally with a given code)? Works across package copies. */
export function isCircuitError(error: unknown, code?: CircuitErrorCode): error is CircuitError {
  if (!(error instanceof Error) || error.name !== 'CircuitError') return false;
  const actual = (error as { code?: unknown }).code;
  return typeof actual === 'string' && (code === undefined || actual === code);
}
