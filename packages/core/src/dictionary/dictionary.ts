import { CompactorError } from '../errors/compactor-error.ts';
import { describeType } from '../util/describe.ts';

/**
 * The Compactor dictionary: the fixed, ordered list of symbols a compressed value is written in.
 * A symbol's position is the number it stands for, so the order is part of the format and never
 * changes. New dictionaries may be added; existing ones are frozen.
 */
export type DictionaryName = 'default' | 'url-safe';

export interface Dictionary {
  readonly name: DictionaryName;
  /** First character of every value written with this dictionary — how `decompress` knows it. */
  readonly marker: string;
  /** Every symbol in order; symbol `i` stands for the number `i`. */
  readonly symbols: string;
  /** How many symbols there are — the base the compressed bytes are written in. */
  readonly size: number;
}

const DIGITS = '0123456789';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
/** The 32 printable ASCII punctuation symbols, in ASCII order. */
const PUNCTUATION = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
/** RFC 3986 "unreserved" punctuation — safe in URLs, file names and query strings unescaped. */
const URL_PUNCTUATION = '-._~';

export const DEFAULT_DICTIONARY_NAME: DictionaryName = 'default';

/**
 * The built-in dictionaries. `default` is the English alphabet, digits and every printable ASCII
 * punctuation symbol (94 symbols). `url-safe` drops the punctuation that needs escaping in a URL
 * (66 symbols), at the cost of ~9% longer output.
 */
export const DICTIONARIES: Readonly<Record<DictionaryName, Dictionary>> = Object.freeze({
  default: define('default', 'C', DIGITS + UPPER + LOWER + PUNCTUATION),
  'url-safe': define('url-safe', 'U', DIGITS + UPPER + LOWER + URL_PUNCTUATION),
});

/** Fast symbol ↔ number tables, built once per dictionary. Internal to the codec. */
export interface DictionaryTable {
  readonly dictionary: Dictionary;
  /** codes[i] = char code of symbol i. */
  readonly codes: Uint16Array;
  /** lookup[charCode] = symbol index, or -1. */
  readonly lookup: Int16Array;
}

const tables = new Map<DictionaryName, DictionaryTable>();

export function getDictionaryTable(dictionary: Dictionary): DictionaryTable {
  let table = tables.get(dictionary.name);
  if (!table) {
    const { symbols } = dictionary;
    const codes = new Uint16Array(symbols.length);
    let maxCode = 0;
    for (let i = 0; i < symbols.length; i++) {
      codes[i] = symbols.charCodeAt(i);
      maxCode = Math.max(maxCode, codes[i]!);
    }
    const lookup = new Int16Array(maxCode + 1).fill(-1);
    for (let i = 0; i < codes.length; i++) lookup[codes[i]!] = i;
    table = { dictionary, codes, lookup };
    tables.set(dictionary.name, table);
  }
  return table;
}

/** Resolves the `dictionary` option, with a helpful error for anything else. */
export function resolveDictionary(name: unknown): Dictionary {
  if (typeof name === 'string' && Object.hasOwn(DICTIONARIES, name)) {
    return DICTIONARIES[name as DictionaryName];
  }
  const known = Object.keys(DICTIONARIES)
    .map((key) => `'${key}'`)
    .join(' or ');
  const got = typeof name === 'string' ? `'${name}'` : describeType(name);
  throw new CompactorError(
    'INVALID_OPTION',
    `Option \`dictionary\` must be ${known}, but received ${got}.`,
  );
}

/** The dictionary a text value was written with, from its first character. */
export function dictionaryForMarker(marker: string): Dictionary | undefined {
  for (const dictionary of Object.values(DICTIONARIES)) {
    if (dictionary.marker === marker) return dictionary;
  }
  return undefined;
}

function define(name: DictionaryName, marker: string, symbols: string): Dictionary {
  if (new Set(symbols).size !== symbols.length) {
    throw new Error(`dictionary '${name}' has duplicate symbols`);
  }
  return Object.freeze({ name, marker, symbols, size: symbols.length });
}
