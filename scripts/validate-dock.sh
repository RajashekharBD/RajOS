#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/source/gnome-shell-ubuntu-extensions-50.26.04.8ubuntu/subprojects/dash-to-dock"

echo "[GeniusROS] Validating GSettings schema..."
glib-compile-schemas --strict --dry-run "$SRC_DIR/schemas"

echo "[GeniusROS] Checking metadata.json settings-schema..."
jq -e '."settings-schema" == "org.gnome.shell.extensions.dash-to-dock"' "$SRC_DIR/metadata.json" >/dev/null

echo "[GeniusROS] Auditing prefs.js GSettings keys against schema..."
python3 - "$SRC_DIR/prefs.js" "$SRC_DIR/schemas/org.gnome.shell.extensions.dash-to-dock.gschema.xml" <<'PY'
import re, sys, xml.etree.ElementTree as ET

prefs = open(sys.argv[1]).read()
tree = ET.parse(sys.argv[2])
schema_keys = {k.attrib["name"] for k in tree.findall(".//key")}
candidates = set(re.findall(r"'([a-z][a-z0-9-]+)'", prefs))
ignore = {
    "preferences-desktop-display-symbolic", "destructive-action",
    "notify::rgba", "notify::active", "notify::selected",
    "clicked", "active", "value", "auto", "light", "dark",
    "org.gnome.shell.extensions.dash-to-dock",
}
missing = sorted(c for c in (candidates - ignore) if "-" in c and c not in schema_keys)
if missing:
    print("ERROR: Missing GSettings keys in prefs.js:", missing, file=sys.stderr)
    sys.exit(1)
print("[GeniusROS] All prefs.js GSettings keys verified.")
PY
