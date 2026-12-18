import { LEN_LOW_SYMBOLS, LEN_MID_SYMBOLS, MIN_MATCH } from '../constants/index.ts';
import { CompactorError } from '../errors/compactor-error.ts';
import {
  ALIGN_BITS,
  END_POS_MODEL_INDEX,
  LEN_HIGH_BITS,
  LEN_LOW_BITS,
  LEN_MID_BITS,
  LEN_TO_POS_STATES,
  POS_SLOT_BITS,
  STATE_LITERAL,
  STATE_MATCH,
  STATE_REP,
  literalBase,
  slotBase,
  slotExtraBits,
  specPosBase,
  type LengthModel,
  Model,
} from './model.ts';
import { RangeDecoder } from './range-coder.ts';

/** Inverse of `lzCompress`: rebuilds exactly `outputLength` bytes from the range-coded stream. */
export function lzDecompress(payload: Uint8Array, outputLength: number): Uint8Array {
  const rc = new RangeDecoder(payload);
  if (!rc.validStart) throw damaged();

  const model = new Model();
  let out: Uint8Array;
  try {
    out = new Uint8Array(outputLength);
  } catch (cause) {
    throw new CompactorError(
      'OUTPUT_TOO_LARGE',
      'This value restores to more data than fits in memory here. Decompress it as a stream with ' +
        'createDecompressStream(), or on a machine with more memory.',
      { cause },
    );
  }
  let state = STATE_LITERAL;
  let rep0 = 0;
  let position = 0;

  while (position < outputLength) {
    if (rc.decodeBit(model.isMatch, state) === 0) {
      const base = literalBase(position > 0 ? out[position - 1]! : 0);
      out[position] =
        state === STATE_LITERAL
          ? rc.decodeTree(model.literal, base, 8)
          : matchedLiteral(rc, model.literal, base, out[position - rep0]!);
      position++;
      state = STATE_LITERAL;
      continue;
    }

    let length: number;
    if (rc.decodeBit(model.isRep, state) === 1) {
      if (rep0 === 0) throw damaged();
      length = decodeLength(rc, model.repLength) + MIN_MATCH;
      state = STATE_REP;
    } else {
      length = decodeLength(rc, model.matchLength) + MIN_MATCH;
      const lengthState = Math.min(length - MIN_MATCH, LEN_TO_POS_STATES - 1);
      rep0 = decodeDistance(rc, model, lengthState) + 1;
      state = STATE_MATCH;
    }

    if (rep0 > position || length > outputLength - position) throw damaged();
    if (rep0 >= length) {
      out.copyWithin(position, position - rep0, position - rep0 + length);
      position += length;
    } else {
      // Overlapping copy (a run): byte by byte so each byte can read the one just written.
      for (const stop = position + length; position < stop; position++) {
        out[position] = out[position - rep0]!;
      }
    }
  }

  if (rc.overran) throw damaged();
  return out;
}

function matchedLiteral(
  rc: RangeDecoder,
  probs: Uint16Array,
  base: number,
  matchByte: number,
): number {
  let offset = 0x100;
  let node = 1;
  while (node < 0x100) {
    matchByte <<= 1;
    const matchBit = matchByte & offset;
    const bit = rc.decodeBit(probs, base + offset + matchBit + node);
    node = (node << 1) | bit;
    offset &= bit ? matchBit : ~matchBit;
  }
  return node - 0x100;
}

function decodeLength(rc: RangeDecoder, lengths: LengthModel): number {
  if (rc.decodeBit(lengths.choice, 0) === 0) return rc.decodeTree(lengths.low, 0, LEN_LOW_BITS);
  if (rc.decodeBit(lengths.choice, 1) === 0) {
    return LEN_LOW_SYMBOLS + rc.decodeTree(lengths.mid, 0, LEN_MID_BITS);
  }
  return LEN_LOW_SYMBOLS + LEN_MID_SYMBOLS + rc.decodeTree(lengths.high, 0, LEN_HIGH_BITS);
}

function decodeDistance(rc: RangeDecoder, model: Model, lengthState: number): number {
  const slot = rc.decodeTree(model.posSlot, lengthState << POS_SLOT_BITS, POS_SLOT_BITS);
  if (slot < 4) return slot;
  const extraBits = slotExtraBits(slot);
  const base = slotBase(slot);
  if (slot < END_POS_MODEL_INDEX) {
    return base + rc.decodeReverseTree(model.specPos, specPosBase(slot), extraBits);
  }
  const high = rc.decodeDirect(extraBits - ALIGN_BITS);
  return base + high * (1 << ALIGN_BITS) + rc.decodeReverseTree(model.align, 0, ALIGN_BITS);
}

function damaged(): CompactorError {
  return new CompactorError(
    'CORRUPT_DATA',
    'The compressed value is damaged and cannot be restored: its contents are inconsistent. ' +
      'Make sure the whole value was copied exactly, with nothing added or cut off.',
  );
}
