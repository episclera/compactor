// npm run example:basic
// Compress a string, store or send the result anywhere text goes, and get the string back.
import { compress, decompress, inspect } from '@compactor/core';

const message = JSON.stringify({
  user: 'ada',
  roles: ['admin', 'editor', 'viewer'],
  preferences: { theme: 'dark', language: 'en', notifications: { email: true, push: false } },
  history: Array.from({ length: 20 }, (_, day) => ({ day, visits: day % 5, page: '/dashboard' })),
});

const packed = compress(message);
console.log('compressed value:', packed);
console.log(`${message.length} characters → ${packed.length} characters`);

// The value carries everything needed to restore it: no options, no level, no dictionary.
const restored = decompress(packed);
console.log('restored exactly:', restored === message);

// Peek inside without decompressing.
console.log(inspect(packed));
