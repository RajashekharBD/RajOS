import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import {LauncherAppsGrid, getCategories} from './launcherApps.js';
import {LauncherSearchBar} from './launcherSearch.js';
import {LauncherFooter} from './launcherPower.js';

export class RajOSLauncher {
    constructor(settings) {
        this._settings = settings;
        this._isOpen = false;
        this._grab = null;
        this._categoryButtons = [];

        this.actor = new St.BoxLayout({
            name: 'rajosLauncher',
            style_class: 'rajos-launcher',
            vertical: true,
            reactive: true,
            visible: false,
        });

        this._searchBar = new LauncherSearchBar(
            q => this._appsGrid.setSearchQuery(q),
            () => this._appsGrid.launchFirstMatch(),
            () => this.close()
        );
        this.actor.add_child(this._searchBar.entry);

        this._categoryBar = new St.BoxLayout({
            style_class: 'rajos-launcher-categories',
            x_expand: true,
        });
        for (const cat of getCategories()) {
            const btn = new St.Button({
                label: cat,
                style_class: 'rajos-launcher-category-btn',
                can_focus: true,
            });
            if (cat === 'All')
                btn.add_style_class_name('active');
            btn.connect('clicked', () => {
                for (const b of this._categoryButtons)
                    b.remove_style_class_name('active');
                btn.add_style_class_name('active');
                this._appsGrid.setCategory(cat);
            });
            this._categoryButtons.push(btn);
            this._categoryBar.add_child(btn);
        }
        this.actor.add_child(this._categoryBar);

        this._appsGrid = new LauncherAppsGrid(() => this.close());
        this.actor.add_child(this._appsGrid.actor);

        this._footer = new LauncherFooter(() => this.close());
        this.actor.add_child(this._footer.actor);

        this._capturedEventId = 0;
        this._keyPressId = this.actor.connect('key-press-event', (_actor, event) => {
            if (event.get_key_symbol() === Clutter.KEY_Escape) {
                this.close();
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });

        Main.layoutManager.addTopChrome(this.actor);
    }

    _applyStyle() {
        const width = this._settings.get_int('launcher-width');
        const height = this._settings.get_int('launcher-height');
        const opacity = this._settings.get_double('launcher-opacity');
        const radius = this._settings.get_int('launcher-radius');
        const themeMode = this._settings.get_string('theme-mode');

        this.actor.remove_style_class_name('rajos-light');
        this.actor.remove_style_class_name('rajos-dark');
        if (themeMode === 'light')
            this.actor.add_style_class_name('rajos-light');
        else if (themeMode === 'dark')
            this.actor.add_style_class_name('rajos-dark');

        const isLight = themeMode === 'light';
        const rgb = isLight ? '248, 249, 252' : '24, 26, 32';
        this.actor.set_size(width, height);
        this.actor.set_style(
            `border-radius: ${radius}px; ` +
            `background-color: rgba(${rgb}, ${opacity});`
        );
    }

    toggle(monitorIndex, dockPosition, dockBox) {
        if (this._isOpen)
            this.close();
        else
            this.open(monitorIndex, dockPosition, dockBox);
    }

    open(monitorIndex, dockPosition, dockBox) {
        if (this._isOpen)
            return;

        this._applyStyle();
        this._appsGrid.ensureLoaded();
        this._searchBar.clear();

        const workArea = Main.layoutManager.getWorkAreaForMonitor(monitorIndex);
        const w = Math.max(320, Math.min(this._settings.get_int('launcher-width'), workArea.width - 16));
        const h = Math.max(280, Math.min(this._settings.get_int('launcher-height'), workArea.height - 16));
        this.actor.set_size(w, h);
        const margin = Math.max(12, this._settings.get_int('floating-margin') || 12);

        let x = workArea.x + Math.round((workArea.width - w) / 2);
        let y = workArea.y + Math.round((workArea.height - h) / 2);

        if (dockPosition === St.Side.BOTTOM)
            y = (dockBox?.y ?? (workArea.y + workArea.height)) - h - margin;
        else if (dockPosition === St.Side.TOP)
            y = (dockBox ? dockBox.y + dockBox.height : workArea.y) + margin;
        else if (dockPosition === St.Side.LEFT)
            x = (dockBox ? dockBox.x + dockBox.width : workArea.x) + margin;
        else if (dockPosition === St.Side.RIGHT)
            x = (dockBox?.x ?? (workArea.x + workArea.width)) - w - margin;

        // Clamp within monitor workArea to prevent clipping
        x = Math.max(workArea.x + 8, Math.min(x, workArea.x + workArea.width - w - 8));
        y = Math.max(workArea.y + 8, Math.min(y, workArea.y + workArea.height - h - 8));

        this.actor.set_position(x, y);
        this.actor.opacity = 0;
        this.actor.translation_y = dockPosition === St.Side.TOP ? -10 : 10;
        this.actor.show();
        this._isOpen = true;

        this._grab = Main.pushModal(this.actor, {actionMode: Shell.ActionMode.POPUP});
        this._capturedEventId = global.stage.connect('captured-event', (_stage, event) => {
            if (event.type() === Clutter.EventType.BUTTON_PRESS) {
                const [ex, ey] = event.get_coords();
                const [ax, ay] = this.actor.get_transformed_position();
                const [aw, ah] = this.actor.get_transformed_size();
                if (ex < ax || ex > ax + aw || ey < ay || ey > ay + ah) {
                    this.close();
                    return Clutter.EVENT_STOP;
                }
            }
            return Clutter.EVENT_PROPAGATE;
        });

        if (!St.Settings.get().enable_animations) {
            this.actor.opacity = 255;
            this.actor.translation_y = 0;
            this._searchBar.focus();
            return;
        }

        if (this._openIdleId) {
            GLib.source_remove(this._openIdleId);
            this._openIdleId = 0;
        }
        this._openIdleId = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this._openIdleId = 0;
            if (!this._isOpen)
                return GLib.SOURCE_REMOVE;
            this.actor.ease({
                opacity: 255,
                translation_y: 0,
                duration: 160,
                mode: Clutter.AnimationMode.EASE_OUT_QUAD,
                onComplete: () => this._searchBar.focus(),
            });
            return GLib.SOURCE_REMOVE;
        });
    }

    close() {
        if (this._openIdleId) {
            GLib.source_remove(this._openIdleId);
            this._openIdleId = 0;
        }
        if (!this._isOpen)
            return;
        this._isOpen = false;

        if (this._capturedEventId) {
            global.stage.disconnect(this._capturedEventId);
            this._capturedEventId = 0;
        }
        if (this._grab) {
            Main.popModal(this._grab);
            this._grab = null;
        }

        this.actor.ease({
            opacity: 0,
            duration: 130,
            mode: Clutter.AnimationMode.EASE_OUT_QUAD,
            onComplete: () => this.actor.hide(),
        });
    }

    destroy() {
        this.close();
        if (this._keyPressId) {
            this.actor.disconnect(this._keyPressId);
            this._keyPressId = 0;
        }
        Main.layoutManager.removeChrome(this.actor);
        this._searchBar.destroy();
        this._appsGrid.destroy();
        this._footer.destroy();
        this.actor.destroy();
    }
}
