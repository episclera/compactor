// Round-trip report for scripts/dev/roundtrip.sh. Uses the built @compactor/core from this checkout.
import { readFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { compress, decompress } from '../../packages/core/dist/index.js';

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const pct = (part, whole) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : '—');

for (const file of process.argv.slice(2)) {
  const data = new Uint8Array(readFileSync(file));
  console.log(`\n${file} — ${kb(data.length)}`);
  console.log(
    `  ${'variant'.padEnd(18)}${'size'.padStart(12)}${'of original'.padStart(13)}${'compress'.padStart(11)}${'restore'.padStart(10)}`,
  );
  for (const level of [1, 6, 9]) {
    for (const output of ['bytes', 'text']) {
      const started = performance.now();
      const packed = compress(data, { level, output });
      const compressed = performance.now();
      const restored = decompress(packed);
      const done = performance.now();
      if (Buffer.compare(Buffer.from(restored), Buffer.from(data)) !== 0) {
        console.error(`  MISMATCH at level ${level} (${output}) — please report this.`);
        process.exitCode = 1;
      }
      console.log(
        `  ${`level ${level}, ${output}`.padEnd(18)}${kb(packed.length).padStart(12)}${pct(packed.length, data.length).padStart(13)}` +
          `${`${(compressed - started).toFixed(0)} ms`.padStart(11)}${`${(done - compressed).toFixed(0)} ms`.padStart(10)}`,
      );
    }
  }
  const gzip = gzipSync(data, { level: 9 }).length;
  const brotli = brotliCompressSync(data).length;
  console.log(
    `  ${'gzip -9 (ref)'.padEnd(18)}${kb(gzip).padStart(12)}${pct(gzip, data.length).padStart(13)}`,
  );
  console.log(
    `  ${'brotli (ref)'.padEnd(18)}${kb(brotli).padStart(12)}${pct(brotli, data.length).padStart(13)}`,
  );
}
