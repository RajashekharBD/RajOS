#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_DIR="$ROOT_DIR/source/geniusros-notifications@geniusros.local"
STAGE_DIR="$ROOT_DIR/staging/geniusros-notifications@geniusros.local"
XDG_EXT_DIR="$ROOT_DIR/staging/xdg_data/gnome-shell/extensions"
UUID="geniusros-notifications@geniusros.local"

echo "[GeniusROS] Building $UUID from $SRC_DIR..."

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR" "$XDG_EXT_DIR"

cp -r "$SRC_DIR"/*.js "$SRC_DIR/metadata.json" "$SRC_DIR/schemas" "$STAGE_DIR/"
glib-compile-schemas --strict "$STAGE_DIR/schemas"

ln -sfn "$STAGE_DIR" "$XDG_EXT_DIR/$UUID"

echo "[GeniusROS] Build complete: $STAGE_DIR"
