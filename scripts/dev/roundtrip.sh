#!/usr/bin/env bash
# Compresses a file at every level and in both output formats, restores each, checks the result is
# byte-for-byte identical, and prints a size/speed table — a quick way to try Compactor on your data:
#   npm run roundtrip -- path/to/file
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/../utils/build.sh"
if [ $# -lt 1 ]; then
  echo "usage: npm run roundtrip -- <file> [<file>…]" >&2
  exit 2
fi
build_packages
cd "${INIT_CWD:-$PWD}"
exec node "$REPO_ROOT/scripts/dev/roundtrip.mjs" "$@"
