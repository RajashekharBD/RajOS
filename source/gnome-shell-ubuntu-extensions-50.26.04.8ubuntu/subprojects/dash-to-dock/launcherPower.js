import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';

import * as SystemActions from 'resource:///org/gnome/shell/misc/systemActions.js';

export class LauncherFooter {
    constructor(onActionTriggered) {
        this._onActionTriggered = onActionTriggered;
        this._systemActions = SystemActions.getDefault();

        this.actor = new St.BoxLayout({
            style_class: 'rajos-launcher-footer',
            x_expand: true,
        });

        const userBox = new St.BoxLayout({
            style_class: 'rajos-launcher-user',
            x_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        const avatar = new St.Icon({
            icon_name: 'avatar-default-symbolic',
            icon_size: 20,
            style_class: 'rajos-launcher-user-icon',
        });
        const userName = GLib.get_real_name() || GLib.get_user_name();
        const userLabel = new St.Label({
            text: userName,
            style_class: 'rajos-launcher-user-name',
            y_align: Clutter.ActorAlign.CENTER,
        });
        userBox.add_child(avatar);
        userBox.add_child(userLabel);
        this.actor.add_child(userBox);

        const powerBox = new St.BoxLayout({
            style_class: 'rajos-launcher-power-box',
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._addPowerButton(powerBox, 'system-lock-screen-symbolic', 'Lock', () => {
            this._systemActions.activateLockScreen();
        });
        this._addPowerButton(powerBox, 'system-log-out-symbolic', 'Log Out', () => {
            this._systemActions.activateLogout();
        });
        this._addPowerButton(powerBox, 'system-reboot-symbolic', 'Restart', () => {
            this._systemActions.activateRestart();
        });
        this._addPowerButton(powerBox, 'system-shutdown-symbolic', 'Power Off', () => {
            this._systemActions.activatePowerOff();
        });
        this.actor.add_child(powerBox);
    }

    _addPowerButton(container, iconName, tooltip, callback) {
        const btn = new St.Button({
            style_class: 'rajos-launcher-power-btn',
            can_focus: true,
            accessible_name: tooltip,
            child: new St.Icon({icon_name: iconName, icon_size: 16}),
        });
        btn.connect('clicked', () => {
            this._onActionTriggered?.();
            callback();
        });
        container.add_child(btn);
    }

    destroy() {
        this.actor.destroy();
    }
}
