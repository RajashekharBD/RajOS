#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="/home/rajashekhar/MyOS"
DOCK_STAGE="$ROOT_DIR/staging/rajos-dock@rajos.local"
PANEL_STAGE="$ROOT_DIR/staging/rajos-panel@rajos.local"
XDG_DATA_HOME="$ROOT_DIR/staging/xdg_data"

"$ROOT_DIR/scripts/validate-dock.sh"
"$ROOT_DIR/scripts/build-dock.sh"
"$ROOT_DIR/scripts/build-panel.sh"

echo "[RajOS] Launching unified RajOS GNOME Shell 50.1 Wayland session..."

exec env \
  XDG_DATA_HOME="$XDG_DATA_HOME" \
  GSETTINGS_SCHEMA_DIR="$PANEL_STAGE/schemas:$DOCK_STAGE/schemas" \
  dbus-run-session -- bash -c '
    gnome-shell --devkit --wayland &
    SHELL_PID=$!

    for _ in $(seq 1 30); do
      if gnome-extensions list >/dev/null 2>&1; then
        break
      fi
      sleep 0.5
    done

    gsettings set org.gnome.shell disable-user-extensions false || true
    gnome-extensions enable rajos-dock@rajos.local || true
    gnome-extensions enable rajos-panel@rajos.local || true

    echo "=== RajOS Dock Runtime State ==="
    gnome-extensions info rajos-dock@rajos.local || true
    echo "=== RajOS Panel Runtime State ==="
    gnome-extensions info rajos-panel@rajos.local || true

    wait "$SHELL_PID"
  '
