#!/usr/bin/env bash
set -euo pipefail

ROOT="$HOME/MyOS"

export XDG_DATA_HOME="$ROOT/staging/xdg_data"
export XDG_CONFIG_HOME="$ROOT/staging/xdg_config"
export XDG_CURRENT_DESKTOP=GNOME
export GNOME_SHELL_SESSION_MODE=user
export GSETTINGS_BACKEND=keyfile

mkdir -p "$XDG_CONFIG_HOME"

echo "[GeniusROS] Launching isolated test desktop..."

dbus-run-session -- bash -c '
gsettings set org.gnome.shell enabled-extensions "[\"rajos-dock@rajos.local\"]"
gsettings set org.gnome.shell disabled-extensions "[\"ubuntu-dock@ubuntu.com\"]"
gsettings set org.gnome.shell disable-user-extensions false

exec gnome-shell --devkit --wayland --mode=user
' 2>&1 | tee "$ROOT/staging/test-dock.log"#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STAGE_DIR="$ROOT_DIR/staging/rajos-dock@rajos.local"
XDG_DATA_HOME="$ROOT_DIR/staging/xdg_data"
XDG_CONFIG_HOME="$ROOT_DIR/staging/xdg_config"
mkdir -p "$XDG_CONFIG_HOME"

if [ ! -d "$STAGE_DIR" ]; then
  echo "[GeniusROS] Staging directory not found. Running build-dock.sh first..."
  "$ROOT_DIR/scripts/build-dock.sh"
fi

echo "[GeniusROS] Launching isolated GNOME Shell 50.1 Wayland session (--devkit --wayland)..."
echo "[GeniusROS] Inside the nested session, enable with: gnome-extensions enable rajos-dock@rajos.local"

exec env \
  XDG_DATA_HOME="$XDG_DATA_HOME" \
  XDG_CONFIG_HOME="$XDG_CONFIG_HOME" \
  GSETTINGS_SCHEMA_DIR="$STAGE_DIR/schemas" \
  dbus-run-session -- gnome-shell --devkit --wayland
