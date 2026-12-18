import { LEN_HIGH_SYMBOLS, LEN_LOW_SYMBOLS, LEN_MID_SYMBOLS } from '../constants/index.ts';
import { createProbs } from './range-coder.ts';

/**
 * The adaptive probability model shared by the LZ encoder and decoder. Both sides build it the
 * same way and update it with the same bits, so they stay in lockstep without sending it.
 */

/** What the previous token was — the context for the next "literal or match?" decision. */
export const STATE_LITERAL = 0;
export const STATE_MATCH = 1;
export const STATE_REP = 2;
const STATE_COUNT = 3;

/** Literals are modelled in the context of the previous byte's top LITERAL_CONTEXT_BITS bits. */
export const LITERAL_CONTEXT_BITS = 3;
/** Per context: 0x100 plain-tree nodes + 0x200 "matched literal" nodes. */
export const LITERAL_CODER_SIZE = 0x300;

export const LEN_LOW_BITS = Math.log2(LEN_LOW_SYMBOLS);
export const LEN_MID_BITS = Math.log2(LEN_MID_SYMBOLS);
export const LEN_HIGH_BITS = Math.log2(LEN_HIGH_SYMBOLS);

export const POS_SLOT_BITS = 6;
/** Distance slots are modelled per match-length bucket: 3, 4, 5, 6+ bytes. */
export const LEN_TO_POS_STATES = 4;
/** Slots below this code their extra bits with a dedicated reverse tree; above, direct + align. */
export const END_POS_MODEL_INDEX = 14;
export const ALIGN_BITS = 4;
const SPEC_POS_STRIDE = 1 << POS_SLOT_BITS;

export class LengthModel {
  readonly choice = createProbs(2);
  readonly low = createProbs(LEN_LOW_SYMBOLS);
  readonly mid = createProbs(LEN_MID_SYMBOLS);
  readonly high = createProbs(LEN_HIGH_SYMBOLS);
}

export class Model {
  readonly isMatch = createProbs(STATE_COUNT);
  readonly isRep = createProbs(STATE_COUNT);
  readonly literal = createProbs((1 << LITERAL_CONTEXT_BITS) * LITERAL_CODER_SIZE);
  readonly matchLength = new LengthModel();
  readonly repLength = new LengthModel();
  readonly posSlot = createProbs(LEN_TO_POS_STATES << POS_SLOT_BITS);
  readonly specPos = createProbs(END_POS_MODEL_INDEX * SPEC_POS_STRIDE);
  readonly align = createProbs(1 << ALIGN_BITS);
}

export function literalBase(previousByte: number): number {
  return (previousByte >>> (8 - LITERAL_CONTEXT_BITS)) * LITERAL_CODER_SIZE;
}

export function specPosBase(slot: number): number {
  return slot * SPEC_POS_STRIDE;
}

/** Distance slot of `value` (= distance - 1): 0-3 as-is, then two slots per power of two. */
export function getPosSlot(value: number): number {
  if (value < 4) return value;
  const topBit = 31 - Math.clz32(value);
  return (topBit << 1) | ((value >>> (topBit - 1)) & 1);
}

/** Number of extra bits after a slot ≥ 4, and the smallest value in that slot. */
export function slotExtraBits(slot: number): number {
  return (slot >>> 1) - 1;
}

export function slotBase(slot: number): number {
  return (2 | (slot & 1)) * 2 ** slotExtraBits(slot);
}
