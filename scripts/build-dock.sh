#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_DIR="$ROOT_DIR/source/gnome-shell-ubuntu-extensions-50.26.04.8ubuntu/subprojects/dash-to-dock"
STAGE_DIR="$ROOT_DIR/staging/rajos-dock@rajos.local"
XDG_EXT_DIR="$ROOT_DIR/staging/xdg_data/gnome-shell/extensions"
UUID="rajos-dock@rajos.local"

echo "[GeniusROS] Building $UUID from $SRC_DIR..."

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR" "$XDG_EXT_DIR"

# Copy core modules, UI, CSS, media, dependencies, and schemas
cp -r "$SRC_DIR"/*.js "$SRC_DIR"/*.ui "$SRC_DIR/ubuntu.css" "$SRC_DIR/COPYING" "$SRC_DIR/README.md" "$STAGE_DIR/"
cp -r "$SRC_DIR/dependencies" "$SRC_DIR/media" "$SRC_DIR/schemas" "$STAGE_DIR/"

# Update metadata.json with isolated test UUID
jq --arg uuid "$UUID" '.uuid = $uuid | .name = "GeniusROS Floating Dock (Test)"' \
  "$SRC_DIR/metadata.json" > "$STAGE_DIR/metadata.json"

# Compile GSettings schemas strictly
glib-compile-schemas --strict "$STAGE_DIR/schemas"

# Compile stylesheet.css using sassc (required; no fallback)
if ! command -v sassc >/dev/null 2>&1; then
  echo "[GeniusROS] ERROR: sassc is required to compile _stylesheet.scss" >&2
  exit 1
fi
sassc --omit-map-comment "$SRC_DIR/_stylesheet.scss" "$STAGE_DIR/stylesheet.css"

# Link into isolated XDG_DATA_HOME
ln -sfn "$STAGE_DIR" "$XDG_EXT_DIR/$UUID"

echo "[GeniusROS] Build complete: $STAGE_DIR"
