import assert from 'node:assert/strict';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { decompress } from '@compactor/core';
import { parseArgs } from './args.ts';
import { parseSize } from './format.ts';
import { run, withTempDir } from './test-support.ts';

const sample = 'The quick brown fox jumps over the lazy dog.\n'.repeat(2000);

describe('compactor compress / decompress files', () => {
  it('round-trips a file next to itself and keeps the original', () =>
    withTempDir(async (dir) => {
      const file = join(dir, 'notes.txt');
      await writeFile(file, sample);
      const compressed = await run(['compress', file]);
      assert.equal(compressed.code, 0, compressed.stderr);
      assert.match(compressed.stderr, /notes\.txt → .*notes\.txt\.compactor/);
      const packed = await readFile(`${file}.compactor`);
      assert.ok(packed.length < sample.length / 10);

      await writeFile(file, 'replaced');
      const refused = await run(['decompress', `${file}.compactor`]);
      assert.equal(refused.code, 1);
      assert.match(refused.stderr, /already exists\. Use --force/);

      const restored = await run(['decompress', `${file}.compactor`, '--force', '--quiet']);
      assert.equal(restored.code, 0, restored.stderr);
      assert.equal(restored.stderr, '');
      assert.equal(await readFile(file, 'utf8'), sample);
    }));

  it('handles several files with --out-dir', () =>
    withTempDir(async (dir) => {
      await writeFile(join(dir, 'a.txt'), 'aaaa'.repeat(100));
      await writeFile(join(dir, 'b.txt'), 'bbbb'.repeat(100));
      const result = await run([
        'compress',
        join(dir, 'a.txt'),
        join(dir, 'b.txt'),
        '--out-dir',
        dir,
        '-q',
      ]);
      assert.equal(result.code, 0, result.stderr);
      assert.deepEqual((await readdir(dir)).sort(), [
        'a.txt',
        'a.txt.compactor',
        'b.txt',
        'b.txt.compactor',
      ]);
    }));

  it('writes text values to files with --text and reads them back automatically', () =>
    withTempDir(async (dir) => {
      const file = join(dir, 'data.json');
      await writeFile(file, sample);
      assert.equal((await run(['compress', file, '--text', '-o', join(dir, 'data.txt')])).code, 0);
      const value = await readFile(join(dir, 'data.txt'), 'utf8');
      assert.match(value, /^C[!-~]+\n$/);
      const restored = await run([
        'decompress',
        join(dir, 'data.txt'),
        '-o',
        join(dir, 'back.json'),
      ]);
      assert.equal(restored.code, 0, restored.stderr);
      assert.equal(await readFile(join(dir, 'back.json'), 'utf8'), sample);
    }));

  it('reports a damaged file without leaving a partial output behind', () =>
    withTempDir(async (dir) => {
      const file = join(dir, 'x.bin');
      await writeFile(file, sample);
      await run(['compress', file, '-q']);
      const packed = await readFile(`${file}.compactor`);
      await writeFile(`${file}.compactor`, packed.subarray(0, packed.length - 3));
      const result = await run(['decompress', `${file}.compactor`, '-o', join(dir, 'out.bin')]);
      assert.equal(result.code, 1);
      assert.match(result.stderr, /incomplete|damaged/);
      assert.deepEqual((await readdir(dir)).sort(), ['x.bin', 'x.bin.compactor']);
    }));
});

