export const MAIN_HELP = `circuit — compress and decompress files, pipes and values

Usage
  circuit compress [files…] [options]     Compress files (→ <file>.circuit), stdin or a value
  circuit decompress [files…] [options]   Restore .circuit files, stdin or a value
  circuit inspect [files…] [options]      Show what's inside a compressed value
  circuit help [command]                  Show help for a command

Examples
  circuit compress report.pdf             writes report.pdf.circuit
  circuit decompress report.pdf.circuit   writes report.pdf
  circuit compress --value "tick tock tick tock tick tock tick tock tick tock tick tock"
  cat app.log | circuit compress > app.log.circuit

Options
  -h, --help       Show help
  -V, --version    Show the version

Docs: https://episclera.github.io/circuit
`;

export const COMMAND_HELP: Record<string, string> = {
  compress: `circuit compress — compress files, stdin or a value

Usage
  circuit compress <file> [<file>…]   Each file → <file>.circuit (the original is kept)
  circuit compress --value "<text>"   Prints a short text value you can paste anywhere
  <command> | circuit compress        Compresses piped data to stdout

Input and output
  -v, --value <text>       Compress this text instead of a file
  -o, --output <file>      Write here instead (use - for stdout); one input only
      --out-dir <folder>   Put the .circuit files in this folder
  -f, --force              Overwrite existing files

Format
  -t, --text               Write a text value (letters, digits and symbols): safe to paste,
                           email or store in a text field. Default for --value.
  -b, --binary             Write compact binary (about 18% smaller than text). Default for
                           files and pipes, and streamed, so files of any size work.
  -d, --dictionary <name>  Symbols for text output: default (94 symbols) or url-safe
                           (66 symbols, nothing to escape in a URL). Implies --text.

Compression
  -l, --level <1-9>        1 is fastest, 9 is smallest. Default 6.
      --no-checksum        Don't store a checksum (saves 4 bytes; damage won't be detected)

  -q, --quiet              Don't print the summary line

Examples
  circuit compress notes.txt                  notes.txt → notes.txt.circuit
  circuit compress *.log --out-dir archive    every log into ./archive
  circuit compress data.json -l 9 -o data.cz  smallest output, custom name
  circuit compress --value "$(cat config.json)" --dictionary url-safe
`,
  decompress: `circuit decompress — restore files, stdin or a value

Usage
  circuit decompress <file.circuit> [<file>…]  Each file → its name without .circuit
  circuit decompress --value "<value>"         Prints the original
  <command> | circuit decompress               Restores piped data to stdout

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
  circuit decompress notes.txt.circuit            notes.txt.circuit → notes.txt
  circuit decompress backup.circuit -o - | less   read it without writing a file
  circuit decompress --value "C8}nT)rh144B9lL(E@8U^0jp;x]#"
`,
  inspect: `circuit inspect — show what's inside a compressed value, without restoring it

Usage
  circuit inspect <file.circuit> [<file>…]
  circuit inspect --value "<value>"
  <command> | circuit inspect

Options
  -v, --value <value>      Inspect this text value
      --json               Print the details as JSON

Example
  circuit inspect notes.txt.circuit
`,
};
