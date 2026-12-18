import {
  LEN_LOW_SYMBOLS,
  LEN_MID_SYMBOLS,
  MAX_MATCH,
  MAX_MIN_MATCH_DISTANCE,
  MIN_MATCH,
  type LevelPreset,
} from '../constants/index.ts';
import { MatchFinder } from './match-finder.ts';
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
  getPosSlot,
  literalBase,
  slotBase,
  slotExtraBits,
  specPosBase,
  type LengthModel,
  Model,
} from './model.ts';
import { RangeEncoder } from './range-coder.ts';

/**
 * LZ77 + range coding. The input is parsed into three kinds of token:
 *   literal  one byte, coded in the context of the previous byte
 *   match    "copy `length` bytes from `distance` back"
 *   rep      a match that reuses the previous distance (no distance sent — common in tables,
 *            records and any repeating structure)
 * Parsing is greedy with optional one-step lazy evaluation (see LevelPreset).
 */
export function lzCompress(data: Uint8Array, preset: LevelPreset): Uint8Array {
  const encoder = new LzEncoder(data, preset);
  return encoder.run();
}

class LzEncoder {
  private readonly data: Uint8Array;
  private readonly preset: LevelPreset;
  private readonly rc: RangeEncoder;
  private readonly model = new Model();
  private readonly finder: MatchFinder;
  private state = STATE_LITERAL;
  /** Distance of the last match; 0 until the first one. */
  private rep0 = 0;

  constructor(data: Uint8Array, preset: LevelPreset) {
    this.data = data;
    this.preset = preset;
    this.rc = new RangeEncoder((data.length >>> 1) + 64);
    this.finder = new MatchFinder(data, preset);
  }

  run(): Uint8Array {
    const { data, finder, preset } = this;
    const end = data.length;
    let position = 0;
    // A match found by the lazy look-ahead, reused as the next position's match.
    let cached = false;
    let length = 0;
    let distance = 0;

    while (position < end) {
      if (end - position < MIN_MATCH) {
        this.literal(position++);
        continue;
      }

      const repLength = this.repLength(position);
      if (!cached) {
        finder.find(position);
        length = finder.length;
        distance = finder.distance;
      }
      cached = false;
      finder.insert(position);

      if (repLength >= MIN_MATCH && repLength + 1 >= length) {
        this.rep(repLength);
        this.insertRange(position + 1, position + repLength);
        position += repLength;
        continue;
      }

      if (length >= MIN_MATCH && (length > MIN_MATCH || distance <= MAX_MIN_MATCH_DISTANCE)) {
        if (preset.lazy && length < preset.niceLength && position + 1 + MIN_MATCH <= end) {
          finder.find(position + 1);
          if (finder.length > length) {
            this.literal(position++);
            length = finder.length;
            distance = finder.distance;
            cached = true;
            continue;
          }
        }
        this.match(length, distance);
        this.insertRange(position + 1, position + length);
        position += length;
        continue;
      }

      this.literal(position++);
    }

    return this.rc.finish();
  }

  private literal(position: number): void {
    const { rc, model, data } = this;
    rc.encodeBit(model.isMatch, this.state, 0);
    const byte = data[position]!;
    const base = literalBase(position > 0 ? data[position - 1]! : 0);
    if (this.state === STATE_LITERAL) {
      rc.encodeTree(model.literal, base, 8, byte);
    } else {
      // Right after a match the byte at rep0 is a strong hint: code the literal against it.
      this.matchedLiteral(base, byte, data[position - this.rep0]!);
    }
    this.state = STATE_LITERAL;
  }

  private matchedLiteral(base: number, byte: number, matchByte: number): void {
    const probs = this.model.literal;
    let offset = 0x100;
    let node = 1;
    for (let i = 7; i >= 0; i--) {
      const bit = (byte >>> i) & 1;
      matchByte <<= 1;
      const matchBit = matchByte & offset;
      this.rc.encodeBit(probs, base + offset + matchBit + node, bit);
      node = (node << 1) | bit;
      // Once the literal diverges from the match byte, fall back to the plain tree.
      offset &= bit ? matchBit : ~matchBit;
    }
  }

  private match(length: number, distance: number): void {
    const { rc, model } = this;
    rc.encodeBit(model.isMatch, this.state, 1);
    rc.encodeBit(model.isRep, this.state, 0);
    this.length(model.matchLength, length - MIN_MATCH);
    this.distance(distance - 1, Math.min(length - MIN_MATCH, LEN_TO_POS_STATES - 1));
    this.rep0 = distance;
    this.state = STATE_MATCH;
  }

  private rep(length: number): void {
    const { rc, model } = this;
    rc.encodeBit(model.isMatch, this.state, 1);
    rc.encodeBit(model.isRep, this.state, 1);
    this.length(model.repLength, length - MIN_MATCH);
    this.state = STATE_REP;
  }

  private length(lengths: LengthModel, value: number): void {
    const { rc } = this;
    if (value < LEN_LOW_SYMBOLS) {
      rc.encodeBit(lengths.choice, 0, 0);
      rc.encodeTree(lengths.low, 0, LEN_LOW_BITS, value);
    } else if (value < LEN_LOW_SYMBOLS + LEN_MID_SYMBOLS) {
      rc.encodeBit(lengths.choice, 0, 1);
      rc.encodeBit(lengths.choice, 1, 0);
      rc.encodeTree(lengths.mid, 0, LEN_MID_BITS, value - LEN_LOW_SYMBOLS);
    } else {
      rc.encodeBit(lengths.choice, 0, 1);
      rc.encodeBit(lengths.choice, 1, 1);
      rc.encodeTree(lengths.high, 0, LEN_HIGH_BITS, value - LEN_LOW_SYMBOLS - LEN_MID_SYMBOLS);
    }
  }

  private distance(value: number, lengthState: number): void {
    const { rc, model } = this;
    const slot = getPosSlot(value);
    rc.encodeTree(model.posSlot, lengthState << POS_SLOT_BITS, POS_SLOT_BITS, slot);
    if (slot < 4) return;
    const extraBits = slotExtraBits(slot);
    const extra = value - slotBase(slot);
    if (slot < END_POS_MODEL_INDEX) {
      rc.encodeReverseTree(model.specPos, specPosBase(slot), extraBits, extra);
    } else {
      rc.encodeDirect(extra >>> ALIGN_BITS, extraBits - ALIGN_BITS);
      rc.encodeReverseTree(model.align, 0, ALIGN_BITS, extra & ((1 << ALIGN_BITS) - 1));
    }
  }

  private repLength(position: number): number {
    const { rep0, data } = this;
    if (rep0 === 0 || rep0 > position) return 0;
    const limit = Math.min(MAX_MATCH, data.length - position);
    let length = 0;
    while (length < limit && data[position + length] === data[position + length - rep0]) length++;
    return length;
  }

  /** Inserts the positions a token covered, so later data can match inside it. */
  private insertRange(from: number, to: number): void {
    const last = Math.min(to, this.data.length - MIN_MATCH + 1);
    for (let position = from; position < last; position++) this.finder.insert(position);
  }
}
