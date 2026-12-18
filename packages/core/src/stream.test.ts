import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STREAM_BLOCK_BYTES } from './constants/index.ts';
import {
  CompactorError,
  compress,
  createCompressStream,
  createDecompressStream,
  decompress,
  inspect,
  type CompactorErrorCode,
} from './index.ts';
import { randomBytes, sampleText } from './test-utils/data.ts';

async function collect(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  return new Uint8Array(Buffer.concat(chunks));
}

function source<T>(chunks: readonly T[]): ReadableStream<T> {
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

/** Splits bytes into chunks of varying sizes, like a network or file read would. */
function split(bytes: Uint8Array, seed = 1): Uint8Array[] {
  const sizes = randomBytes(bytes.length, seed);
  const chunks: Uint8Array[] = [];
  for (let offset = 0, i = 0; offset < bytes.length; i++) {
    const size = 1 + sizes[i]! * 37;
    chunks.push(bytes.subarray(offset, offset + size));
    offset += size;
  }
  return chunks;
}

async function rejectsCode(promise: Promise<unknown>, code: CompactorErrorCode): Promise<void> {
  await assert.rejects(promise, (error) => error instanceof CompactorError && error.code === code);
}

describe('streams', () => {
  it('round-trips bytes through compress and decompress streams', async () => {
    const original = randomBytes(100_000, 5);
    const packed = await collect(source(split(original)).pipeThrough(createCompressStream()));
    const restored = await collect(source(split(packed, 2)).pipeThrough(createDecompressStream()));
    assert.deepEqual(restored, original);
  });

  it('spans several blocks for large input', async () => {
    const text = new TextEncoder().encode(sampleText(400_000));
    const big = new Uint8Array(STREAM_BLOCK_BYTES * 2 + 12_345);
    for (let offset = 0; offset < big.length; offset += text.length) {
      big.set(text.subarray(0, big.length - offset), offset);
    }
    const packed = await collect(
      source(split(big)).pipeThrough(createCompressStream({ level: 1 })),
    );
    assert.ok(packed.length < big.length / 3);
    assert.equal(inspect(packed).method, 'stream');
    assert.equal(inspect(packed).checksum, true);
    assert.equal(inspect(packed).originalBytes, big.length);
    const restored = await collect(source(split(packed, 3)).pipeThrough(createDecompressStream()));
    assert.ok(Buffer.from(restored).equals(Buffer.from(big)));
  });

  it('produces values decompress() understands, keeping text as text', async () => {
    const parts = ['hello ', 'streaming ', 'world ', '🎉'];
    const packed = await collect(source(parts).pipeThrough(createCompressStream()));
    assert.equal(decompress(packed), parts.join(''));
    const bytes = randomBytes(1000);
    assert.deepEqual(
      decompress(await collect(source([bytes]).pipeThrough(createCompressStream()))),
      bytes,
    );
  });

  it('handles an empty stream', async () => {
    const packed = await collect(source<Uint8Array>([]).pipeThrough(createCompressStream()));
    assert.deepEqual(decompress(packed), new Uint8Array());
    assert.equal((await collect(source([packed]).pipeThrough(createDecompressStream()))).length, 0);
  });

  it('decompresses single-shot binary values as a stream too', async () => {
    const text = sampleText(3000);
    const packed = compress(text, { output: 'bytes' });
    const restored = await collect(source(split(packed)).pipeThrough(createDecompressStream()));
    assert.equal(new TextDecoder().decode(restored), text);
  });

  it('reports a truncated stream', async () => {
    const packed = await collect(source([randomBytes(5000)]).pipeThrough(createCompressStream()));
    await rejectsCode(
      collect(
        source([packed.subarray(0, packed.length - 1)]).pipeThrough(createDecompressStream()),
      ),
      'CORRUPT_DATA',
    );
    assert.throws(() => decompress(packed.subarray(0, packed.length - 1)), CompactorError);
  });

  it('reports data after the end', async () => {
    const packed = await collect(source([randomBytes(100)]).pipeThrough(createCompressStream()));
    const joined = new Uint8Array([...packed, ...packed]);
    await rejectsCode(
      collect(source([joined]).pipeThrough(createDecompressStream())),
      'CORRUPT_DATA',
    );
  });

  it('enforces maxOutputBytes while streaming', async () => {
    const packed = await collect(
      source([new Uint8Array(50_000)]).pipeThrough(createCompressStream()),
    );
    await rejectsCode(
      collect(source([packed]).pipeThrough(createDecompressStream({ maxOutputBytes: 1000 }))),
      'OUTPUT_TOO_LARGE',
    );
  });

  it('rejects mixed or invalid chunks with a clear message', async () => {
    await rejectsCode(
      collect(
        source<string | Uint8Array>(['text', new Uint8Array(1)]).pipeThrough(
          createCompressStream(),
        ),
      ),
      'INVALID_INPUT',
    );
    await rejectsCode(
      collect(source([42 as never]).pipeThrough(createCompressStream())),
      'INVALID_INPUT',
    );
    assert.throws(() => createCompressStream({ level: 0 as never }), CompactorError);
  });
});
