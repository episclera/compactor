import {
  DEFAULT_CHECKSUM,
  DEFAULT_LEVEL,
  KIND_BYTES,
  KIND_TEXT,
  METHOD_BLOCKS,
  METHOD_LZ,
  STREAM_BLOCK_BYTES,
} from './constants/index.ts';
import {
  END_OF_BLOCKS,
  assertWithinLimit,
  decodeBlock,
  packBlock,
  preambleByte,
  readBlockHeader,
  readPreamble,
  trailingData,
  truncated,
  unpack,
  type Kind,
  type Preamble,
} from './container/container.ts';
import { CompactorError } from './errors/compactor-error.ts';
import {
  assertOptionsObject,
  resolveChecksum,
  resolveLevel,
  resolveMaxOutputBytes,
} from './options-validation.ts';
import type { DecompressOptions, StreamCompressOptions } from './options.ts';
import { describeType } from './util/describe.ts';
import { utf8Encode } from './util/utf8.ts';

/**
 * A TransformStream that compresses whatever flows through it, for values too large to hold in
 * memory. Input is cut into 8 MiB blocks compressed one at a time, so memory stays flat however
 * large the input is. The output is a regular Compactor value: `createDecompressStream()` streams it
 * back, and `decompress()` reads it too.
 *
 * Write strings or Uint8Arrays (not both). A stream of strings decompresses back to a string with
 * `decompress()`.
 *
 * @example
 * await file.stream().pipeThrough(createCompressStream()).pipeTo(destination);
 */
export function createCompressStream(
  options: StreamCompressOptions = {},
): TransformStream<string | Uint8Array, Uint8Array> {
  assertOptionsObject(options, 'createCompressStream', ['level', 'checksum']);
  const level = resolveLevel(options.level ?? DEFAULT_LEVEL);
  const checksum = resolveChecksum(options.checksum ?? DEFAULT_CHECKSUM);

  let kind: Kind | undefined;
  let block = new Uint8Array(0);
  let filled = 0;

  const emitBlock = (controller: TransformStreamDefaultController<Uint8Array>): void => {
    controller.enqueue(packBlock(block.subarray(0, filled), level, checksum));
    filled = 0;
  };

  const start = (
    controller: TransformStreamDefaultController<Uint8Array>,
    chunkKind: Kind,
  ): void => {
    if (kind === undefined) {
      kind = chunkKind;
      controller.enqueue(new Uint8Array([preambleByte(kind, METHOD_BLOCKS, checksum)]));
    } else if (kind !== chunkKind) {
      throw new CompactorError(
        'INVALID_INPUT',
        `A compress stream takes either strings or Uint8Arrays, not both: it started with ` +
          `${kind === KIND_TEXT ? 'strings' : 'Uint8Arrays'} and then received ` +
          `${chunkKind === KIND_TEXT ? 'a string' : 'a Uint8Array'}.`,
      );
    }
  };

  return new TransformStream<string | Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      let bytes: Uint8Array;
      if (typeof chunk === 'string') {
        start(controller, KIND_TEXT);
        bytes = utf8Encode(chunk);
      } else if (chunk instanceof Uint8Array) {
        start(controller, KIND_BYTES);
        bytes = chunk;
      } else {
        throw new CompactorError(
          'INVALID_INPUT',
          `A compress stream takes strings or Uint8Arrays, but received ${describeType(chunk)}.`,
        );
      }

      let offset = 0;
      while (offset < bytes.length) {
        if (filled === block.length && block.length < STREAM_BLOCK_BYTES) {
          // Grow the block buffer as data arrives, so small streams stay small in memory.
          const grown = new Uint8Array(
            Math.min(
              STREAM_BLOCK_BYTES,
              Math.max(64 * 1024, block.length * 2, filled + bytes.length - offset),
            ),
          );
          grown.set(block.subarray(0, filled));
          block = grown;
        }
        const take = Math.min(block.length - filled, bytes.length - offset);
        block.set(bytes.subarray(offset, offset + take), filled);
        filled += take;
        offset += take;
        if (filled === STREAM_BLOCK_BYTES) emitBlock(controller);
      }
    },
    flush(controller) {
      start(controller, kind ?? KIND_BYTES);
      if (filled > 0) emitBlock(controller);
      controller.enqueue(END_OF_BLOCKS);
    },
  });
}

