import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {
    ExtensionPreferences,
    gettext as _,
} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class GeniusROSNotificationsPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings('org.gnome.shell.extensions.geniusros-notifications');
        window.set_default_size(600, 760);

        const page = new Adw.PreferencesPage({
            title: _('GeniusROS Notifications'),
            icon_name: 'preferences-system-notifications-symbolic',
        });
        window.add(page);

        const generalGroup = new Adw.PreferencesGroup({title: _('General')});
        page.add(generalGroup);
        generalGroup.add(this._createSwitchRow(
            settings, 'enable-customization', _('Enable Custom Styling')
        ));

        const appearanceGroup = new Adw.PreferencesGroup({title: _('Appearance')});
        page.add(appearanceGroup);
        appearanceGroup.add(this._createColorRow(settings, 'background-color', _('Background Color'), false));
        appearanceGroup.add(this._createDoubleSpinRow(settings, 'background-opacity', _('Background Opacity'), 0.0, 1.0, 0.05, 2));
        appearanceGroup.add(this._createIntSpinRow(settings, 'border-radius', _('Corner Radius (px)'), 0, 36, 1));
        appearanceGroup.add(this._createSwitchRow(settings, 'show-border', _('Show Outer Border')));
        appearanceGroup.add(this._createIntSpinRow(settings, 'border-width', _('Border Width (px)'), 1, 6, 1));
        appearanceGroup.add(this._createColorRow(settings, 'border-color', _('Border Color'), true));
        appearanceGroup.add(this._createIntSpinRow(settings, 'popup-width', _('Popup Width (px)'), 480, 1100, 10));
        appearanceGroup.add(this._createIntSpinRow(settings, 'popup-padding', _('Inner Padding (px)'), 4, 36, 2));
        appearanceGroup.add(this._createIntSpinRow(settings, 'popup-spacing', _('Inner Spacing (px)'), 0, 28, 1));
        appearanceGroup.add(this._createSwitchRow(settings, 'show-shadow', _('Show Elevation Shadow')));

        const cardsGroup = new Adw.PreferencesGroup({title: _('Notification Cards')});
        page.add(cardsGroup);
        cardsGroup.add(this._createIntSpinRow(settings, 'card-radius', _('Card Corner Radius (px)'), 0, 28, 1));
        cardsGroup.add(this._createColorRow(settings, 'card-background-color', _('Card Background Color'), false));
        cardsGroup.add(this._createDoubleSpinRow(settings, 'card-background-opacity', _('Card Opacity'), 0.0, 1.0, 0.05, 2));
        cardsGroup.add(this._createIntSpinRow(settings, 'card-spacing', _('Card Spacing (px)'), 0, 24, 1));
        cardsGroup.add(this._createColorRow(settings, 'card-hover-color', _('Card Hover Color'), true));
        cardsGroup.add(this._createColorRow(settings, 'card-active-color', _('Card Pressed Color'), true));
        cardsGroup.add(this._createIntSpinRow(settings, 'card-icon-size', _('Application Icon Size (px)'), 16, 48, 2));

        const calGroup = new Adw.PreferencesGroup({title: _('Calendar')});
        page.add(calGroup);
        calGroup.add(this._createColorRow(settings, 'calendar-background-color', _('Calendar Background'), true));
        calGroup.add(this._createColorRow(settings, 'accent-color', _('Accent / Selected Date Color'), true));
        calGroup.add(this._createIntSpinRow(settings, 'calendar-radius', _('Calendar Corner Radius (px)'), 0, 28, 1));
        calGroup.add(this._createIntSpinRow(settings, 'calendar-spacing', _('Calendar Spacing (px)'), 0, 16, 1));

        const mediaGroup = new Adw.PreferencesGroup({title: _('Media Controls')});
        page.add(mediaGroup);
        mediaGroup.add(this._createIntSpinRow(settings, 'media-artwork-radius', _('Album Artwork Radius (px)'), 0, 24, 1));

        const bannerGroup = new Adw.PreferencesGroup({title: _('Notification Banners')});
        page.add(bannerGroup);
        bannerGroup.add(this._createColorRow(settings, 'banner-background-color', _('Banner Background Color'), false));
        bannerGroup.add(this._createDoubleSpinRow(settings, 'banner-background-opacity', _('Banner Opacity'), 0.0, 1.0, 0.05, 2));
        bannerGroup.add(this._createIntSpinRow(settings, 'banner-radius', _('Banner Corner Radius (px)'), 0, 36, 1));
        bannerGroup.add(this._createSwitchRow(settings, 'banner-show-border', _('Show Banner Border')));
        bannerGroup.add(this._createIntSpinRow(settings, 'banner-border-width', _('Banner Border Width (px)'), 1, 6, 1));
        bannerGroup.add(this._createColorRow(settings, 'banner-border-color', _('Banner Border Color'), true));
        bannerGroup.add(this._createIntSpinRow(settings, 'banner-width', _('Banner Width (px)'), 260, 720, 10));
        bannerGroup.add(this._createIntSpinRow(settings, 'banner-padding', _('Banner Padding (px)'), 4, 32, 2));
        bannerGroup.add(this._createSwitchRow(settings, 'banner-show-shadow', _('Show Banner Shadow')));
        bannerGroup.add(this._createColorRow(settings, 'banner-title-color', _('Banner Title Color'), true));
        bannerGroup.add(this._createColorRow(settings, 'banner-body-color', _('Banner Message Color'), true));
        bannerGroup.add(this._createColorRow(settings, 'banner-close-bg-color', _('Close Button Background'), true));

        const resetGroup = new Adw.PreferencesGroup({title: _('Reset')});
        page.add(resetGroup);
        const resetRow = new Adw.ActionRow({title: _('Restore Default Settings')});
        const resetBtn = new Gtk.Button({
            label: _('Reset'),
            valign: Gtk.Align.CENTER,
            css_classes: ['destructive-action'],
        });
        resetBtn.connect('clicked', () => {
            const keys = [
                'enable-customization', 'background-color', 'background-opacity',
                'border-radius', 'show-border', 'border-width', 'border-color',
                'popup-width', 'popup-padding', 'popup-spacing', 'show-shadow',
                'card-radius', 'card-background-color', 'card-background-opacity',
                'card-spacing', 'card-hover-color', 'card-active-color', 'card-icon-size',
                'calendar-background-color', 'accent-color', 'calendar-radius', 'calendar-spacing',
                'media-artwork-radius',
                'banner-background-color', 'banner-background-opacity', 'banner-radius',
                'banner-show-border', 'banner-border-width', 'banner-border-color',
                'banner-width', 'banner-padding', 'banner-show-shadow',
                'banner-title-color', 'banner-body-color', 'banner-close-bg-color',
            ];
            for (const key of keys)
                settings.reset(key);
        });
        resetRow.add_suffix(resetBtn);
        resetGroup.add(resetRow);
    }

    _createColorRow(settings, key, title, withAlpha) {
        const row = new Adw.ActionRow({title});
        const btn = new Gtk.ColorDialogButton({
            dialog: new Gtk.ColorDialog({with_alpha: withAlpha}),
            valign: Gtk.Align.CENTER,
        });
        const rgba = new Gdk.RGBA();
        if (rgba.parse(settings.get_string(key)))
            btn.set_rgba(rgba);
        btn.connect('notify::rgba', () => {
            settings.set_string(key, btn.get_rgba().to_string());
        });
        settings.connect(`changed::${key}`, () => {
            const updated = new Gdk.RGBA();
            if (updated.parse(settings.get_string(key)))
                btn.set_rgba(updated);
        });
        row.add_suffix(btn);
        return row;
    }

    _createSwitchRow(settings, key, title) {
        const row = new Adw.SwitchRow({title});
        settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
        return row;
    }

    _createIntSpinRow(settings, key, title, lower, upper, step) {
        const row = new Adw.SpinRow({
            title,
            adjustment: new Gtk.Adjustment({
                lower,
                upper,
                step_increment: step,
                value: settings.get_int(key),
            }),
        });
        settings.bind(key, row.adjustment, 'value', Gio.SettingsBindFlags.DEFAULT);
        return row;
    }

    _createDoubleSpinRow(settings, key, title, lower, upper, step, digits) {
        const row = new Adw.SpinRow({
            title,
            digits,
            adjustment: new Gtk.Adjustment({
                lower,
                upper,
                step_increment: step,
                value: settings.get_double(key),
            }),
        });
        settings.bind(key, row.adjustment, 'value', Gio.SettingsBindFlags.DEFAULT);
        return row;
    }
}