describe('compactor with values and pipes', () => {
  it('compresses --value to a printable text value and back', async () => {
    const compressed = await run(['compress', '--value', 'hello hello hello']);
    assert.equal(compressed.code, 0);
    const value = compressed.stdout.toString().trim();
    assert.equal(decompress(value), 'hello hello hello');
    const restored = await run(['decompress', '--value', value]);
    assert.equal(restored.stdout.toString(), 'hello hello hello');
  });

  it('streams binary through pipes', async () => {
    const compressed = await run(['compress'], sample);
    assert.equal(compressed.code, 0);
    const restored = await run(['decompress'], compressed.stdout);
    assert.equal(restored.stdout.toString(), sample);
  });

  it('detects text values on stdin', async () => {
    const compressed = await run(['compress', '--text', '-d', 'url-safe'], 'piped text');
    assert.match(compressed.stdout.toString(), /^U[A-Za-z0-9\-._~]+\n$/);
    const restored = await run(['decompress'], compressed.stdout);
    assert.equal(restored.stdout.toString(), 'piped text');
  });

  it('refuses to print binary to a terminal', async () => {
    const result = await run(['compress'], 'data', true);
    assert.equal(result.code, 2);
    assert.match(result.stderr, /Refusing to print binary data to the terminal/);
  });

  it('inspects values, also as JSON', async () => {
    const value = (await run(['compress', '--value', sample])).stdout.toString();
    const human = await run(['inspect', '--value', value]);
    assert.match(human.stdout.toString(), /original +text, 88 KB/);
    const json = JSON.parse((await run(['inspect', '--value', value, '--json'])).stdout.toString());
    assert.equal(json.originalBytes, sample.length);
    assert.equal(json.dictionary, 'default');
  });

  it('honours --max-size', async () => {
    const packed = (await run(['compress'], sample)).stdout;
    const result = await run(['decompress', '--max-size', '1KB'], packed);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /maxOutputBytes|allowed/);
  });
});

describe('compactor usage errors', () => {
  it('explains mistakes and exits with 2', async () => {
    for (const [argv, message] of [
      [['compress', '--levle', '3', 'x'], /Did you mean --level\?/],
      [['compress', 'x', '--level', '12'], /1 \(fastest\) to 9/],
      [['compress', '--text', '--binary', 'x'], /either --text or --binary/],
      [['compress', 'a', 'b', '-o', 'c'], /Use --out-dir/],
      [['compress'], /Nothing to compress/],
      [['decompress', 'file.txt'], /doesn't end in \.compactor/],
      [['explode'], /Unknown command 'explode'/],
    ] as const) {
      const result = await run([...argv]);
      assert.equal(result.code, 2, `${argv.join(' ')}: ${result.stderr}`);
      assert.match(result.stderr, message);
      assert.match(result.stderr, /Run 'compactor/);
    }
  });

  it('turns file errors into plain sentences', async () => {
    const result = await run(['compress', '/definitely/not/here.txt']);
    assert.equal(result.code, 1);
    assert.equal(result.stderr, 'compactor: No such file: /definitely/not/here.txt\n');
  });

  it('prints help and the version', async () => {
    assert.match((await run(['--help'])).stdout.toString(), /compactor compress/);
    assert.match((await run(['help', 'decompress'])).stdout.toString(), /--max-size/);
    assert.match((await run(['compress', '-h'])).stdout.toString(), /--dictionary/);
    assert.match((await run(['--version'])).stdout.toString(), /^\d+\.\d+\.\d+\n$/);
  });
});

describe('helpers', () => {
  it('parses flags in every spelling', () => {
    const specs = [
      { name: 'level', short: 'l', value: true },
      { name: 'force', short: 'f' },
    ];
    const parsed = parseArgs(['a', '--level=9', '-f', '--', '-b'], specs, 'compress');
    assert.equal(parsed.flags.get('level'), '9');
    assert.equal(parsed.flags.get('force'), true);
    assert.deepEqual(parsed.positionals, ['a', '-b']);
    assert.equal(parseArgs(['-l9'], specs, 'compress').flags.get('level'), '9');
  });

  it('parses sizes', () => {
    assert.equal(parseSize('500', 'max-size', 'decompress'), 500);
    assert.equal(parseSize('64KB', 'max-size', 'decompress'), 65536);
    assert.equal(parseSize('1.5 gb', 'max-size', 'decompress'), 1.5 * 1024 ** 3);
    assert.equal(parseSize('2m', 'max-size', 'decompress'), 2 * 1024 ** 2);
    assert.throws(() => parseSize('lots', 'max-size', 'decompress'));
  });
});
