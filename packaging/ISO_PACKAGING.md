# GeniusROS Production Packaging & ISO Notes (Steps 21 & 23)

## 1. Preventing Duplicate Docks in Production
Ubuntu enables `ubuntu-dock@ubuntu.com` via session defaults (`ubuntu` mode).
For the GeniusROS ISO, **do not uninstall** `ubuntu-dock` packages blindly if upstream metapackages depend on them — instead, override the session defaults declaratively:

1. Ship [99_geniusros-desktop.gschema.override](99_geniusros-desktop.gschema.override) in `/usr/share/glib-2.0/schemas/`.
   - Sets `disabled-extensions=['ubuntu-dock@ubuntu.com']`.
   - Sets `enabled-extensions=['rajos-dock@rajos.local', 'rajos-panel@rajos.local', 'rajos-quick-settings@rajos.local', 'geniusros-notifications@geniusros.local', 'geniusros-gestures@geniusros.local']`.
   - Because `99_` sorts after Ubuntu's `10_` / `20_` overrides, package updates to `ubuntu-dock` will **never** re-enable it for default sessions.
2. Compile schemas in package `postinst`:
   ```bash
   glib-compile-schemas /usr/share/glib-2.0/schemas/
   ```
3. **Custom Session Mode (Recommended for Step 21):** Ship `/usr/share/gnome-shell/modes/geniusros.json` with `enabledExtensions` listing only the GeniusROS extensions (leaving `ubuntu-dock@ubuntu.com` out entirely).

## 2. Ubuntu Dock Dependency Audit (Read-Only)
- Checked `apt-cache rdepends --installed gnome-shell-extension-ubuntu-dock`: no other installed packages depend on it as a hard runtime dependency.
- Keeping the package installed (while disabled via `99_geniusros-desktop.gschema.override`) preserves clean Ubuntu security updates **and** gives an instant fallback.

## 3. Recovery Mechanism if GeniusROS Dock Fails
If `rajos-dock@rajos.local` fails to load:
- Users can still press `Super` (native GNOME Activities overview & application launcher are untouched).
- Emergency CLI fallback to re-enable Ubuntu Dock:
  ```bash
  gnome-extensions disable rajos-dock@rajos.local
  gnome-extensions enable ubuntu-dock@ubuntu.com
  ```

## 4. User Preferences Upgrade Safety
- GSettings schemas and paths are kept stable across upgrades, so user customizations in `~/.config/dconf/user` persist across package updates.
- Future migration of redundant Ubuntu Desktop settings (e.g. `org.gnome.shell.extensions.ubuntu-dock`) into **GeniusROS Control Center** should read/write a single canonical schema without deleting user keys.
