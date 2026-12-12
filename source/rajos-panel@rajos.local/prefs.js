import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {
    ExtensionPreferences,
    gettext as _,
} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class RajOSPanelPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings('org.gnome.shell.extensions.rajos-panel');
        window.set_default_size(580, 660);

        const page = new Adw.PreferencesPage({
            title: _('GeniusROS Panel'),
            icon_name: 'preferences-desktop-display-symbolic',
        });
        window.add(page);

        // Appearance
        const appearanceGroup = new Adw.PreferencesGroup({
            title: _('Appearance'),
        });
        page.add(appearanceGroup);

        appearanceGroup.add(this._createDoubleSpinRow(
            settings, 'background-opacity', _('Background Opacity'), 0.0, 1.0, 0.05, 2
        ));
        appearanceGroup.add(this._createIntSpinRow(
            settings, 'border-radius', _('Corner Radius (px)'), 0, 32, 1
        ));
        appearanceGroup.add(this._createSwitchRow(
            settings, 'custom-background-color', _('Use Custom Background Color')
        ));

        const bgColorRow = new Adw.ActionRow({title: _('Background Color')});
        const bgColorBtn = new Gtk.ColorDialogButton({
            dialog: new Gtk.ColorDialog({with_alpha: false}),
            valign: Gtk.Align.CENTER,
        });
        const bgRgba = new Gdk.RGBA();
        if (bgRgba.parse(settings.get_string('background-color')))
            bgColorBtn.set_rgba(bgRgba);
        bgColorBtn.connect('notify::rgba', () => {
            settings.set_string('background-color', bgColorBtn.get_rgba().to_string());
        });
        bgColorRow.add_suffix(bgColorBtn);
        appearanceGroup.add(bgColorRow);

        appearanceGroup.add(this._createSwitchRow(
            settings, 'show-border', _('Show Outer Border')
        ));
        appearanceGroup.add(this._createIntSpinRow(
            settings, 'border-width', _('Border Width (px)'), 1, 6, 1
        ));

        const borderColorRow = new Adw.ActionRow({title: _('Border Color')});
        const borderColorBtn = new Gtk.ColorDialogButton({
            dialog: new Gtk.ColorDialog({with_alpha: true}),
            valign: Gtk.Align.CENTER,
        });
        const borderRgba = new Gdk.RGBA();
        if (borderRgba.parse(settings.get_string('border-color')))
            borderColorBtn.set_rgba(borderRgba);
        borderColorBtn.connect('notify::rgba', () => {
            settings.set_string('border-color', borderColorBtn.get_rgba().to_string());
        });
        borderColorRow.add_suffix(borderColorBtn);
        appearanceGroup.add(borderColorRow);

        // Position and Size
        const layoutGroup = new Adw.PreferencesGroup({
            title: _('Position and Size'),
        });
        page.add(layoutGroup);

        layoutGroup.add(this._createSwitchRow(
            settings, 'panel-visible', _('Show Top Panel')
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'panel-height', _('Panel Height (px)'), 20, 64, 2
        ));
        layoutGroup.add(this._createSwitchRow(
            settings, 'floating-mode', _('Floating Panel Mode')
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'floating-margin', _('Floating Margin (px)'), 0, 32, 1
        ));

        // Reset
        const resetGroup = new Adw.PreferencesGroup({
            title: _('Reset'),
        });
        page.add(resetGroup);

        const resetRow = new Adw.ActionRow({
            title: _('Restore Default Settings'),
        });
        const resetBtn = new Gtk.Button({
            label: _('Reset'),
            valign: Gtk.Align.CENTER,
            css_classes: ['destructive-action'],
        });
        resetBtn.connect('clicked', () => {
            const keys = [
                'panel-visible', 'panel-height', 'custom-background-color',
                'background-color', 'background-opacity', 'floating-mode',
                'floating-margin', 'border-radius', 'show-border',
                'border-width', 'border-color',
            ];
            for (const key of keys)
                settings.reset(key);
        });
        resetRow.add_suffix(resetBtn);
        resetGroup.add(resetRow);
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
