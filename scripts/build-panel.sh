#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="/home/rajashekhar/MyOS"
SRC_DIR="$ROOT_DIR/source/rajos-panel@rajos.local"
STAGE_DIR="$ROOT_DIR/staging/rajos-panel@rajos.local"
XDG_EXT_DIR="$ROOT_DIR/staging/xdg_data/gnome-shell/extensions"
UUID="rajos-panel@rajos.local"

echo "[RajOS] Building $UUID from $SRC_DIR..."

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR" "$XDG_EXT_DIR"

cp -r "$SRC_DIR"/*.js "$SRC_DIR/metadata.json" "$SRC_DIR/schemas" "$STAGE_DIR/"
glib-compile-schemas --strict "$STAGE_DIR/schemas"

ln -sfn "$STAGE_DIR" "$XDG_EXT_DIR/$UUID"

echo "[RajOS] Build complete: $STAGE_DIR"
