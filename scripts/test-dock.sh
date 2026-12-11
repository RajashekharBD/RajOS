#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="/home/rajashekhar/MyOS"
STAGE_DIR="$ROOT_DIR/staging/rajos-dock@rajos.local"
XDG_DATA_HOME="$ROOT_DIR/staging/xdg_data"

if [ ! -d "$STAGE_DIR" ]; then
  echo "[RajOS] Staging directory not found. Running build-dock.sh first..."
  "$ROOT_DIR/scripts/build-dock.sh"
fi

echo "[RajOS] Launching isolated GNOME Shell 50.1 Wayland session (--devkit --wayland)..."
echo "[RajOS] Inside the nested session, enable with: gnome-extensions enable rajos-dock@rajos.local"

exec env \
  XDG_DATA_HOME="$XDG_DATA_HOME" \
  GSETTINGS_SCHEMA_DIR="$STAGE_DIR/schemas" \
  dbus-run-session -- gnome-shell --devkit --wayland
