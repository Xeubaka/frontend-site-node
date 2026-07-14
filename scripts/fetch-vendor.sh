#!/usr/bin/env bash
# Downloads the vendored frontend libraries (MaterializeCSS + jQuery) into
# frontend/assets/vendor. Run once after cloning. Keeps production free of CDNs.
#
#   bash frontend/scripts/fetch-vendor.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"   # frontend/
VENDOR="$ROOT/assets/vendor"

download() {
  local url="$1" dest="$2"
  mkdir -p "$(dirname "$dest")"
  echo "Downloading $url"
  curl -fsSL "$url" -o "$dest"
}

download "https://code.jquery.com/jquery-3.7.1.min.js" "$VENDOR/jquery/jquery.min.js"
download "https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/css/materialize.min.css" "$VENDOR/materialize/css/materialize.min.css"
download "https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/js/materialize.min.js" "$VENDOR/materialize/js/materialize.min.js"

echo "Vendor libraries ready in $VENDOR"
