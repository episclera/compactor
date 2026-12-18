import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isCompactorError } from '../errors/compactor-error.ts';
import { DICTIONARIES, dictionaryForMarker, resolveDictionary } from './dictionary.ts';

describe('dictionaries', () => {
  it('default holds the English alphabet, digits and the 32 ASCII punctuation symbols', () => {
    const { symbols, size } = DICTIONARIES.default;
    assert.equal(size, 94);
    for (let code = 0x21; code <= 0x7e; code++)
      assert.ok(symbols.includes(String.fromCharCode(code)));
  });

  it('url-safe holds only RFC 3986 unreserved characters', () => {
    const { symbols, size } = DICTIONARIES['url-safe'];
    assert.equal(size, 66);
    assert.match(symbols, /^[A-Za-z0-9\-._~]+$/);
    assert.equal(encodeURIComponent(symbols), symbols);
  });

  it('keeps the frozen symbol order (it is part of the format)', () => {
    assert.equal(DICTIONARIES.default.symbols.slice(0, 12), '0123456789AB');
    assert.equal(DICTIONARIES.default.symbols.at(-1), '~');
  });

  it('has a unique marker per dictionary, contained in every dictionary', () => {
    const markers = Object.values(DICTIONARIES).map((d) => d.marker);
    assert.equal(new Set(markers).size, markers.length);
    for (const marker of markers) {
      assert.equal(dictionaryForMarker(marker)?.marker, marker);
      for (const d of Object.values(DICTIONARIES)) assert.ok(d.symbols.includes(marker));
    }
  });

  it('explains an unknown dictionary name', () => {
    assert.throws(
      () => resolveDictionary('base64'),
      (e) => isCompactorError(e, 'INVALID_OPTION') && /'default' or 'url-safe'/.test(e.message),
    );
  });
});
