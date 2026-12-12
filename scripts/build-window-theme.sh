#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
XDG_CONFIG_HOME="$ROOT_DIR/staging/xdg_config"
GTK4_DIR="$XDG_CONFIG_HOME/gtk-4.0"
GTK3_DIR="$XDG_CONFIG_HOME/gtk-3.0"

STYLE="${1:-traffic}"   # traffic | traditional
SIZE="${2:-18}"         # px
SPACING="${3:-8}"       # px

mkdir -p "$GTK4_DIR" "$GTK3_DIR"

echo "[GeniusROS] Building isolated GTK window theme (style=$STYLE size=${SIZE}px spacing=${SPACING}px)..."

if [ "$STYLE" = "traffic" ]; then
  cat > "$GTK4_DIR/gtk.css" <<EOF
/* GeniusROS Traffic-Light Window Controls (isolated staging/xdg_config only) */
windowcontrols {
  border-spacing: ${SPACING}px;
}

windowcontrols button {
  min-width: ${SIZE}px;
  min-height: ${SIZE}px;
  padding: 0;
  margin: 0 1px;
  background: transparent;
  border: none;
  box-shadow: none;
}

windowcontrols button > image {
  min-width: ${SIZE}px;
  min-height: ${SIZE}px;
  padding: 0;
  margin: 0;
  border-radius: 999px;
  color: transparent;
  -gtk-icon-size: 12px;
  transition: color 120ms ease, filter 120ms ease;
}

windowcontrols:hover button > image {
  color: rgba(0, 0, 0, 0.65);
}

windowcontrols button.close > image {
  background-color: #ff5f57;
}
windowcontrols button.close:hover > image {
  filter: brightness(0.92);
}

windowcontrols button.minimize > image {
  background-color: #febc2e;
}
windowcontrols button.minimize:hover > image {
  filter: brightness(0.92);
}

windowcontrols button.maximize > image {
  background-color: #28c840;
}
windowcontrols button.maximize:hover > image {
  filter: brightness(0.92);
}

window:backdrop windowcontrols button.close > image,
window:backdrop windowcontrols button.minimize > image,
window:backdrop windowcontrols button.maximize > image {
  background-color: alpha(currentColor, 0.22);
}

/* Refined Finder-inspired Nautilus spacing & rounded corners */
window.nautilus-window {
  border-radius: 14px;
}

window.nautilus-window .navigation-sidebar row {
  border-radius: 8px;
  margin: 1px 6px;
}

window.nautilus-window .path-bar-box {
  border-radius: 10px;
}
EOF
else
  cat > "$GTK4_DIR/gtk.css" <<EOF
/* GeniusROS Traditional Window Controls (isolated staging/xdg_config only) */
windowcontrols {
  border-spacing: ${SPACING}px;
}
EOF
fi

cp "$GTK4_DIR/gtk.css" "$GTK3_DIR/gtk.css"

echo "[GeniusROS] Window theme built: $GTK4_DIR/gtk.css"
