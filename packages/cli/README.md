# @compactor/cli

**Compress your data and save space.** From your terminal.

The `compactor` command: compress and decompress files, pipes and values from your terminal, powered by
[`@compactor/core`](https://www.npmjs.com/package/@compactor/core).

```sh
npm install --global @compactor/cli
# or run it without installing
npx @compactor/cli --help
```

## Files

```sh
compactor compress report.json                 # → report.json.compactor (the original is kept)
compactor decompress report.json.compactor       # → report.json
compactor compress *.log --out-dir archive     # several files into a folder
compactor compress dump.sql -l 9 -o dump.cz    # smallest output, your own name
compactor inspect report.json.compactor          # what's inside, without restoring it
```

Files are streamed, so they can be any size. Nothing is overwritten unless you pass `--force`, and a
failed run never leaves a half-written file behind.

## Values

```sh
compactor compress --value "tick tock tick tock tick tock tick tock tick tock tick tock"
# C8}nT)rh144B9lL(E@8U^0jp;x]#
compactor decompress --value "C8}nT)rh144B9lL(E@8U^0jp;x]#"
# tick tock tick tock tick tock tick tock tick tock tick tock
compactor compress --value "$(cat state.json)" --dictionary url-safe   # safe to put in a URL
```

## Pipes

```sh
cat app.log | compactor compress > app.log.compactor
compactor decompress < app.log.compactor | grep ERROR
pg_dump mydb | compactor compress -o mydb.sql.compactor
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

Exit codes: `0` success, `1` a file or data problem, `2` a usage mistake. Run `compactor help <command>`
for details.

## Docs

https://episclera.github.io/compactor/docs/cli

## License

MIT
