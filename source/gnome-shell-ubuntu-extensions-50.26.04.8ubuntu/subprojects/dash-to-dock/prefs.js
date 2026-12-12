import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {
    ExtensionPreferences,
    gettext as _,
} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class RajOSDockPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings('org.gnome.shell.extensions.dash-to-dock');
        window.set_default_size(640, 720);

        const page = new Adw.PreferencesPage({
            title: _('GeniusROS Dock'),
            icon_name: 'preferences-desktop-display-symbolic',
        });
        window.add(page);

        // 1. Appearance
        const appearanceGroup = new Adw.PreferencesGroup({
            title: _('Appearance'),
            description: _('Customize the visual style of the floating taskbar'),
        });
        page.add(appearanceGroup);

        appearanceGroup.add(this._createDoubleSpinRow(
            settings, 'background-opacity', _('Background Opacity'),
            0.0, 1.0, 0.05, 2
        ));
        appearanceGroup.add(this._createIntSpinRow(
            settings, 'border-radius', _('Corner Radius (px)'),
            0, 36, 1
        ));
        appearanceGroup.add(this._createSwitchRow(
            settings, 'custom-background-color', _('Use Custom Background Color')
        ));

        const colorRow = new Adw.ActionRow({title: _('Background Color')});
        const colorButton = new Gtk.ColorDialogButton({
            dialog: new Gtk.ColorDialog({with_alpha: false}),
            valign: Gtk.Align.CENTER,
        });
        const rgba = new Gdk.RGBA();
        if (rgba.parse(settings.get_string('background-color')))
            colorButton.set_rgba(rgba);
        colorButton.connect('notify::rgba', () => {
            const c = colorButton.get_rgba();
            settings.set_string('background-color', c.to_string());
        });
        colorRow.add_suffix(colorButton);
        appearanceGroup.add(colorRow);

        appearanceGroup.add(this._createSwitchRow(
            settings, 'show-border', _('Show Outer Border')
        ));
        appearanceGroup.add(this._createSwitchRow(
            settings, 'show-shadow', _('Show Elevation Shadow')
        ));

        const themeModes = ['auto', 'light', 'dark'];
        appearanceGroup.add(this._createComboRow(
            settings, 'theme-mode', _('Theme Mode'),
            [_('Automatic'), _('Light'), _('Dark')],
            themeModes
        ));

        // 2. Layout
        const layoutGroup = new Adw.PreferencesGroup({
            title: _('Layout'),
            description: _('Adjust positioning, spacing, and icon sizing'),
        });
        page.add(layoutGroup);

        const positions = ['BOTTOM', 'LEFT', 'RIGHT', 'TOP'];
        layoutGroup.add(this._createComboRow(
            settings, 'dock-position', _('Dock Position'),
            [_('Bottom'), _('Left'), _('Right'), _('Top')],
            positions
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'floating-margin', _('Floating Margin (px)'),
            0, 48, 1
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'dash-max-icon-size', _('Icon Size (px)'),
            16, 96, 2
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'icon-padding', _('Icon Padding (px)'),
            0, 24, 1
        ));
        layoutGroup.add(this._createIntSpinRow(
            settings, 'icon-spacing', _('Icon Spacing (px)'),
            0, 32, 1
        ));

        const dynamicWidthRow = new Adw.SwitchRow({
            title: _('Dynamic Width'),
            subtitle: _('Size taskbar to fit visible applications'),
        });
        dynamicWidthRow.set_active(!settings.get_boolean('extend-height'));
        dynamicWidthRow.connect('notify::active', () => {
            settings.set_boolean('extend-height', !dynamicWidthRow.get_active());
        });
        settings.connect('changed::extend-height', () => {
            dynamicWidthRow.set_active(!settings.get_boolean('extend-height'));
        });
        layoutGroup.add(dynamicWidthRow);

        // 3. Animations
        const animGroup = new Adw.PreferencesGroup({
            title: _('Animations'),
            description: _('Configure hover and launch transitions'),
        });
        page.add(animGroup);

        animGroup.add(this._createSwitchRow(
            settings, 'hover-animation-enabled', _('Enable Hover Animation')
        ));
        animGroup.add(this._createDoubleSpinRow(
            settings, 'hover-scale', _('Hover Enlargement'),
            1.0, 1.5, 0.05, 2
        ));
        animGroup.add(this._createIntSpinRow(
            settings, 'hover-lift', _('Hover Lift Distance (px)'),
            0, 20, 1
        ));
        animGroup.add(this._createIntSpinRow(
            settings, 'hover-duration', _('Animation Duration (ms)'),
            50, 500, 10
        ));

        // 4. Behavior
        const behaviorGroup = new Adw.PreferencesGroup({
            title: _('Behavior'),
            description: _('Control auto-hide and visible dock items'),
        });
        page.add(behaviorGroup);

        behaviorGroup.add(this._createSwitchRow(
            settings, 'dock-fixed', _('Always Visible')
        ));
        behaviorGroup.add(this._createSwitchRow(
            settings, 'intellihide', _('Intelligent Auto-Hide')
        ));
        behaviorGroup.add(this._createComboRow(
            settings, 'intellihide-mode', _('Intelligent Hide Mode'),
            [_('Focus Application Windows'), _('All Windows'), _('Maximized Windows')],
            ['FOCUS_APPLICATION_WINDOWS', 'ALL_WINDOWS', 'MAXIMIZED_WINDOWS']
        ));
        behaviorGroup.add(this._createSwitchRow(
            settings, 'autohide', _('Screen-Edge Auto-Hide')
        ));
        behaviorGroup.add(this._createSwitchRow(
            settings, 'autohide-in-fullscreen', _('Hide in Fullscreen')
        ));
        behaviorGroup.add(this._createDoubleSpinRow(
            settings, 'show-delay', _('Show Delay (s)'), 0.0, 2.0, 0.05, 2
        ));
        behaviorGroup.add(this._createDoubleSpinRow(
            settings, 'hide-delay', _('Hide Delay (s)'), 0.0, 2.0, 0.05, 2
        ));
        behaviorGroup.add(this._createDoubleSpinRow(
            settings, 'animation-time', _('Dock Slide Duration (s)'), 0.05, 1.0, 0.05, 2
        ));
        behaviorGroup.add(this._createSwitchRow(
            settings, 'require-pressure-to-show', _('Require Edge Pressure')
        ));
        behaviorGroup.add(this._createDoubleSpinRow(
            settings, 'pressure-threshold', _('Pressure Threshold'), 10.0, 500.0, 10.0, 0
        ));
        behaviorGroup.add(this._createSwitchRow(
            settings, 'show-running', _('Show Running Applications')
        ));
        behaviorGroup.add(this._createSwitchRow(
            settings, 'show-trash', _('Show Trash')
        ));
        behaviorGroup.add(this._createSwitchRow(
            settings, 'show-mounts', _('Show Mounted Drives')
        ));
        behaviorGroup.add(this._createSwitchRow(
            settings, 'show-show-apps-button', _('Show Application Launcher')
        ));

        // 5. Reset
        const resetGroup = new Adw.PreferencesGroup({
            title: _('Reset'),
        });
        page.add(resetGroup);

        const resetRow = new Adw.ActionRow({
            title: _('Restore Default Settings'),
            subtitle: _('Reset all RajOS Dock preferences to their defaults'),
        });
        const resetBtn = new Gtk.Button({
            label: _('Reset'),
            valign: Gtk.Align.CENTER,
            css_classes: ['destructive-action'],
        });
        resetBtn.connect('clicked', () => {
            const keys = [
                'background-opacity', 'border-radius', 'custom-background-color',
                'background-color', 'show-border', 'show-shadow', 'theme-mode',
                'dock-position', 'floating-margin', 'dash-max-icon-size',
                'icon-padding', 'icon-spacing', 'extend-height',
                'hover-animation-enabled', 'hover-scale', 'hover-lift',
                'hover-duration', 'dock-fixed', 'intellihide', 'intellihide-mode',
                'autohide', 'autohide-in-fullscreen', 'show-delay', 'hide-delay',
                'animation-time', 'require-pressure-to-show', 'pressure-threshold',
                'show-running', 'show-trash', 'show-mounts', 'show-show-apps-button',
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

    _createComboRow(settings, key, title, labels, values) {
        const row = new Adw.ComboRow({
            title,
            model: Gtk.StringList.new(labels),
        });
        const current = settings.get_string(key);
        const idx = values.indexOf(current);
        if (idx >= 0)
            row.set_selected(idx);
        row.connect('notify::selected', () => {
            const selected = values[row.get_selected()];
            if (selected !== undefined)
                settings.set_string(key, selected);
        });
        settings.connect(`changed::${key}`, () => {
            const newIdx = values.indexOf(settings.get_string(key));
            if (newIdx >= 0 && row.get_selected() !== newIdx)
                row.set_selected(newIdx);
        });
        return row;
    }
}
