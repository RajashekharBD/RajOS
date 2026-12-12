import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class GeniusROSNotificationsExtension extends Extension {
    enable() {
        this._settings = this.getSettings('org.gnome.shell.extensions.geniusros-notifications');
        const dateMenu = Main.panel.statusArea.dateMenu;
        if (!dateMenu?.menu)
            return;

        this._menu = dateMenu.menu;
        this._stylesheetPath = GLib.build_filenamev([
            GLib.get_tmp_dir(),
            `geniusros-notifications-${GLib.get_user_name()}.css`,
        ]);
        this._stylesheetFile = Gio.File.new_for_path(this._stylesheetPath);
        this._loadedTheme = null;
        this._applying = false;

        this._menu.box.add_style_class_name('geniusros-notifications');
        this._bannerBin = Main.messageTray?._bannerBin ?? null;
        if (this._bannerBin)
            this._bannerBin.add_style_class_name('geniusros-banner-bin');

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

    _parseRgb(colorStr, fallback = [28, 30, 38]) {
        const Color = Clutter.Color ?? Cogl.Color;
        const [ok, color] = Color.from_string(colorStr);
        if (!ok)
            return fallback;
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
        this._unloadStylesheet();

        if (!this._settings.get_boolean('enable-customization')) {
            this._menu.box.remove_style_class_name('geniusros-notifications');
            if (this._bannerBin)
                this._bannerBin.remove_style_class_name('geniusros-banner-bin');
            return;
        }
        this._menu.box.add_style_class_name('geniusros-notifications');
        if (this._bannerBin)
            this._bannerBin.add_style_class_name('geniusros-banner-bin');

        const bgOpacity = Math.max(0.0, Math.min(1.0, this._settings.get_double('background-opacity')));
        const [br, bg, bb] = this._parseRgb(this._settings.get_string('background-color'));
        const bgCss = bgOpacity <= 0.0 ? 'transparent' : `rgba(${br}, ${bg}, ${bb}, ${bgOpacity})`;

        const radius = Math.max(0, Math.min(36, this._settings.get_int('border-radius')));
        const showBorder = this._settings.get_boolean('show-border');
        const borderWidth = Math.max(1, this._settings.get_int('border-width'));
        const borderColor = this._settings.get_string('border-color');
        const borderCss = showBorder ? `${borderWidth}px solid ${borderColor}` : 'none';
        const shadowCss = this._settings.get_boolean('show-shadow')
            ? '0 10px 30px rgba(0, 0, 0, 0.4)'
            : 'none';

        const popupWidth = Math.max(480, Math.min(1100, this._settings.get_int('popup-width')));
        const popupPadding = Math.max(4, Math.min(36, this._settings.get_int('popup-padding')));
        const popupSpacing = Math.max(0, Math.min(28, this._settings.get_int('popup-spacing')));

        const cardRadius = Math.max(0, Math.min(28, this._settings.get_int('card-radius')));
        const cardOpacity = Math.max(0.0, Math.min(1.0, this._settings.get_double('card-background-opacity')));
        const [cr, cg, cb] = this._parseRgb(this._settings.get_string('card-background-color'), [42, 45, 56]);
        const cardBgCss = cardOpacity <= 0.0 ? 'transparent' : `rgba(${cr}, ${cg}, ${cb}, ${cardOpacity})`;
        const cardSpacing = Math.max(0, Math.min(24, this._settings.get_int('card-spacing')));
        const cardHover = this._settings.get_string('card-hover-color');
        const cardActive = this._settings.get_string('card-active-color');
        const cardIconSize = Math.max(16, Math.min(48, this._settings.get_int('card-icon-size')));

        const calBg = this._settings.get_string('calendar-background-color');
        const accent = this._settings.get_string('accent-color');
        const calRadius = Math.max(0, Math.min(28, this._settings.get_int('calendar-radius')));
        const calSpacing = Math.max(0, Math.min(16, this._settings.get_int('calendar-spacing')));

        const artworkRadius = Math.max(0, Math.min(24, this._settings.get_int('media-artwork-radius')));

        const bannerOpacity = Math.max(0.0, Math.min(1.0, this._settings.get_double('banner-background-opacity')));
        const [bnr, bng, bnb] = this._parseRgb(this._settings.get_string('banner-background-color'), [34, 37, 46]);
        const bannerBgCss = bannerOpacity <= 0.0 ? 'transparent' : `rgba(${bnr}, ${bng}, ${bnb}, ${bannerOpacity})`;
        const bannerRadius = Math.max(0, Math.min(36, this._settings.get_int('banner-radius')));
        const bannerBorderCss = this._settings.get_boolean('banner-show-border')
            ? `${Math.max(1, this._settings.get_int('banner-border-width'))}px solid ${this._settings.get_string('banner-border-color')}`
            : 'none';
        const bannerWidth = Math.max(260, Math.min(720, this._settings.get_int('banner-width')));
        const bannerPadding = Math.max(4, Math.min(32, this._settings.get_int('banner-padding')));
        const bannerShadowCss = this._settings.get_boolean('banner-show-shadow')
            ? '0 8px 24px rgba(0, 0, 0, 0.35)'
            : 'none';
        const bannerTitleColor = this._settings.get_string('banner-title-color');
        const bannerBodyColor = this._settings.get_string('banner-body-color');
        const bannerCloseBg = this._settings.get_string('banner-close-bg-color');

        const css = `
.geniusros-notifications.popup-menu-boxpointer .popup-menu-content,
.geniusros-notifications {
    background-color: ${bgCss} !important;
    border-radius: ${radius}px !important;
    border: ${borderCss} !important;
    box-shadow: ${shadowCss} !important;
    padding: ${popupPadding}px !important;
    spacing: ${popupSpacing}px !important;
    width: ${popupWidth}px !important;
}

.geniusros-notifications .message-view {
    spacing: ${cardSpacing}px !important;
}

.geniusros-notifications .message,
.geniusros-notifications .media-message {
    background-color: ${cardBgCss} !important;
    border-radius: ${cardRadius}px !important;
    border: none !important;
}

.geniusros-notifications .message:hover,
.geniusros-notifications .media-message:hover {
    background-color: ${cardHover} !important;
}

.geniusros-notifications .message:active,
.geniusros-notifications .media-message:active {
    background-color: ${cardActive} !important;
}

.geniusros-notifications .message:focus {
    box-shadow: inset 0 0 0 2px ${accent} !important;
}

.geniusros-notifications .message-icon {
    icon-size: ${cardIconSize}px !important;
}

.geniusros-notifications .message-list-clear-button {
    border-radius: ${Math.max(6, Math.round(cardRadius * 0.7))}px !important;
    background-color: ${cardBgCss} !important;
}

.geniusros-notifications .message-list-clear-button:hover {
    background-color: ${cardHover} !important;
}

.geniusros-notifications .calendar,
.geniusros-notifications .datemenu-today-button,
.geniusros-notifications .events-button,
.geniusros-notifications .world-clocks-button,
.geniusros-notifications .weather-button {
    background-color: ${calBg} !important;
    border-radius: ${calRadius}px !important;
    spacing: ${calSpacing}px !important;
}

.geniusros-notifications .calendar .calendar-day:selected,
.geniusros-notifications .calendar .calendar-today {
    background-color: ${accent} !important;
    color: #ffffff !important;
}

.geniusros-notifications .calendar .calendar-today:focus,
.geniusros-notifications .calendar .calendar-day:focus {
    box-shadow: inset 0 0 0 2px ${accent} !important;
}

.geniusros-notifications .media-message-cover-icon {
    border-radius: ${artworkRadius}px !important;
}

.geniusros-notifications .message-media-control {
    border-radius: 999px !important;
}

.geniusros-notifications .message-media-control:hover {
    background-color: ${cardHover} !important;
}

.geniusros-notifications .message-media-control:active {
    background-color: ${accent} !important;
}

.geniusros-banner-bin .notification-banner {
    background-color: ${bannerBgCss} !important;
    border-radius: ${bannerRadius}px !important;
    border: ${bannerBorderCss} !important;
    box-shadow: ${bannerShadowCss} !important;
    width: ${bannerWidth}px !important;
    padding: ${bannerPadding}px !important;
}

.geniusros-banner-bin .notification-banner .message-title {
    color: ${bannerTitleColor} !important;
}

.geniusros-banner-bin .notification-banner .message-body,
.geniusros-banner-bin .notification-banner .message-content {
    color: ${bannerBodyColor} !important;
}

.geniusros-banner-bin .notification-banner .message-close-button {
    background-color: ${bannerCloseBg} !important;
    border-radius: 999px !important;
}

.geniusros-banner-bin .notification-banner .message-close-button:hover {
    background-color: ${accent} !important;
}
`;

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

        if (this._menu) {
            this._menu.box.remove_style_class_name('geniusros-notifications');
            this._menu = null;
        }
        if (this._bannerBin) {
            this._bannerBin.remove_style_class_name('geniusros-banner-bin');
            this._bannerBin = null;
        }
        this._stylesheetFile = null;
        this._settings = null;
    }
}
