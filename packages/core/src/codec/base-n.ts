import { MAX_CHUNK_BYTES, STRING_BUILD_SLICE } from '../constants/index.ts';
import type { DictionaryTable } from '../dictionary/dictionary.ts';
import { CompactorError } from '../errors/compactor-error.ts';
import { describeChar } from '../util/describe.ts';

/**
 * Bytes ↔ dictionary symbols — the "math formula" of the Compactor whitepaper.
 *
 * The bytes are cut into fixed chunks of k bytes. Each chunk is a number below 256^k, written in
 * base N (the dictionary size) by dividing it by N again and again: every remainder is one symbol,
 * the quotient carries on. Decoding multiplies back. Keeping every remainder is what makes this
 * lossless; it also means the output is as long as the information requires, never shorter.
 *
 * k is chosen per dictionary to waste as little as possible: for the 94-symbol default dictionary
 * 9 bytes become 11 symbols (99.9% efficient). A final partial chunk of j bytes uses the fewest
 * symbols that can hold it; since that count grows strictly with j, the decoder recovers j from
 * the length alone.
 */
export interface BaseNLayout {
  readonly radix: number;
  readonly chunkBytes: number;
  readonly chunkDigits: number;
  /** digitsForBytes[j] = symbols needed for a j-byte chunk (j = 0..chunkBytes). */
  readonly digitsForBytes: readonly number[];
  /** bytesForDigits[d] = chunk byte count written with d symbols, or -1 if none. */
  readonly bytesForDigits: readonly number[];
}

const layouts = new Map<number, BaseNLayout>();

export function getLayout(radix: number): BaseNLayout {
  let layout = layouts.get(radix);
  if (layout) return layout;
  if (!Number.isInteger(radix) || radix < 2 || radix > 256) {
    throw new RangeError(`radix must be an integer from 2 to 256, got ${radix}`);
  }

  const digitsFor = (bytes: number): number => {
    const limit = 1n << BigInt(8 * bytes);
    const base = BigInt(radix);
    let digits = 0;
    for (let power = 1n; power < limit; power *= base) digits++;
    return digits;
  };

  const digitsForAll = [0];
  for (let bytes = 1; bytes <= MAX_CHUNK_BYTES; bytes++) digitsForAll.push(digitsFor(bytes));

  let chunkBytes = 1;
  for (let bytes = 2; bytes <= MAX_CHUNK_BYTES; bytes++) {
    // Fewer symbols per byte wins; ties keep the smaller (cheaper) chunk.
    if (digitsForAll[bytes]! * chunkBytes < digitsForAll[chunkBytes]! * bytes) chunkBytes = bytes;
  }

  const digitsForBytes = digitsForAll.slice(0, chunkBytes + 1);
  const chunkDigits = digitsForBytes[chunkBytes]!;
  const bytesForDigits = new Array<number>(chunkDigits + 1).fill(-1);
  digitsForBytes.forEach((digits, bytes) => (bytesForDigits[digits] = bytes));

  layout = { radix, chunkBytes, chunkDigits, digitsForBytes, bytesForDigits };
  layouts.set(radix, layout);
  return layout;
}

/** Writes `bytes` as dictionary symbols. */
export function encodeBaseN(bytes: Uint8Array, table: DictionaryTable): string {
  const { codes } = table;
  const layout = getLayout(codes.length);
  const { radix, chunkBytes, chunkDigits, digitsForBytes } = layout;

  const fullChunks = Math.floor(bytes.length / chunkBytes);
  const tailBytes = bytes.length - fullChunks * chunkBytes;
  const out = new Uint16Array(fullChunks * chunkDigits + digitsForBytes[tailBytes]!);
  const scratch = new Uint8Array(chunkBytes);

  let o = 0;
  for (let start = 0; start < bytes.length; start += chunkBytes) {
    const size = Math.min(chunkBytes, bytes.length - start);
    const digits = digitsForBytes[size]!;
    const chunk = scratch.subarray(0, size);
    chunk.set(bytes.subarray(start, start + size));
    // Repeated division: each pass divides the chunk by `radix` in place; the remainder is the
    // next symbol, least significant first, so fill this chunk's slots from the right.
    for (let d = digits - 1; d >= 0; d--) {
      let remainder = 0;
      for (let i = 0; i < size; i++) {
        const value = remainder * 256 + chunk[i]!;
        const quotient = Math.floor(value / radix);
        chunk[i] = quotient;
        remainder = value - quotient * radix;
      }
      out[o + d] = codes[remainder]!;
    }
    o += digits;
  }
  return codesToString(out);
}

/**
 * Reads dictionary symbols back into bytes. `offset` is where the symbols start in `text` and only
 * shifts the positions reported in errors.
 */
export function decodeBaseN(text: string, table: DictionaryTable, offset = 0): Uint8Array {
  const { lookup, dictionary } = table;
  const layout = getLayout(dictionary.size);
  const { radix, chunkBytes, chunkDigits, bytesForDigits } = layout;

  const length = text.length - offset;
  const fullChunks = Math.floor(length / chunkDigits);
  const tailDigits = length - fullChunks * chunkDigits;
  const tailBytes = tailDigits === 0 ? 0 : (bytesForDigits[tailDigits] ?? -1);
  if (tailBytes < 0) {
    throw new CompactorError(
      'CORRUPT_DATA',
      `The compressed value has an impossible length (${text.length} characters), so part of ` +
        `it is missing or extra characters were added. Make sure the whole value was copied.`,
    );
  }

  const out = new Uint8Array(fullChunks * chunkBytes + tailBytes);
  let o = 0;
  for (let start = offset; start < text.length;) {
    const isTail = o + chunkBytes > out.length;
    const size = isTail ? tailBytes : chunkBytes;
    const digits = isTail ? tailDigits : chunkDigits;
    const chunk = out.subarray(o, o + size);
    for (let d = 0; d < digits; d++) {
      const position = start + d;
      const code = text.charCodeAt(position);
      const symbol = code < lookup.length ? lookup[code]! : -1;
      if (symbol < 0) throw invalidCharacter(text, position, table);
      // Multiply the chunk by `radix` and add the symbol, least significant byte first.
      let carry = symbol;
      for (let i = size - 1; i >= 0; i--) {
        const value = chunk[i]! * radix + carry;
        chunk[i] = value & 0xff;
        carry = value >>> 8;
      }
      if (carry !== 0) {
        throw new CompactorError(
          'CORRUPT_DATA',
          `The compressed value is damaged near character ${start + 1}: those characters ` +
            `don't form a valid value. Make sure it was copied exactly.`,
        );
      }
    }
    start += digits;
    o += size;
  }
  return out;
}

function invalidCharacter(text: string, position: number, table: DictionaryTable): CompactorError {
  const char = String.fromCodePoint(text.codePointAt(position) ?? 0);
  const { name } = table.dictionary;
  const whitespace = /\s/.test(char)
    ? ' Remove any spaces or line breaks that were added around or inside it.'
    : ' It may have been changed by an editor, an encoder (URL/HTML escaping) or a font.';
  return new CompactorError(
    'INVALID_CHARACTER',
    `Unexpected character ${describeChar(char)} at position ${position + 1}. This value uses ` +
      `the '${name}' dictionary, which doesn't contain that character.${whitespace}`,
  );
}

function codesToString(codes: Uint16Array): string {
  let result = '';
  for (let i = 0; i < codes.length; i += STRING_BUILD_SLICE) {
    result += String.fromCharCode(...codes.subarray(i, i + STRING_BUILD_SLICE));
  }
  return result;
}
