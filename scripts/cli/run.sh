#!/usr/bin/env bash
# Runs the working-tree `compactor` CLI with whatever arguments you pass:
#   npm run cli -- compress notes.txt
#   npm run cli -- compress --value "tick tock tick tock tick tock tick tock tick tock tick tock"
#   echo "piped" | npm run cli --silent -- compress --text
# Relative paths resolve against the directory you ran npm from (npm sets INIT_CWD).
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/../utils/build.sh"
build_packages
cd "${INIT_CWD:-$PWD}"
exec node "$REPO_ROOT/packages/cli/dist/cli.js" "$@"
