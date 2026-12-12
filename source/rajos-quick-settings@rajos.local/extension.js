import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class RajOSQuickSettingsExtension extends Extension {
    enable() {
        this._settings = this.getSettings('org.gnome.shell.extensions.rajos-quick-settings');
        const qs = Main.panel.statusArea.quickSettings;
        if (!qs?.menu)
            return;

        this._menu = qs.menu;
        this._stylesheetPath = GLib.build_filenamev([
            GLib.get_tmp_dir(),
            `geniusros-quick-settings-${GLib.get_user_name()}.css`,
        ]);
        this._stylesheetFile = Gio.File.new_for_path(this._stylesheetPath);
        this._loadedTheme = null;
        this._applying = false;

        const gridLayout = this._menu._grid?.layout_manager;
        this._origColSpacing = gridLayout?.column_spacing ?? 6;
        this._origRowSpacing = gridLayout?.row_spacing ?? 6;

        this._menu.box.add_style_class_name('geniusros-quick-settings');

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
            return [28, 30, 38];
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
        }
    }

    _apply() {
        if (!this._settings || !this._menu || this._applying)
            return;

        this._applying = true;
        try {
            this._applyInternal();
        } finally {
            this._applying = false;
        }
    }

    _applyInternal() {
        const opacity = Math.max(0.0, Math.min(1.0, this._settings.get_double('background-opacity')));
        const customBg = this._settings.get_boolean('custom-background-color');
        const bgStr = this._settings.get_string('background-color');
        const radius = Math.max(0, Math.min(36, this._settings.get_int('border-radius')));
        const showBorder = this._settings.get_boolean('show-border');
        const borderWidth = Math.max(1, this._settings.get_int('border-width'));
        const borderColor = this._settings.get_string('border-color');
        const menuWidth = Math.max(300, Math.min(600, this._settings.get_int('menu-width')));
        const menuPadding = Math.max(4, Math.min(36, this._settings.get_int('menu-padding')));
        const tileRadius = Math.max(0, Math.min(28, this._settings.get_int('tile-radius')));
        const tileSpacing = Math.max(0, Math.min(24, this._settings.get_int('tile-spacing')));
        const tilePadding = Math.max(0, Math.min(24, this._settings.get_int('tile-padding')));
        const tileActiveColor = this._settings.get_string('tile-active-color');
        const tileInactiveColor = this._settings.get_string('tile-inactive-color');
        const sliderActiveColor = this._settings.get_string('slider-active-color');
        const sliderTrackColor = this._settings.get_string('slider-track-color');
        const sliderHeight = Math.max(2, Math.min(16, this._settings.get_int('slider-height')));

        let bgCss;
        if (opacity <= 0.0) {
            bgCss = 'transparent';
        } else {
            const [r, g, b] = customBg ? this._parseRgb(bgStr) : [28, 30, 38];
            bgCss = `rgba(${r}, ${g}, ${b}, ${opacity})`;
        }

        const borderCss = showBorder
            ? `${borderWidth}px solid ${borderColor}`
            : 'none';

        const css = `
.geniusros-quick-settings.popup-menu-boxpointer .popup-menu-content,
.geniusros-quick-settings {
    background-color: ${bgCss} !important;
    border-radius: ${radius}px !important;
    border: ${borderCss} !important;
    padding: ${menuPadding}px !important;
    width: ${menuWidth}px !important;
}

.geniusros-quick-settings .quick-settings-grid {
    spacing-rows: ${tileSpacing}px !important;
    spacing-columns: ${tileSpacing}px !important;
}

.geniusros-quick-settings .quick-toggle,
.geniusros-quick-settings .quick-toggle-has-menu {
    border-radius: ${tileRadius}px !important;
}

.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle:ltr {
    border-radius: ${tileRadius}px 0 0 ${tileRadius}px !important;
}

.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle:rtl {
    border-radius: 0 ${tileRadius}px ${tileRadius}px 0 !important;
}

.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle:ltr:last-child,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle:rtl:last-child {
    border-radius: ${tileRadius}px !important;
}

.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle-menu-button:ltr {
    border-radius: 0 ${tileRadius}px ${tileRadius}px 0 !important;
}

.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle-menu-button:rtl {
    border-radius: ${tileRadius}px 0 0 ${tileRadius}px !important;
}

.geniusros-quick-settings .quick-toggle {
    background-color: ${tileInactiveColor} !important;
    padding: ${tilePadding}px !important;
}

.geniusros-quick-settings .quick-toggle-has-menu {
    background-color: ${tileInactiveColor} !important;
}

.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle {
    background-color: transparent !important;
    padding: ${tilePadding}px !important;
}

.geniusros-quick-settings .quick-toggle:checked,
.geniusros-quick-settings .quick-toggle:checked:hover,
.geniusros-quick-settings .quick-toggle:checked:active,
.geniusros-quick-settings .quick-toggle:checked:focus,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle:checked,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle:checked:hover,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle:checked:active,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle:checked:focus,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle-menu-button:checked,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle-menu-button:checked:hover,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle-menu-button:checked:active,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle-menu-button:checked:focus {
    background-color: ${tileActiveColor} !important;
    box-shadow: none !important;
}

.geniusros-quick-settings .quick-toggle:focus,
.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle-menu-button:focus {
    box-shadow: inset 0 0 0 2px ${tileActiveColor} !important;
}

.geniusros-quick-settings .quick-toggle-has-menu .quick-toggle-separator,
.geniusros-quick-settings .quick-toggle-has-menu:checked .quick-toggle-separator {
    background-color: rgba(255, 255, 255, 0.25) !important;
    width: 1px !important;
}

.geniusros-quick-settings .quick-slider .slider {
    -barlevel-height: ${sliderHeight}px !important;
    -barlevel-background-color: ${sliderTrackColor} !important;
    -barlevel-active-background-color: ${sliderActiveColor} !important;
}
`;

        this._unloadStylesheet();
        GLib.file_set_contents(this._stylesheetPath, css);

        const theme = St.ThemeContext.get_for_stage(global.stage).get_theme();
        if (theme) {
            theme.load_stylesheet(this._stylesheetFile);
            this._loadedTheme = theme;
        }

        const gridLayout = this._menu._grid?.layout_manager;
        if (gridLayout) {
            gridLayout.column_spacing = tileSpacing;
            gridLayout.row_spacing = tileSpacing;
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

        if (this._menu) {
            this._menu.box.remove_style_class_name('geniusros-quick-settings');
            const gridLayout = this._menu._grid?.layout_manager;
            if (gridLayout) {
                gridLayout.column_spacing = this._origColSpacing;
                gridLayout.row_spacing = this._origRowSpacing;
            }
            this._menu = null;
        }
        this._stylesheetFile = null;
        this._settings = null;
    }
}
