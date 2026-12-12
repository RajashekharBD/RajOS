#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC_APP="$ROOT_DIR/source/geniusros-control-center/geniusros-control-center.js"
STAGE_DIR="$ROOT_DIR/staging/geniusros-control-center"
STAGE_APP="$STAGE_DIR/geniusros-control-center.js"
XDG_DATA_HOME="$ROOT_DIR/staging/xdg_data"
XDG_CONFIG_HOME="$ROOT_DIR/staging/xdg_config"
SCHEMA_DIR="$ROOT_DIR/staging/geniusros-gestures@geniusros.local/schemas:$ROOT_DIR/staging/geniusros-notifications@geniusros.local/schemas:$ROOT_DIR/staging/rajos-quick-settings@rajos.local/schemas:$ROOT_DIR/staging/rajos-panel@rajos.local/schemas:$ROOT_DIR/staging/rajos-dock@rajos.local/schemas"

mkdir -p "$XDG_CONFIG_HOME"

if [ ! -f "$STAGE_APP" ] || [ "$SRC_APP" -nt "$STAGE_APP" ]; then
  "$ROOT_DIR/scripts/build-control-center.sh"
fi

echo "[GeniusROS] Launching Control Center (isolated config: $XDG_CONFIG_HOME)..."

exec env \
  XDG_DATA_HOME="$XDG_DATA_HOME" \
  XDG_CONFIG_HOME="$XDG_CONFIG_HOME" \
  GSETTINGS_SCHEMA_DIR="$SCHEMA_DIR" \
  dbus-run-session -- gjs -m "$STAGE_APP"
