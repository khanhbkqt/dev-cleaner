#!/usr/bin/env bash
# dev-cleaner remote run script
# Usage: curl -fsSL https://raw.githubusercontent.com/khanhbkqt/dev-cleaner/main/run.sh | bash
# Or with options:
#   curl -fsSL .../run.sh | bash -s -- --dry-run
#   curl -fsSL .../run.sh | bash -s -- --min-size 1

set -euo pipefail

REPO="https://github.com/khanhbkqt/dev-cleaner"
RAW="https://raw.githubusercontent.com/khanhbkqt/dev-cleaner/main"
TMPDIR_BASE="${TMPDIR:-/tmp}"
DIR="$(mktemp -d "${TMPDIR_BASE}/dev-cleaner-XXXXXX")"

# Cleanup on exit
cleanup() { rm -rf "$DIR"; }
trap cleanup EXIT

# ─── Checks ──────────────────────────────────────────────────

check_node() {
  if ! command -v node &>/dev/null; then
    echo "❌  Node.js is required but not installed."
    echo "    Install from: https://nodejs.org"
    exit 1
  fi
  local ver
  ver=$(node -e 'process.stdout.write(process.version)')
  local major
  major=$(echo "$ver" | sed 's/v\([0-9]*\).*/\1/')
  if [ "$major" -lt 18 ]; then
    echo "❌  Node.js 18+ required (you have $ver)."
    echo "    Update from: https://nodejs.org"
    exit 1
  fi
}

check_cmd() {
  if ! command -v "$1" &>/dev/null; then
    echo "❌  Required command not found: $1"
    exit 1
  fi
}

# ─── Download ────────────────────────────────────────────────

download() {
  echo "🧹  dev-cleaner — downloading..."
  echo "    Source: $REPO"
  echo ""

  local files=(
    "index.js"
    "utils.js"
    "registry.js"
    "cleaners/ai-models.js"
    "cleaners/build-artifacts.js"
    "cleaners/dev-tool-caches.js"
    "cleaners/docker.js"
    "cleaners/downloads.js"
    "cleaners/js-caches.js"
    "cleaners/logs.js"
    "cleaners/project-deps.js"
    "cleaners/python-caches.js"
    "cleaners/system-caches.js"
    "cleaners/test-caches.js"
    "cleaners/xcode.js"
    "package.json"
  )

  mkdir -p "$DIR/cleaners"

  for f in "${files[@]}"; do
    local url="$RAW/$f"
    local dest="$DIR/$f"
    if command -v curl &>/dev/null; then
      curl -fsSL "$url" -o "$dest" || { echo "❌  Failed to download $f"; exit 1; }
    else
      wget -q "$url" -O "$dest" || { echo "❌  Failed to download $f"; exit 1; }
    fi
  done

  echo "✅  Downloaded $(echo "${files[@]}" | wc -w | tr -d ' ') files"
  echo ""
}

# ─── Run ─────────────────────────────────────────────────────

main() {
  # Detect OS
  case "$(uname -s)" in
    Darwin|Linux) ;;
    *) echo "❌  Unsupported OS: $(uname -s)"; exit 1 ;;
  esac

  check_cmd find
  check_cmd du
  check_cmd df
  check_node

  download
  echo "🚀  Launching dev-cleaner..."
  echo ""

  # Pass any extra args through (e.g. --dry-run, --min-size 1)
  node "$DIR/index.js" "$@"
}

main "$@"
