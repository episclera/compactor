#!/usr/bin/env bash
# Runs one example from examples/ against the working-tree @compactor/core:
#   bash scripts/examples/run.sh basic      (or: npm run example:basic)
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/../utils/build.sh"
name="${1:?usage: run.sh <example name>, e.g. basic}"
file="$REPO_ROOT/examples/$name.ts"
if [ ! -f "$file" ]; then
  echo "No example named '$name'. Available: $(cd "$REPO_ROOT/examples" && ls *.ts | sed 's/\.ts$//' | tr '\n' ' ')" >&2
  exit 2
fi
build_packages
exec node "$file"
