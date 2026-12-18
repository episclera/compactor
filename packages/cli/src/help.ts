export const MAIN_HELP = `compactor — compress and decompress files, pipes and values

Usage
  compactor compress [files…] [options]     Compress files (→ <file>.compactor), stdin or a value
  compactor decompress [files…] [options]   Restore .compactor files, stdin or a value
  compactor inspect [files…] [options]      Show what's inside a compressed value
  compactor help [command]                  Show help for a command

Examples
  compactor compress report.pdf               writes report.pdf.compactor
  compactor decompress report.pdf.compactor   writes report.pdf
  compactor compress --value "tick tock tick tock tick tock tick tock tick tock tick tock"
  cat app.log | compactor compress > app.log.compactor

Options
  -h, --help       Show help
  -V, --version    Show the version

Docs: https://episclera.github.io/compactor
`;

export const COMMAND_HELP: Record<string, string> = {
  compress: `compactor compress — compress files, stdin or a value

Usage
  compactor compress <file> [<file>…]   Each file → <file>.compactor (the original is kept)
  compactor compress --value "<text>"   Prints the compressed value as text
  <command> | compactor compress        Compresses piped data to stdout

Input and output
  -v, --value <text>       Compress this text instead of a file
  -o, --output <file>      Write here instead (use - for stdout); one input only
      --out-dir <folder>   Put the .compactor files in this folder
  -f, --force              Overwrite existing files

Format
  -t, --text               Write a text value (letters, digits and symbols): safe to store
                           in a text field, JSON or an email. Default for --value.
  -b, --binary             Write compact binary (about 18% smaller than text). Default for
                           files and pipes, and streamed, so files of any size work.
  -d, --dictionary <name>  Symbols for text output: default (94 symbols) or url-safe
                           (66 symbols, nothing to escape in a URL). Implies --text.

Compression
  -l, --level <1-9>        1 is fastest, 9 is smallest. Default 6.
      --no-checksum        Don't store a checksum (saves 4 bytes; damage won't be detected)

  -q, --quiet              Don't print the summary line

Examples
  compactor compress notes.txt                  notes.txt → notes.txt.compactor
  compactor compress *.log --out-dir archive    every log into ./archive
  compactor compress data.json -l 9 -o data.cz  smallest output, custom name
  compactor compress --value "$(cat config.json)" --dictionary url-safe
`,
  decompress: `compactor decompress — restore files, stdin or a value

Usage
  compactor decompress <file.compactor> [<file>…]  Each file → its name without .compactor
  compactor decompress --value "<value>"         Prints the original
  <command> | compactor decompress               Restores piped data to stdout

Text and binary values are recognised automatically, and the value itself says how it was
compressed, so there is nothing else to choose.

Input and output
  -v, --value <value>      Decompress this text value
  -o, --output <file>      Write here instead (use - for stdout); one input only
      --out-dir <folder>   Put the restored files in this folder
  -f, --force              Overwrite existing files

Safety
      --max-size <size>    Refuse values that would restore to more than this, e.g. 100MB.
                           Use it for values from sources you don't trust.

  -q, --quiet              Don't print the summary line

Examples
  compactor decompress notes.txt.compactor            notes.txt.compactor → notes.txt
  compactor decompress backup.compactor -o - | less   read it without writing a file
  compactor decompress --value "C8}nT)rh144B9lL(E@8U^0jp;x]#"
`,
  inspect: `compactor inspect — show what's inside a compressed value, without restoring it

Usage
  compactor inspect <file.compactor> [<file>…]
  compactor inspect --value "<value>"
  <command> | compactor inspect

Options
  -v, --value <value>      Inspect this text value
      --json               Print the details as JSON

Example
  compactor inspect notes.txt.compactor
`,
};
