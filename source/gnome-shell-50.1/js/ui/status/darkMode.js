import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from '../main.js';

import {QuickToggle, SystemIndicator} from '../quickSettings.js';

const DarkModeToggle = GObject.registerClass(
class DarkModeToggle extends QuickToggle {
    _init() {
        super._init({
            title: _('Dark Style'),
            iconName: 'dark-mode-symbolic',
        });

        this._settings = new Gio.Settings({
            schema_id: 'org.gnome.desktop.interface',
        });
        this._changedId = this._settings.connect('changed::color-scheme',
            () => this._sync());

        St.Settings.get().connect('notify::gtk-theme', () => this._sync());
        St.Settings.get().connect('notify::accent-color', () => this._sync());

        this.connectObject(
            'destroy', () => this._settings.run_dispose(),
            'clicked', () => this._toggleMode(),
            this);
        this._sync();
    }

    _toggleMode() {
        Main.layoutManager.screenTransition.run();
        const preferDark = !this.checked;
        this._settings.set_string('color-scheme',
            this.checked ? 'default' : 'prefer-dark');

        if (St.Settings.get().gtkTheme === 'Yaru')
            this._setYaruSettings(preferDark);
    }

    _setYaruSettings(preferDark) {
        const currentlyDark =
            this._settings.get_string('gtk-theme').endsWith('-dark') &&
            this._settings.get_string('icon-theme').endsWith('-dark');

        if (currentlyDark !== preferDark) {
            const themeVariant = Main.getYaruVariantFromAccent();
            const newTheme = `Yaru${
                themeVariant !== 'default' ? `-${themeVariant}` : ''}${
                preferDark ? '-dark' : ''}`;

            this._settings.set_string('gtk-theme', newTheme);
            this._settings.set_string('icon-theme', newTheme);
        }

        const schemaSource = Gio.SettingsSchemaSource.get_default();
        const geditSchema = schemaSource.lookup('org.gnome.gedit.preferences.editor', true);

        if (geditSchema) {
            const geditSettings = Gio.Settings.new_full(geditSchema, null, null);
            const geditScheme = geditSettings.get_user_value('scheme')?.unpack();

            if (geditScheme?.startsWith('Yaru') &&
                geditScheme.endsWith('-dark') !== preferDark)
                geditSettings.set_string('scheme', `Yaru${preferDark ? '-dark' : ''}`);
        }
    }

    _sync() {
        const colorScheme = this._settings.get_string('color-scheme');
        const checked = colorScheme === 'prefer-dark';
        if (this.checked !== checked)
            this.set({checked});
    }
});

export const Indicator = GObject.registerClass(
class Indicator extends SystemIndicator {
    _init() {
        super._init();

        this.quickSettingsItems.push(new DarkModeToggle());
    }
});
