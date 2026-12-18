---
id: cli
title: CLI
sidebar_label: CLI
description: The circuit command — compress and decompress files of any size, pipes and single values from your terminal.
keywords: [circuit cli, compress file, decompress file, command line compression, terminal]
---

# CLI

`@circuit/cli` gives you the `circuit` command. It uses `@circuit/core` underneath, so everything it
writes can be read by the library and the other way round.

```bash
npm install -g @circuit/cli
# or run it once without installing
npx @circuit/cli compress notes.txt
```

## At a glance

```bash
circuit compress notes.txt              # writes notes.txt.circuit (keeps notes.txt)
circuit decompress notes.txt.circuit    # writes notes.txt
circuit inspect notes.txt.circuit       # what's inside, without restoring it

circuit compress --value "tick tock tick tock tick tock tick tock tick tock tick tock"
# C8}nT)rh144B9lL(E@8U^0jp;x]#
circuit decompress --value "C8}nT)rh144B9lL(E@8U^0jp;x]#"
# tick tock tick tock tick tock tick tock tick tock tick tock

cat app.log | circuit compress > app.log.circuit # pipes work both ways
```

Run `circuit help <command>` (or `circuit <command> --help`) any time for the options of a command.

## compress

```text
circuit compress <file> [<file>…]   Each file → <file>.circuit (the original is kept)
circuit compress --value "<text>"   Prints a short text value you can paste anywhere
<command> | circuit compress        Compresses piped data to stdout
```

### Input and output

| Option                 | What it does                                                         |
| ---------------------- | -------------------------------------------------------------------- |
| `-v, --value <text>`   | Compress this text instead of a file                                 |
| `-o, --output <file>`  | Write here instead (use `-` for stdout). One input only.             |
| `--out-dir <folder>`   | Put the `.circuit` files in this folder                              |
| `-f, --force`          | Overwrite existing files                                             |
| `-q, --quiet`          | Don't print the summary line                                         |

### Format

| Option                    | What it does                                                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `-t, --text`              | Write a text value (letters, digits and symbols): safe to paste, email or store in a text field. Default for `--value`. |
| `-b, --binary`            | Write compact binary (about 18% smaller than text). Default for files and pipes, and streamed, so files of any size work. |
| `-d, --dictionary <name>` | Symbols for text output: `default` (94 symbols) or `url-safe` (66 symbols, nothing to escape in a URL). Implies `--text`. |

### Compression

| Option              | What it does                                                    |
| ------------------- | --------------------------------------------------------------- |
| `-l, --level <1-9>` | 1 is fastest, 9 is smallest. Default 6.                         |
| `--no-checksum`     | Don't store a checksum (saves 4 bytes; damage won't be detected) |

### Examples

```bash
circuit compress notes.txt                  # notes.txt → notes.txt.circuit
circuit compress *.log --out-dir archive    # every log into ./archive
circuit compress data.json -l 9 -o data.cz  # smallest output, custom name
circuit compress --value "$(cat config.json)" --dictionary url-safe
pg_dump mydb | circuit compress > mydb.sql.circuit
```

After writing a file, `circuit` prints one summary line to stderr:

```text
words.txt → words.txt.circuit  2.4 MB → 735 KB (30.2%)  431 ms
```

## decompress

```text
circuit decompress <file.circuit> [<file>…]  Each file → its name without .circuit
circuit decompress --value "<value>"         Prints the original
<command> | circuit decompress               Restores piped data to stdout
```

Text and binary values are recognised automatically, and the value itself says how it was
compressed, so there's nothing else to choose.

| Option                 | What it does                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `-v, --value <value>`  | Decompress this text value                                                                            |
| `-o, --output <file>`  | Write here instead (use `-` for stdout). One input only.                                              |
| `--out-dir <folder>`   | Put the restored files in this folder                                                                 |
| `--max-size <size>`    | Refuse values that would restore to more than this, e.g. `100MB`. Use it for values you don't trust. |
| `-f, --force`          | Overwrite existing files                                                                              |
| `-q, --quiet`          | Don't print the summary line                                                                          |

```bash
circuit decompress notes.txt.circuit            # notes.txt.circuit → notes.txt
circuit decompress backup.circuit -o - | less   # read it without writing a file
circuit decompress --value "C8}nT)rh144B9lL(E@8U^0jp;x]#"
circuit decompress upload.circuit --max-size 50MB -o upload.bin
```

A file that doesn't end in `.circuit` needs `-o`, because there's no name to derive.

## inspect

Shows what's inside a value without restoring it.

```bash
$ circuit inspect words.txt.circuit
format      Circuit format 1
method      compressed in blocks (written by a stream)
original    bytes, 2.4 MB
compressed  735 KB (bytes), 30.2% of the original
checksum    CRC-32
```

| Option                | What it does                 |
| --------------------- | ---------------------------- |
| `-v, --value <value>` | Inspect this text value      |
| `--json`              | Print the details as JSON (the same fields as [`inspect()`](./api-reference.md#inspect)) |

## Safety built in

- **Never overwrites** an existing file unless you pass `--force`.
- **Never leaves half-written files.** Output goes to a temporary file that's renamed into place only
  when everything succeeded. A damaged input, a full disk or Ctrl-C leaves nothing behind.
- **Never prints binary to your terminal.** Use `--text`, `-o <file>` or a redirect.
- **Keeps going** when one of several files fails, reports which one, and exits with code 1.
- **Streams** binary files and pipes, so memory stays flat for files of any size.

## Exit codes

| Code | Meaning                                                                        |
| ---- | ------------------------------------------------------------------------------ |
| `0`  | Success                                                                        |
| `1`  | A file or data problem: missing file, damaged value, refusing to overwrite      |
| `2`  | A usage mistake: unknown option, missing input. A hint to the right help follows. |

Error messages are plain sentences, for example:

```text
circuit: Unknown option --levle for 'compress'. Did you mean --level?
Run 'circuit help compress' to see how to use it.
```

## Shortcuts

`circuit c`, `circuit d` / `circuit x` and `circuit i` are aliases for `compress`, `decompress` and
`inspect`. Set `CIRCUIT_DEBUG=1` to see a stack trace for unexpected errors.

## Using the CLI from code

The package also exports `main(argv, io)`, which runs the CLI in-process and resolves to the exit
code. It's handy for tests or for embedding the commands in another tool:

```ts
import { main, processIo } from '@circuit/cli';

const code = await main(['compress', 'notes.txt', '--quiet'], processIo());
```
