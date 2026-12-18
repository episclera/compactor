// npm run example:url-safe
// Put state in a URL: the url-safe dictionary uses only characters that never need escaping.
import { compress, decompress } from '@compactor/core';

const filters = {
  search: 'wireless headphones',
  price: { min: 50, max: 200 },
  brands: ['acme', 'globex', 'initech', 'umbrella'],
  sort: 'rating',
  compare: Array.from({ length: 12 }, (_, i) => ({
    id: `sku-${1000 + i}`,
    color: 'black',
    size: 'm',
  })),
};
const json = JSON.stringify(filters);

const value = compress(json, { dictionary: 'url-safe' });
const url = `https://shop.example/products?state=${value}`;
console.log(url);
console.log('needs no escaping:', encodeURIComponent(value) === value);
console.log(
  `escaped JSON: ${encodeURIComponent(json).length} characters, compressed: ${value.length}`,
);
// Tiny values (a few dozen characters) can come out slightly longer: compression needs some
// repetition to work with, and every value carries a small header.

// Later, on page load:
const state = new URL(url).searchParams.get('state')!;
console.log(JSON.parse(decompress(state)));
