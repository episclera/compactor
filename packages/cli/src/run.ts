import { isCompactorError } from '@compactor/core';
import { parseArgs, type FlagSpec, type ParsedArgs } from './args.ts';
import { compressFlags, runCompress } from './commands/compress.ts';
import { decompressFlags, runDecompress } from './commands/decompress.ts';
import { inspectFlags, runInspect } from './commands/inspect.ts';
import { CliError, UsageError } from './errors.ts';
import { COMMAND_HELP, MAIN_HELP } from './help.ts';
import type { Io } from './io.ts';
import { readVersion } from './version.ts';

interface Command {
  readonly flags: readonly FlagSpec[];
  readonly run: (args: ParsedArgs, io: Io) => Promise<boolean>;
}

const HELP_FLAG: FlagSpec = { name: 'help', short: 'h' };

const COMMANDS: Record<string, Command> = {
  compress: { flags: compressFlags, run: runCompress },
  decompress: { flags: decompressFlags, run: runDecompress },
  inspect: { flags: inspectFlags, run: runInspect },
};

/** Short aliases people reach for out of habit. */
const ALIASES: Record<string, string> = {
  c: 'compress',
  d: 'decompress',
  x: 'decompress',
  i: 'inspect',
};

/**
 * Runs the CLI and resolves to the exit code: 0 success, 1 a file or data problem, 2 a usage
 * mistake. Never calls process.exit, so it can be embedded and tested.
 */
export async function main(argv: readonly string[], io: Io): Promise<number> {
  const [first, ...rest] = argv;
  try {
    if (first === undefined || first === '-h' || first === '--help') {
      io.stdout.write(MAIN_HELP);
      return first === undefined ? 2 : 0;
    }
    if (first === '-V' || first === '--version') {
      io.stdout.write(`${readVersion()}\n`);
      return 0;
    }
    if (first === 'help') {
      const topic = rest[0] && (ALIASES[rest[0]] ?? rest[0]);
      if (topic && !COMMAND_HELP[topic]) throw new UsageError(`There is no '${topic}' command.`);
      io.stdout.write(topic ? COMMAND_HELP[topic]! : MAIN_HELP);
      return 0;
    }

    const name = ALIASES[first] ?? first;
    const command = COMMANDS[name];
    if (!command) {
      throw new UsageError(
        first.startsWith('-')
          ? `Start with a command: compactor compress, compactor decompress or compactor inspect.`
          : `Unknown command '${first}'. Commands: compress, decompress, inspect.`,
      );
    }
    const args = parseArgs(rest, [...command.flags, HELP_FLAG], name);
    if (args.flags.has('help')) {
      io.stdout.write(COMMAND_HELP[name]!);
      return 0;
    }
    return (await command.run(args, io)) ? 0 : 1;
  } catch (error) {
    return report(error, io);
  }
}

function report(error: unknown, io: Io): number {
  if (error instanceof UsageError) {
    const help = error.command ? `compactor help ${error.command}` : 'compactor --help';
    io.stderr.write(`compactor: ${error.message}\nRun '${help}' to see how to use it.\n`);
    return 2;
  }
  if (isCompactorError(error) || error instanceof CliError) {
    io.stderr.write(`compactor: ${error.message}\n`);
    return 1;
  }
  const detail = process.env.COMPACTOR_DEBUG
    ? (error as Error).stack
    : ((error as Error)?.message ?? String(error));
  io.stderr.write(
    `compactor: something went wrong: ${detail}\nSet COMPACTOR_DEBUG=1 for details, and please report it at ` +
      `https://github.com/episclera/compactor/issues\n`,
  );
  return 1;
}
