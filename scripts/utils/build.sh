# Shared helper (sourced, not executed): rebuilds the packages the local launchers run.
#
# Always rebuilds: a present dist/ says nothing about whether it matches the working tree, so
# "build only when missing" would run stale code after any edit. Set COMPACTOR_SKIP_BUILD=1 to skip.

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

build_packages() {
  if [ "${COMPACTOR_SKIP_BUILD:-0}" = "1" ]; then
    return
  fi
  echo "Building @compactor/core and @compactor/cli…" >&2
  npm --prefix "$REPO_ROOT" run build --workspace @compactor/core >/dev/null
  npm --prefix "$REPO_ROOT" run build --workspace @compactor/cli >/dev/null
}
