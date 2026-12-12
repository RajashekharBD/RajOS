#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOCK_STAGE="$ROOT_DIR/staging/rajos-dock@rajos.local"
PANEL_STAGE="$ROOT_DIR/staging/rajos-panel@rajos.local"
QS_STAGE="$ROOT_DIR/staging/rajos-quick-settings@rajos.local"
NOTIF_STAGE="$ROOT_DIR/staging/geniusros-notifications@geniusros.local"
GESTURES_STAGE="$ROOT_DIR/staging/geniusros-gestures@geniusros.local"
XDG_DATA_HOME="$ROOT_DIR/staging/xdg_data"
XDG_CONFIG_HOME="$ROOT_DIR/staging/xdg_config"
mkdir -p "$XDG_CONFIG_HOME"

LOCK_FILE="$ROOT_DIR/staging/.test-geniusros.lock"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
  echo "[GeniusROS] Another GeniusROS test session is already running." >&2
  exit 1
fi

NO_BUILD=0
if [ "${1:-}" = "--no-build" ]; then
  NO_BUILD=1
fi

T_START=$(date +%s%3N)

if [ "$NO_BUILD" -eq 0 ]; then
  T_BUILD_START=$(date +%s%3N)
  "$ROOT_DIR/scripts/validate-dock.sh"
  "$ROOT_DIR/scripts/build-dock.sh"
  "$ROOT_DIR/scripts/build-panel.sh"
  "$ROOT_DIR/scripts/build-quick-settings.sh"
  "$ROOT_DIR/scripts/build-notifications.sh"
  "$ROOT_DIR/scripts/build-gestures.sh"
  "$ROOT_DIR/scripts/build-window-theme.sh"
  "$ROOT_DIR/scripts/build-control-center.sh"
  T_BUILD_END=$(date +%s%3N)
  echo "[GeniusROS] Build phase: $((T_BUILD_END - T_BUILD_START)) ms"
else
  echo "[GeniusROS] Skipping build (--no-build)"
fi

echo "[GeniusROS] Launching unified GeniusROS GNOME Shell 50.1 Wayland session..."

exec env \
  XDG_DATA_HOME="$XDG_DATA_HOME" \
  XDG_CONFIG_HOME="$XDG_CONFIG_HOME" \
  GSETTINGS_SCHEMA_DIR="$GESTURES_STAGE/schemas:$NOTIF_STAGE/schemas:$QS_STAGE/schemas:$PANEL_STAGE/schemas:$DOCK_STAGE/schemas" \
  T_START="$T_START" \
  dbus-run-session -- bash -c '
    SHELL_PID=""
    cleanup() {
      if [ -n "$SHELL_PID" ] && kill -0 "$SHELL_PID" 2>/dev/null; then
        kill "$SHELL_PID" 2>/dev/null || true
        wait "$SHELL_PID" 2>/dev/null || true
      fi
    }
    trap cleanup EXIT INT TERM

    gnome-shell --devkit --wayland &
    SHELL_PID=$!

    for _ in $(seq 1 50); do
      if gdbus call --session --dest org.gnome.Shell \
        --object-path /org/gnome/Shell \
        --method org.freedesktop.DBus.Peer.Ping >/dev/null 2>&1; then
        break
      fi
      sleep 0.2
    done

    T_READY=$(date +%s%3N)
    echo "[GeniusROS] Shell ready in $((T_READY - T_START)) ms"

    gsettings set org.gnome.shell disable-user-extensions false || true
    gnome-extensions disable ubuntu-dock@ubuntu.com || true
    gnome-extensions enable rajos-dock@rajos.local || true
    gnome-extensions enable rajos-panel@rajos.local || true
    gnome-extensions enable rajos-quick-settings@rajos.local || true
    gnome-extensions enable geniusros-notifications@geniusros.local || true
    gnome-extensions enable geniusros-gestures@geniusros.local || true

    echo "=== System Ubuntu Dock (should be disabled in GeniusROS) ==="
    gnome-extensions info ubuntu-dock@ubuntu.com || true

    echo "=== GeniusROS Dock Runtime State ==="
    gnome-extensions info rajos-dock@rajos.local || true
    echo "=== GeniusROS Panel Runtime State ==="
    gnome-extensions info rajos-panel@rajos.local || true
    echo "=== GeniusROS Quick Settings Runtime State ==="
    gnome-extensions info rajos-quick-settings@rajos.local || true
    echo "=== GeniusROS Notification Center Runtime State ==="
    gnome-extensions info geniusros-notifications@geniusros.local || true
    echo "=== GeniusROS Touchpad Gestures Runtime State ==="
    gnome-extensions info geniusros-gestures@geniusros.local || true

    wait "$SHELL_PID"
  '
