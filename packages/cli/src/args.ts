import { UsageError } from './errors.ts';

/** A flag a command accepts. `value: true` flags take an argument (`--level 9` / `--level=9`). */
export interface FlagSpec {
  readonly name: string;
  readonly short?: string;
  readonly value?: boolean;
}

export interface ParsedArgs {
  readonly flags: ReadonlyMap<string, string | true>;
  readonly positionals: readonly string[];
}

/** A small, dependency-free argv parser: long/short flags, `--x=y`, `--no-x`, and `--`. */
export function parseArgs(
  argv: readonly string[],
  specs: readonly FlagSpec[],
  command: string,
): ParsedArgs {
  const flags = new Map<string, string | true>();
  const positionals: string[] = [];
  const byLong = new Map(specs.map((spec) => [spec.name, spec]));
  const byShort = new Map(specs.filter((spec) => spec.short).map((spec) => [spec.short!, spec]));

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]!;
    if (token === '--') {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (token === '-' || !token.startsWith('-')) {
      positionals.push(token);
      continue;
    }

    let spec: FlagSpec | undefined;
    let inline: string | undefined;
    if (token.startsWith('--')) {
      const [name, ...rest] = token.slice(2).split('=');
      inline = rest.length > 0 ? rest.join('=') : undefined;
      spec = byLong.get(name!);
    } else {
      spec = byShort.get(token.slice(1, 2));
      if (token.length > 2) inline = token.slice(2);
    }
    if (!spec) {
      const suggestion = suggest(token.replace(/^-+/, '').split('=')[0]!, specs);
      throw new UsageError(
        `Unknown option ${token} for '${command}'.${suggestion ? ` Did you mean --${suggestion}?` : ''}`,
        command,
      );
    }

    if (spec.value) {
      const value = inline ?? argv[++i];
      if (value === undefined || (inline === undefined && value.startsWith('-') && value !== '-')) {
        throw new UsageError(`Option --${spec.name} needs a value.`, command);
      }
      flags.set(spec.name, value);
    } else {
      if (inline !== undefined)
        throw new UsageError(`Option --${spec.name} doesn't take a value.`, command);
      flags.set(spec.name, true);
    }
  }
  return { flags, positionals };
}

function suggest(name: string, specs: readonly FlagSpec[]): string | undefined {
  let best: string | undefined;
  let bestDistance = 3;
  for (const spec of specs) {
    const distance = editDistance(name, spec.name);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = spec.name;
    }
  }
  return best;
}

function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length]!;
}
