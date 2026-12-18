---
id: contributing
title: Contributing
sidebar_label: Contributing
description: How to work on Compactor — repository layout, building, testing, trying the CLI locally and commit conventions.
keywords: [compactor, contributing, open source, development]
---

# Contributing

Compactor is open source and contributions are welcome: bug reports, docs fixes, new tests,
performance work. Start a discussion in an
[issue](https://github.com/episclera/compactor/issues) before a large change.

## Repository layout

```text
packages/
  core/            @compactor/core — the library (compression engine, format, streams)
  cli/             @compactor/cli — the `compactor` command, built on core
  eslint-config/   shared lint rules (private)
examples/          runnable usage examples (private)
docs/              this website (Docusaurus)
scripts/           setup, local CLI runner, release scripts
```

`@compactor/core` has **no runtime dependencies**. Please keep it that way; write the code rather
than adding a package.

## Setup

You need Node.js 24 (see `.nvmrc`).

```bash
git clone https://github.com/episclera/compactor.git
cd compactor
npm run setup     # selects the Node version (nvm) and installs everything
```

## Everyday commands

```bash
npm run build     # build every package
npm run lint      # type-check + ESLint, zero warnings
npm test          # all tests (Node's built-in test runner)
npm run test:core # just the library
npm run test:cli  # just the CLI
npm run format    # Prettier
```

Try your working copy of the CLI without installing it. Everything after `--` goes to `compactor`:

```bash
npm run cli -- compress README.md
npm run cli -- inspect README.md.compactor
npm run cli -- compress --value "tick tock tick tock tick tock tick tock tick tock tick tock"
```

Check that a file round-trips at every level and see the sizes:

```bash
npm run roundtrip -- path/to/file
```

Run the examples:

```bash
npm run example:basic
npm run example:bytes
npm run example:url-safe
npm run example:errors
```

Preview the docs:

```bash
npm run start -w @compactor/docs
```

## Rules of thumb

- **The format is a promise.** Anything in `packages/core/src/constants/format.ts`, the dictionaries
  or the LZ bit stream changes what existing values mean. Such a change needs a new format version
  that still reads the old one. The golden-value tests exist to catch accidental changes.
- **Errors are for people.** A new error says what happened and what to do, and uses an existing
  `CompactorErrorCode` where one fits.
- **Docs travel with the change.** A new option or command updates these docs in the same pull
  request.

## Commits and releases

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (enforced by a
git hook): `feat:` for features, `fix:` for fixes, `docs:`, `test:`, `chore:` and so on. Releases are
automatic. Every push to `main` publishes a new version derived from the commit types, and updates
the changelog.
