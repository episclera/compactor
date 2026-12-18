# Working with Claude Code — Compactor

This repo follows the `ai-utils` `shared-lib-structure` guardrails (which build on `project-structure`).
Key rules for any AI assistant working here:

## Hard rules
- **Never run package installs** (`npm install`/`ci`, `pnpm`, `yarn`, `bun`). When deps change, print
  the exact command and ask the user to run it.
- **Never push or publish.** Commit when the user asks (small, focused commits on the current
  branch); a human pushes. CI is the only actor that publishes.
- **Never create git branches** unless the user explicitly asks for one.
- **Never interactive logins** or anything needing credentials — surface the command for the user.
- **Keep the docs in sync with the public API.** Any change to what `@compactor/core` exports (functions,
  options, `CompactorErrorCode`s, `CompressedInfo` fields) or to a CLI command/flag updates the
  Docusaurus site under `docs/` in the same change — the guide that covers it, `api-reference`, `cli`,
  `errors` — and the package READMEs. Register new pages in `docs/sidebars.ts`.
- **Check every link you add or edit** in `docs/` or a README: doc routes must point at real pages
  (prefer file-relative `./page.md#anchor` links), anchors at real headings, GitHub links at real paths.
- **Keep the examples list in sync.** A new file in `examples/` gets a row in `examples/README.md`, an
  `example:*` script in the root `package.json`, and a mention on the docs Examples/contributing page.

## Always end with a short change report
Finish every prompt that touched a file with a brief console report: **what changed** (a few bullets
by area: core / cli / docs), **what it affects** (behaviour or API now different, whether
build/lint/test ran and passed — say so plainly if something failed or was skipped), and **worth your
attention** (a judgement call made on the user's behalf, a manual step like running `npm i`).

## Design invariants
- **Honest claims only.** No lossless method shrinks every input. Docs, READMEs, blog posts and error
  messages never promise "any value to a few symbols"; quote measured numbers and say that random or
  already-compressed data does not shrink.
- **The format is a public contract.** `packages/core/src/constants/format.ts` documents the byte
  layout; `dictionary/dictionary.ts` freezes each dictionary's symbol order and marker. Any change to
  either must bump `FORMAT_VERSION` and keep decoding every older version. The golden values in
  `compactor.test.ts` must never change for an existing format — if they fail, the change broke
  compatibility. A new dictionary is fine; editing an existing one is not.
- **Values are self-describing.** Everything `decompress` needs (format, method, dictionary, original
  type, checksum) lives in the value. Never add a decompress option that changes *how* a value is
  decoded; `maxOutputBytes` is a safety limit, not a format setting.
- **Lean, friendly API.** `compress`, `decompress`, `inspect` and the two stream factories are the
  surface. Prefer extending an existing option over adding a function. One option per thing.
- **Zero runtime dependencies in `@compactor/core`**, and it stays runtime-agnostic: no `node:*` imports
  (or Node globals like `Buffer`) in `packages/core/src` outside tests, so it runs in browsers, Deno,
  Bun and workers. The CLI may use Node freely. Add a dev dependency only when writing it ourselves
  would clearly be worse.
- **Every error is a `CompactorError` with a stable `code` and a helpful message**: what happened, in
  plain words, and what to do about it. Never let a raw `RangeError`/`TypeError` escape the public
  API. Adding a code means updating `CompactorErrorCode`, the errors guide and the API reference.
- **`constants/` is the source of truth for defaults and bounds** (`DEFAULT_*` for caller-overridable
  defaults, plain SCREAMING_CASE for fixed bounds). Never inline one.
- **Erasable TypeScript only** (`erasableSyntaxOnly`): no enums, namespaces or parameter properties,
  so tests and examples run directly on Node 24 without a build. Relative imports use `.ts`.

## Commands
- `npm run build` — core, cli, docs · `npm run lint` — `tsc --noEmit` + ESLint per workspace ·
  `npm test` — `node --test` per workspace
- `npm run cli -- <args>` — run the working-tree CLI · `npm run roundtrip -- <file>` — size/speed
  report on a file · `npm run example:<name>` · `npm run dev:docs`

## Commits and releases
Conventional Commits (enforced by commitlint). The commit type is the version bump: `feat` → minor,
`!` or a `BREAKING CHANGE:` footer → major, everything else → patch. Reserve `!` for a genuine break
of the published API or of format compatibility. Every push to `main` releases (see
`scripts/ci_cd/release-commit.mjs`); there are no tags. Versions are never edited by hand.
