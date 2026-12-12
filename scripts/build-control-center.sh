#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_DIR="$ROOT_DIR/source/geniusros-control-center"
STAGE_DIR="$ROOT_DIR/staging/geniusros-control-center"
APPS_DIR="$ROOT_DIR/staging/xdg_data/applications"
ICON_DIR="$ROOT_DIR/staging/xdg_data/icons/hicolor/scalable/apps"

SCHEMA_DIR="$ROOT_DIR/staging/geniusros-gestures@geniusros.local/schemas:$ROOT_DIR/staging/geniusros-notifications@geniusros.local/schemas:$ROOT_DIR/staging/rajos-quick-settings@rajos.local/schemas:$ROOT_DIR/staging/rajos-panel@rajos.local/schemas:$ROOT_DIR/staging/rajos-dock@rajos.local/schemas"

echo "[GeniusROS] Building GeniusROS Control Center..."

rm -rf "$STAGE_DIR"
mkdir -p "$STAGE_DIR" "$APPS_DIR" "$ICON_DIR"

cp "$SRC_DIR/geniusros-control-center.js" "$STAGE_DIR/"
chmod +x "$STAGE_DIR/geniusros-control-center.js"
cp "$SRC_DIR/geniusros-control-center.svg" "$ICON_DIR/geniusros-control-center.svg"

sed \
  -e "s|@SCHEMA_DIR@|$SCHEMA_DIR|g" \
  -e "s|@APP_PATH@|$STAGE_DIR/geniusros-control-center.js|g" \
  "$SRC_DIR/org.geniusros.ControlCenter.desktop.in" > "$APPS_DIR/org.geniusros.ControlCenter.desktop"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APPS_DIR" 2>/dev/null || true
fi

echo "[GeniusROS] Build complete: $STAGE_DIR"
