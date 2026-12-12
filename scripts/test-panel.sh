#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PANEL_STAGE="$ROOT_DIR/staging/rajos-panel@rajos.local"
DOCK_STAGE="$ROOT_DIR/staging/rajos-dock@rajos.local"
XDG_DATA_HOME="$ROOT_DIR/staging/xdg_data"
XDG_CONFIG_HOME="$ROOT_DIR/staging/xdg_config"
mkdir -p "$XDG_CONFIG_HOME"

"$ROOT_DIR/scripts/build-panel.sh"

echo "[GeniusROS] Launching isolated GNOME Shell 50.1 Wayland session (--devkit --wayland)..."
echo "[GeniusROS] Enable panel with: gnome-extensions enable rajos-panel@rajos.local"

exec env \
  XDG_DATA_HOME="$XDG_DATA_HOME" \
  XDG_CONFIG_HOME="$XDG_CONFIG_HOME" \
  GSETTINGS_SCHEMA_DIR="$PANEL_STAGE/schemas:$DOCK_STAGE/schemas" \
  dbus-run-session -- gnome-shell --devkit --wayland
