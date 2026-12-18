#!/usr/bin/env bash
# Start the Docusaurus docs site locally with hot reload. Builds @circuit/core first, because the
# homepage playground runs the real library in the browser.
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
npm --prefix "$REPO_ROOT" run build --workspace @circuit/core
echo "Starting docs at http://localhost:3000/circuit/ …"
npm --prefix "$REPO_ROOT" run start --workspace docs
