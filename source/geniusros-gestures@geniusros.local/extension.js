import Clutter from 'gi://Clutter';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Screenshot from 'resource:///org/gnome/shell/ui/screenshot.js';
import * as SystemActions from 'resource:///org/gnome/shell/misc/systemActions.js';
import * as Util from 'resource:///org/gnome/shell/misc/util.js';

const SHORTCUT_KEYS = [
    'kb-open-files',
    'kb-open-settings',
    'kb-show-desktop',
    'kb-lock-screen',
    'kb-run-dialog',
    'kb-system-search',
    'kb-quick-settings',
    'kb-notifications',
    'kb-overview',
    'kb-screenshot',
    'kb-minimize-all',
    'kb-ws-create',
    'kb-ws-prev',
    'kb-ws-next',
    'kb-ws-close',
    'kb-sys-monitor',
];

export default class GeniusROSGesturesExtension extends Extension {
    enable() {
        this._settings = this.getSettings('org.gnome.shell.extensions.geniusros-gestures');
        this._activeFingers = 0;
        this._dx = 0;
        this._dy = 0;
        this._desktopHidden = false;

        this._capturedEventId = global.stage.connect('captured-event',
            (_stage, event) => this._onCapturedEvent(event));

        this._registeredKeys = [];
        this._presetChangedId = this._settings.connect('changed::shortcut-preset',
            () => this._syncKeybindings());
        this._syncKeybindings();
    }

    _syncKeybindings() {
        this._removeKeybindings();
        const preset = this._settings?.get_string('shortcut-preset') ?? 'windows';
        if (preset === 'gnome')
            return;

        for (const key of SHORTCUT_KEYS) {
            try {
                Main.wm.addKeybinding(
                    key,
                    this._settings,
                    Meta.KeyBindingFlags.NONE,
                    Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
                    () => this._runShortcut(key)
                );
                this._registeredKeys.push(key);
            } catch (_e) {
                // Skip conflicting bindings safely without crashing shell
            }
        }
    }

    _removeKeybindings() {
        for (const key of this._registeredKeys ?? []) {
            try {
                Main.wm.removeKeybinding(key);
            } catch (_e) {
                // Ignore if already removed
            }
        }
        this._registeredKeys = [];
    }

    _runShortcut(key) {
        switch (key) {
        case 'kb-open-files':
            Util.spawn(['nautilus']);
            break;
        case 'kb-open-settings':
            Util.spawn(['gnome-control-center']);
            break;
        case 'kb-show-desktop':
            this._runAction('show-desktop', 'down');
            break;
        case 'kb-lock-screen':
            SystemActions.getDefault().activateLockScreen();
            break;
        case 'kb-run-dialog':
            Main.openRunDialog();
            break;
        case 'kb-system-search':
            Main.overview.show();
            break;
        case 'kb-quick-settings':
            this._runAction('quick-settings', 'up');
            break;
        case 'kb-notifications':
            this._runAction('notifications', 'down');
            break;
        case 'kb-overview':
            this._runAction('overview', 'up');
            break;
        case 'kb-screenshot':
            this._runAction('screenshot', 'up');
            break;
        case 'kb-minimize-all': {
            const ws = global.workspace_manager.get_active_workspace();
            ws.list_windows().filter(w => !w.is_skip_taskbar()).forEach(w => w.minimize());
            this._desktopHidden = true;
            break;
        }
        case 'kb-ws-create': {
            const mgr = global.workspace_manager;
            const ws = mgr.append_new_workspace(true, global.get_current_time());
            ws?.activate(global.get_current_time());
            break;
        }
        case 'kb-ws-prev':
            this._runAction('switch-workspaces', 'left');
            break;
        case 'kb-ws-next':
            this._runAction('switch-workspaces', 'right');
            break;
        case 'kb-ws-close': {
            const mgr = global.workspace_manager;
            if (mgr.n_workspaces > 1) {
                const active = mgr.get_active_workspace();
                const neighbor = active.get_neighbor(Meta.MotionDirection.LEFT) ??
                    active.get_neighbor(Meta.MotionDirection.RIGHT);
                neighbor?.activate(global.get_current_time());
                mgr.remove_workspace(active, global.get_current_time());
            }
            break;
        }
        case 'kb-sys-monitor':
            Util.spawn(['gnome-system-monitor']);
            break;
        default:
            break;
        }
    }

