/** A mistake in how the command was called. Exit code 2, followed by a pointer to the help. */
export class UsageError extends Error {
  readonly command: string | undefined;

  constructor(message: string, command?: string) {
    super(message);
    this.name = 'UsageError';
    this.command = command;
  }
}

/** A problem with files or data. Exit code 1. */
export class CliError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'CliError';
  }
}

/** Turns a Node file-system error into a sentence about the file. */
export function describeFsError(error: unknown, path: string): CliError {
  const code = (error as { code?: string }).code;
  const messages: Record<string, string> = {
    ENOENT: `No such file: ${path}`,
    EISDIR: `${path} is a directory. Compactor works on files; to compress a folder, archive it first (for example with tar).`,
    EACCES: `Permission denied: ${path}`,
    EPERM: `Permission denied: ${path}`,
    ENOSPC: `No space left on the device while writing ${path}`,
    EROFS: `${path} is on a read-only file system`,
    ENOTDIR: `A part of the path is not a directory: ${path}`,
  };
  return new CliError(
    messages[code ?? ''] ?? `Couldn't access ${path}: ${(error as Error).message}`,
    {
      cause: error,
    },
  );
}
