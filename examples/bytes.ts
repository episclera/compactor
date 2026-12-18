// npm run example:bytes
// Bytes in, bytes out — and binary output when the value goes into a file or a binary column.
import { compress, decompress } from '@circuit/core';

const pixels = new Uint8Array(64 * 64 * 4);
for (let i = 0; i < pixels.length; i += 4) pixels.set([30, 144, 255, 255], i); // a blue square

// Text output (the default): safe to paste, put in JSON, a cookie or a query string.
const asText = compress(pixels);
// Binary output: about 18% smaller than text.
const asBytes = compress(pixels, { output: 'bytes', level: 9 });

console.log(`original:     ${pixels.length} bytes`);
console.log(`text output:  ${asText.length} characters`);
console.log(`bytes output: ${asBytes.length} bytes`);

// decompress() gives back the original type: a Uint8Array here.
const restored = decompress(asBytes);
console.log('restored is a Uint8Array:', restored instanceof Uint8Array);
console.log('identical:', Buffer.from(restored).equals(Buffer.from(pixels)));
