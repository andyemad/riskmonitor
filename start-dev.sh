#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")"

required_node_major="$(tr -d '[:space:]' < .nvmrc)"
current_node_major=""

if command -v node >/dev/null 2>&1; then
  current_node_major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)"
fi

if [[ "$current_node_major" != "$required_node_major" ]]; then
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"

  if [[ ! -s "$NVM_DIR/nvm.sh" ]]; then
    echo "Node ${required_node_major}.x is required by .nvmrc, but nvm is not available to switch versions." >&2
    exit 1
  fi

  # shellcheck source=/dev/null
  . "$NVM_DIR/nvm.sh"
  nvm use >/dev/null
  current_node_major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || true)"
fi

if [[ "$current_node_major" != "$required_node_major" ]]; then
  echo "Expected Node ${required_node_major}.x from .nvmrc, but found $(node -v 2>/dev/null || echo 'none')." >&2
  exit 1
fi

exec npx next dev --port 3002
