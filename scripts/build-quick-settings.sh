#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_DIR="$ROOT_DIR/source/rajos-quick-settings@rajos.local"
STAGE_DIR="$ROOT_DIR/staging/rajos-quick-settings@rajos.local"
XDG_EXT_DIR="$ROOT_DIR/staging/xdg_data/gnome-shell/extensions"
UUID="rajos-quick-settings@rajos.local"

echo "[GeniusROS] Building $UUID from $SRC_DIR..."

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR" "$XDG_EXT_DIR"

cp -r "$SRC_DIR"/*.js "$SRC_DIR/metadata.json" "$SRC_DIR/schemas" "$STAGE_DIR/"
glib-compile-schemas --strict "$STAGE_DIR/schemas"

ln -sfn "$STAGE_DIR" "$XDG_EXT_DIR/$UUID"

echo "[GeniusROS] Build complete: $STAGE_DIR"
