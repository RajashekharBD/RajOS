import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class RajOSPanelExtension extends Extension {
    enable() {
        this._settings = this.getSettings('org.gnome.shell.extensions.rajos-panel');
        this._origVisible = Main.layoutManager.panelBox.visible;
        this._stylesheetPath = GLib.build_filenamev([
            GLib.get_tmp_dir(),
            `geniusros-panel-${GLib.get_user_name()}.css`,
        ]);
        this._stylesheetFile = Gio.File.new_for_path(this._stylesheetPath);
        this._loadedTheme = null;
        this._applying = false;

        Main.layoutManager.panelBox.add_style_class_name('geniusros-panel-box');
        Main.panel.add_style_class_name('geniusros-panel');

        this._changedId = this._settings.connect('changed', () => this._apply());
        this._themeChangedId = St.ThemeContext.get_for_stage(global.stage).connect(
            'changed', () => {
                if (this._applying)
                    return;
                const currentTheme = St.ThemeContext.get_for_stage(global.stage).get_theme();
                if (currentTheme && currentTheme !== this._loadedTheme)
                    this._apply();
            });

        this._apply();
    }

    _parseRgb(colorStr) {
        const Color = Clutter.Color ?? Cogl.Color;
        const [ok, color] = Color.from_string(colorStr);
        if (!ok)
            return [24, 26, 32];
        return [color.red, color.green, color.blue];
    }

    _unloadStylesheet() {
        if (this._loadedTheme && this._stylesheetFile) {
            try {
                this._loadedTheme.unload_stylesheet(this._stylesheetFile);
            } catch (_e) {
                // Theme may already be disposed during shell teardown
            }
            this._loadedTheme = null;
        this._applying = false;
        }
    }

    _apply() {
        if (!this._settings || this._applying)
            return;

        this._applying = true;
        try {
            this._applyInternal();
        } finally {
            this._applying = false;
        }
    }

    _applyInternal() {

        const visible = this._settings.get_boolean('panel-visible');
        Main.layoutManager.panelBox.visible = visible;
        Main.panel.visible = visible;
        if (!visible)
            return;

        const height = Math.max(20, this._settings.get_int('panel-height'));
        const opacity = Math.max(0.0, Math.min(1.0, this._settings.get_double('background-opacity')));
        const customBg = this._settings.get_boolean('custom-background-color');
        const bgStr = this._settings.get_string('background-color');
        const floating = this._settings.get_boolean('floating-mode');
        const margin = floating ? Math.max(0, this._settings.get_int('floating-margin')) : 0;
        const radius = floating ? Math.max(0, Math.min(32, this._settings.get_int('border-radius'))) : 0;
        const showBorder = this._settings.get_boolean('show-border');
        const borderWidth = Math.max(1, this._settings.get_int('border-width'));
        const borderColor = this._settings.get_string('border-color');

        let bgCss;
        if (opacity <= 0.0) {
            bgCss = 'transparent';
        } else {
            const [r, g, b] = customBg ? this._parseRgb(bgStr) : [24, 26, 32];
            bgCss = `rgba(${r}, ${g}, ${b}, ${opacity})`;
        }

        const borderCss = showBorder
            ? `${borderWidth}px solid ${borderColor}`
            : 'none';

        const css = `
#panelBox.geniusros-panel-box {
    padding: ${margin}px ${margin}px 0px ${margin}px !important;
    background-color: transparent !important;
    border: none !important;
    box-shadow: none !important;
}

#panel.geniusros-panel,
#panel.geniusros-panel:overview,
#panel.geniusros-panel.solid {
    height: ${height}px !important;
    background-color: ${bgCss} !important;
    border-radius: ${radius}px !important;
    border: ${borderCss} !important;
    box-shadow: none !important;
}
`;

        this._unloadStylesheet();
        GLib.file_set_contents(this._stylesheetPath, css);

        const theme = St.ThemeContext.get_for_stage(global.stage).get_theme();
        if (theme) {
            theme.load_stylesheet(this._stylesheetFile);
            this._loadedTheme = theme;
        }
    }

    disable() {
        if (this._changedId) {
            this._settings.disconnect(this._changedId);
            this._changedId = 0;
        }
        if (this._themeChangedId) {
            St.ThemeContext.get_for_stage(global.stage).disconnect(this._themeChangedId);
            this._themeChangedId = 0;
        }

        this._unloadStylesheet();
        if (this._stylesheetPath) {
            try {
                GLib.unlink(this._stylesheetPath);
            } catch (_e) {
                // Ignore if already removed
            }
            this._stylesheetPath = null;
        }

        Main.layoutManager.panelBox.remove_style_class_name('geniusros-panel-box');
        Main.panel.remove_style_class_name('geniusros-panel');
        Main.layoutManager.panelBox.visible = this._origVisible ?? true;
        Main.panel.visible = this._origVisible ?? true;
        this._stylesheetFile = null;
        this._settings = null;
    }
}