    _onCapturedEvent(event) {
        if (!this._settings?.get_boolean('enabled'))
            return Clutter.EVENT_PROPAGATE;

        if (event.type() !== Clutter.EventType.TOUCHPAD_SWIPE)
            return Clutter.EVENT_PROPAGATE;

        const fingers = event.get_touchpad_gesture_finger_count?.() ?? 0;
        if (fingers !== 3 && fingers !== 4)
            return Clutter.EVENT_PROPAGATE;

        const phase = event.get_gesture_phase();
        if (phase === Clutter.TouchpadGesturePhase.BEGIN) {
            this._activeFingers = fingers;
            this._dx = 0;
            this._dy = 0;
            return Clutter.EVENT_PROPAGATE;
        }

        if (phase === Clutter.TouchpadGesturePhase.UPDATE && fingers === this._activeFingers) {
            const [dx, dy] = event.get_gesture_motion_delta();
            const sens = Math.max(0.2, Math.min(3.0, this._settings.get_double('sensitivity')));
            this._dx += dx * sens;
            this._dy += dy * sens;
            return Clutter.EVENT_PROPAGATE;
        }

        if (phase === Clutter.TouchpadGesturePhase.CANCEL) {
            this._activeFingers = 0;
            this._dx = 0;
            this._dy = 0;
            return Clutter.EVENT_PROPAGATE;
        }

        if (phase === Clutter.TouchpadGesturePhase.END && fingers === this._activeFingers) {
            const threshold = Math.max(20, Math.min(300, this._settings.get_int('activation-threshold')));
            const natural = this._settings.get_boolean('natural-direction');
            const dx = natural ? -this._dx : this._dx;
            const dy = natural ? -this._dy : this._dy;
            const absX = Math.abs(dx);
            const absY = Math.abs(dy);

            this._activeFingers = 0;
            this._dx = 0;
            this._dy = 0;

            if (Math.max(absX, absY) < threshold)
                return Clutter.EVENT_PROPAGATE;

            const dir = absX >= absY
                ? (dx > 0 ? 'right' : 'left')
                : (dy > 0 ? 'down' : 'up');

            const prefix = `swipe${fingers}-${dir}`;
            if (!this._settings.get_boolean(`${prefix}-enabled`))
                return Clutter.EVENT_PROPAGATE;

            const action = this._settings.get_string(`${prefix}-action`);
            if (!action || action === 'none')
                return Clutter.EVENT_PROPAGATE;

            this._runAction(action, dir);
            return Clutter.EVENT_STOP;
        }

        return Clutter.EVENT_PROPAGATE;
    }

    _runAction(action, dir) {
        const win = global.display.focus_window;
        switch (action) {
        case 'overview':
            Main.overview.toggle();
            break;
        case 'app-launcher':
            Main.overview.showApps();
            break;
        case 'notifications':
            Main.panel.statusArea.dateMenu?.menu?.toggle();
            break;
        case 'quick-settings':
            Main.panel.statusArea.quickSettings?.menu?.toggle();
            break;
        case 'screenshot':
            Screenshot.showScreenshotUI?.();
            break;
        case 'switch-workspaces': {
            const mgr = global.workspace_manager;
            const active = mgr.get_active_workspace();
            const target = dir === 'left'
                ? active.get_neighbor(Meta.MotionDirection.LEFT)
                : active.get_neighbor(Meta.MotionDirection.RIGHT);
            if (target && target !== active)
                target.activate(global.get_current_time());
            break;
        }
        case 'switch-apps': {
            const ws = global.workspace_manager.get_active_workspace();
            const wins = ws.list_windows().filter(w => !w.is_skip_taskbar());
            if (wins.length > 1) {
                const idx = wins.indexOf(win);
                const next = dir === 'left'
                    ? (idx - 1 + wins.length) % wins.length
                    : (idx + 1) % wins.length;
                wins[next].activate(global.get_current_time());
            }
            break;
        }
        case 'show-desktop': {
            const ws = global.workspace_manager.get_active_workspace();
            const wins = ws.list_windows().filter(w => !w.is_skip_taskbar());
            if (!this._desktopHidden) {
                wins.forEach(w => w.minimize());
                this._desktopHidden = true;
            } else {
                wins.forEach(w => w.unminimize());
                this._desktopHidden = false;
            }
            break;
        }
        case 'maximize':
            if (win) {
                if (win.get_maximized?.() === Meta.MaximizeFlags.BOTH)
                    win.unmaximize();
                else
                    win.maximize();
            }
            break;
        case 'minimize':
            win?.minimize();
            break;
        default:
            break;
        }
    }

    disable() {
        this._removeKeybindings();
        if (this._presetChangedId) {
            this._settings?.disconnect(this._presetChangedId);
            this._presetChangedId = 0;
        }
        if (this._capturedEventId) {
            global.stage.disconnect(this._capturedEventId);
            this._capturedEventId = 0;
        }
        this._activeFingers = 0;
        this._dx = 0;
        this._dy = 0;
        this._settings = null;
    }
}