/**
 * A TransformStream that restores any Compactor value in binary form: streamed values are restored
 * block by block with flat memory; single-shot values (`compress(…, { output: 'bytes' })`) are
 * collected and restored at the end. Always emits Uint8Arrays — pipe through `TextDecoderStream`
 * for text.
 *
 * @example
 * await compressedFile.stream().pipeThrough(createDecompressStream()).pipeTo(destination);
 */
export function createDecompressStream(
  options: DecompressOptions = {},
): TransformStream<Uint8Array, Uint8Array> {
  const maxOutputBytes = resolveMaxOutputBytes(options, 'createDecompressStream');
  const input = new ByteBuffer();
  let preamble: Preamble | undefined;
  let finished = false;
  let total = 0;

  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      if (!(chunk instanceof Uint8Array)) {
        throw new CompactorError(
          'NOT_COMPRESSED',
          `A decompress stream takes Uint8Arrays, but received ${describeType(chunk)}. Text ` +
            `values are decompressed with decompress().`,
        );
      }
      input.push(chunk);
      if (!preamble) {
        if (input.length === 0) return;
        preamble = readPreamble(input.view());
        if (preamble.method === METHOD_BLOCKS) input.consume(1);
      }
      if (preamble.method !== METHOD_BLOCKS) return; // single-shot: decoded in flush

      for (;;) {
        const view = input.view();
        if (finished) {
          if (view.length > 0) throw trailingData();
          return;
        }
        const block = readBlockHeader(view, 0, preamble.hasChecksum);
        if (!block) return;
        if (block.originalLength === 0) {
          input.consume(block.size);
          finished = true;
          continue;
        }
        const payloadLength =
          block.method === METHOD_LZ ? block.payloadLength : block.originalLength;
        if (view.length < block.size + payloadLength) return;
        total += block.originalLength;
        assertWithinLimit(total, maxOutputBytes);
        const payload = view.subarray(block.size, block.size + payloadLength);
        controller.enqueue(
          decodeBlock(block.method, payload, block.originalLength, block.checksum),
        );
        input.consume(block.size + payloadLength);
      }
    },
    flush(controller) {
      if (!preamble) throw new CompactorError('NOT_COMPRESSED', 'The compressed stream is empty.');
      if (preamble.method === METHOD_BLOCKS) {
        if (!finished) throw truncated();
        return;
      }
      const { data } = unpack(input.view(), maxOutputBytes);
      if (data.length > 0) controller.enqueue(data);
    },
  });
}

/** Append-at-the-end, consume-from-the-front byte buffer that compacts instead of re-copying. */
class ByteBuffer {
  private buffer = new Uint8Array(0);
  private start = 0;
  private end = 0;

  get length(): number {
    return this.end - this.start;
  }

  push(chunk: Uint8Array): void {
    if (this.end + chunk.length > this.buffer.length) {
      const needed = this.length + chunk.length;
      if (needed > this.buffer.length) {
        const grown = new Uint8Array(Math.max(needed, this.buffer.length * 2));
        grown.set(this.buffer.subarray(this.start, this.end));
        this.buffer = grown;
      } else {
        this.buffer.copyWithin(0, this.start, this.end);
      }
      this.end = this.length;
      this.start = 0;
    }
    this.buffer.set(chunk, this.end);
    this.end += chunk.length;
  }

  view(): Uint8Array {
    return this.buffer.subarray(this.start, this.end);
  }

  consume(count: number): void {
    this.start += count;
    if (this.start === this.end) this.start = this.end = 0;
  }
}
