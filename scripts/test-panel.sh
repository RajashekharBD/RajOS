#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="/home/rajashekhar/MyOS"
PANEL_STAGE="$ROOT_DIR/staging/rajos-panel@rajos.local"
DOCK_STAGE="$ROOT_DIR/staging/rajos-dock@rajos.local"
XDG_DATA_HOME="$ROOT_DIR/staging/xdg_data"

"$ROOT_DIR/scripts/build-panel.sh"

echo "[RajOS] Launching isolated GNOME Shell 50.1 Wayland session (--devkit --wayland)..."
echo "[RajOS] Enable panel with: gnome-extensions enable rajos-panel@rajos.local"

exec env \
  XDG_DATA_HOME="$XDG_DATA_HOME" \
  GSETTINGS_SCHEMA_DIR="$PANEL_STAGE/schemas:$DOCK_STAGE/schemas" \
  dbus-run-session -- gnome-shell --devkit --wayland
