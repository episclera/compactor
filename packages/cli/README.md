# @circuit/cli

**Shrink your data into short strings you can paste anywhere.** From your terminal.

The `circuit` command: compress and decompress files, pipes and values from your terminal, powered by
[`@circuit/core`](https://www.npmjs.com/package/@circuit/core).

```sh
npm install --global @circuit/cli
# or run it without installing
npx @circuit/cli --help
```

## Files

```sh
circuit compress report.json                 # → report.json.circuit (the original is kept)
circuit decompress report.json.circuit       # → report.json
circuit compress *.log --out-dir archive     # several files into a folder
circuit compress dump.sql -l 9 -o dump.cz    # smallest output, your own name
circuit inspect report.json.circuit          # what's inside, without restoring it
```

Files are streamed, so they can be any size. Nothing is overwritten unless you pass `--force`, and a
failed run never leaves a half-written file behind.

## Values

```sh
circuit compress --value "tick tock tick tock tick tock tick tock tick tock tick tock"
# C8}nT)rh144B9lL(E@8U^0jp;x]#
circuit decompress --value "C8}nT)rh144B9lL(E@8U^0jp;x]#"
# tick tock tick tock tick tock tick tock tick tock tick tock
circuit compress --value "$(cat state.json)" --dictionary url-safe   # safe to put in a URL
```

## Pipes

```sh
cat app.log | circuit compress > app.log.circuit
circuit decompress < app.log.circuit | grep ERROR
pg_dump mydb | circuit compress -o mydb.sql.circuit
```

`decompress` recognises text and binary values by itself — the value says how it was compressed.

## Options

| Option | Commands | What it does |
|---|---|---|
| `-v, --value <text>` | all | Use this value instead of a file |
| `-o, --output <file>` | compress, decompress | Write here (`-` for stdout); one input only |
| `--out-dir <folder>` | compress, decompress | Put outputs in this folder |
| `-f, --force` | compress, decompress | Overwrite existing files |
| `-t, --text` / `-b, --binary` | compress | Printable text value, or compact binary (files and pipes default to binary) |
| `-d, --dictionary <name>` | compress | `default` or `url-safe` (implies `--text`) |
| `-l, --level <1-9>` | compress | 1 fastest … 9 smallest (default 6) |
| `--no-checksum` | compress | Skip the 4-byte checksum |
| `--max-size <size>` | decompress | Refuse values that restore to more than e.g. `100MB` |
| `--json` | inspect | Machine-readable output |
| `-q, --quiet` | compress, decompress | No summary line |

Exit codes: `0` success, `1` a file or data problem, `2` a usage mistake. Run `circuit help <command>`
for details.

## Docs

https://episclera.github.io/circuit/docs/cli

## License

MIT
