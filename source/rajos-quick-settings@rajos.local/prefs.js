import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {
    ExtensionPreferences,
    gettext as _,
} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class RajOSQuickSettingsPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings('org.gnome.shell.extensions.rajos-quick-settings');
        window.set_default_size(580, 740);

        const page = new Adw.PreferencesPage({
            title: _('GeniusROS Quick Settings'),
            icon_name: 'preferences-system-symbolic',
        });
        window.add(page);

        const appearanceGroup = new Adw.PreferencesGroup({
            title: _('Appearance'),
        });
        page.add(appearanceGroup);

        appearanceGroup.add(this._createDoubleSpinRow(
            settings, 'background-opacity', _('Background Opacity'), 0.0, 1.0, 0.05, 2
        ));
        appearanceGroup.add(this._createIntSpinRow(
            settings, 'border-radius', _('Menu Corner Radius (px)'), 0, 36, 1
        ));
        appearanceGroup.add(this._createSwitchRow(
            settings, 'custom-background-color', _('Use Custom Background Color')
        ));
        appearanceGroup.add(this._createColorRow(
            settings, 'background-color', _('Background Color'), false
        ));
        appearanceGroup.add(this._createSwitchRow(
            settings, 'show-border', _('Show Outer Border')
        ));
        appearanceGroup.add(this._createIntSpinRow(
            settings, 'border-width', _('Border Width (px)'), 1, 6, 1
        ));
        appearanceGroup.add(this._createColorRow(
            settings, 'border-color', _('Border Color'), true
        ));

        const layoutGroup = new Adw.PreferencesGroup({
            title: _('Layout & Tiles'),
        });
        page.add(layoutGroup);

        layoutGroup.add(this._createIntSpinRow(
            settings, 'menu-width', _('Menu Width (px)'), 300, 600, 10
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'menu-padding', _('Menu Padding (px)'), 4, 36, 2
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'tile-radius', _('Tile Corner Radius (px)'), 0, 28, 1
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'tile-spacing', _('Tile Spacing (px)'), 0, 24, 1
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'tile-padding', _('Tile Padding (px)'), 0, 24, 1
        ));
        layoutGroup.add(this._createColorRow(
            settings, 'tile-active-color', _('Active Tile Color'), true
        ));
        layoutGroup.add(this._createColorRow(
            settings, 'tile-inactive-color', _('Inactive Tile Color'), true
        ));

        const sliderGroup = new Adw.PreferencesGroup({
            title: _('Sliders'),
        });
        page.add(sliderGroup);

        sliderGroup.add(this._createIntSpinRow(
            settings, 'slider-height', _('Slider Track Height (px)'), 2, 16, 1
        ));
        sliderGroup.add(this._createColorRow(
            settings, 'slider-active-color', _('Slider Active Color'), true
        ));
        sliderGroup.add(this._createColorRow(
            settings, 'slider-track-color', _('Slider Track Color'), true
        ));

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
                'custom-background-color', 'background-color', 'background-opacity',
                'border-radius', 'show-border', 'border-width', 'border-color',
                'menu-width', 'menu-padding', 'tile-radius', 'tile-spacing',
                'tile-padding', 'tile-active-color', 'tile-inactive-color',
                'slider-active-color', 'slider-track-color', 'slider-height',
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
