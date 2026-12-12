import Clutter from 'gi://Clutter';
import Cogl from 'gi://Cogl';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class RajOSPanelExtension extends Extension {
    enable() {
        this._settings = this.getSettings('org.gnome.shell.extensions.rajos-panel');
        this._origPanelStyle = Main.panel.get_style();
        this._origPanelBoxStyle = Main.layoutManager.panelBox.get_style();
        this._origHeight = Main.panel.height;
        this._origVisible = Main.layoutManager.panelBox.visible;

        this._changedId = this._settings.connect('changed', () => this._apply());
        this._apply();
    }

    _parseRgb(colorStr) {
        const Color = Clutter.Color ?? Cogl.Color;
        const [ok, color] = Color.from_string(colorStr);
        if (!ok)
            return [24, 26, 32];
        return [color.red, color.green, color.blue];
    }

    _apply() {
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

        const paddingCss = margin > 0 ? `padding: ${margin}px ${margin}px 0px ${margin}px; ` : '';
        Main.layoutManager.panelBox.set_style(
            `${paddingCss}background-color: transparent; border: none; box-shadow: none;`
        );

        Main.panel.set_height(height);
        Main.panel.set_style(
            `background-color: ${bgCss}; ` +
            `border-radius: ${radius}px; ` +
            `border: ${borderCss};`
        );
    }

    disable() {
        if (this._changedId) {
            this._settings.disconnect(this._changedId);
            this._changedId = 0;
        }
        Main.layoutManager.panelBox.visible = this._origVisible ?? true;
        Main.panel.visible = this._origVisible ?? true;
        Main.layoutManager.panelBox.set_style(this._origPanelBoxStyle ?? null);
        Main.panel.set_style(this._origPanelStyle ?? null);
        Main.panel.set_height(this._origHeight ?? -1);
        this._settings = null;
    }
}
