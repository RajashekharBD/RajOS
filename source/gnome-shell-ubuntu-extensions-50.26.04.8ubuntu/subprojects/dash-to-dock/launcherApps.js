import Clutter from 'gi://Clutter';
import Shell from 'gi://Shell';
import St from 'gi://St';

import * as AppFavorites from 'resource:///org/gnome/shell/ui/appFavorites.js';

const CATEGORY_MATCHERS = {
    All: () => true,
    Internet: cats => /Network|WebBrowser|Email|Chat/.test(cats),
    Office: cats => /Office|TextEditor|Spreadsheet|Presentation/.test(cats),
    Media: cats => /AudioVideo|Audio|Video|Graphics|Photography/.test(cats),
    System: cats => /System|Settings|PackageManager/.test(cats),
    Utilities: cats => /Utility|Accessibility|Development/.test(cats),
};

export function getCategories() {
    return Object.keys(CATEGORY_MATCHERS);
}

export class LauncherAppsGrid {
    constructor(onAppLaunched) {
        this._onAppLaunched = onAppLaunched;
        this._apps = [];
        this._loaded = false;
        this._currentCategory = 'All';
        this._searchQuery = '';

        this.actor = new St.ScrollView({
            style_class: 'rajos-launcher-scroll',
            hscrollbar_policy: St.PolicyType.NEVER,
            vscrollbar_policy: St.PolicyType.AUTOMATIC,
            x_expand: true,
            y_expand: true,
        });

        this._content = new St.BoxLayout({
            vertical: true,
            style_class: 'rajos-launcher-content',
            x_expand: true,
        });
        this.actor.set_child(this._content);

        this._pinnedLabel = new St.Label({
            text: 'Pinned',
            style_class: 'rajos-launcher-section-title',
        });
        this._pinnedGrid = new St.Widget({
            style_class: 'rajos-launcher-grid',
            layout_manager: new Clutter.GridLayout({
                column_spacing: 8,
                row_spacing: 8,
                column_homogeneous: true,
            }),
        });

        this._allLabel = new St.Label({
            text: 'Applications',
            style_class: 'rajos-launcher-section-title',
        });
        this._allGrid = new St.Widget({
            style_class: 'rajos-launcher-grid',
            layout_manager: new Clutter.GridLayout({
                column_spacing: 8,
                row_spacing: 8,
                column_homogeneous: true,
            }),
        });

        this._content.add_child(this._pinnedLabel);
        this._content.add_child(this._pinnedGrid);
        this._content.add_child(this._allLabel);
        this._content.add_child(this._allGrid);
    }

    ensureLoaded() {
        if (this._loaded)
            return;
        this._loaded = true;
        this.reload();
    }

    reload() {
        const appSys = Shell.AppSystem.get_default();
        this._apps = appSys.get_installed()
            .filter(appInfo => appInfo.should_show())
            .map(appInfo => appSys.lookup_app(appInfo.get_id()))
            .filter(Boolean)
            .sort((a, b) => a.get_name().localeCompare(b.get_name()));
        this.refresh();
    }

    setCategory(category) {
        this._currentCategory = category;
        this.refresh();
    }

    setSearchQuery(query) {
        this._searchQuery = query.trim().toLowerCase();
        this.refresh();
    }

    launchFirstMatch() {
        const matches = this._getFilteredApps();
        if (matches.length > 0) {
            matches[0].activate();
            this._onAppLaunched?.();
            return true;
        }
        return false;
    }

    _getFilteredApps() {
        const matcher = CATEGORY_MATCHERS[this._currentCategory] ?? CATEGORY_MATCHERS.All;
        return this._apps.filter(app => {
            const info = app.get_app_info();
            const cats = info?.get_categories() ?? '';
            if (!matcher(cats))
                return false;
            if (!this._searchQuery)
                return true;
            const name = app.get_name()?.toLowerCase() ?? '';
            const desc = app.get_description()?.toLowerCase() ?? '';
            return name.includes(this._searchQuery) || desc.includes(this._searchQuery);
        });
    }

    refresh() {
        this._clearGrid(this._pinnedGrid);
        this._clearGrid(this._allGrid);

        const showPinned = !this._searchQuery && this._currentCategory === 'All';
        const favs = showPinned ? AppFavorites.getAppFavorites().getFavorites() : [];
        const hasPinned = showPinned && favs.length > 0;
        this._pinnedLabel.visible = hasPinned;
        this._pinnedGrid.visible = hasPinned;

        if (hasPinned)
            this._populateGrid(this._pinnedGrid, favs, 5);

        const filtered = this._getFilteredApps();
        this._allLabel.text = this._searchQuery
            ? (filtered.length > 0 ? `Search Results (${filtered.length})` : 'No applications found')
            : this._currentCategory === 'All'
                ? 'All Applications'
                : this._currentCategory;
        this._allGrid.visible = filtered.length > 0;
        if (filtered.length > 0)
            this._populateGrid(this._allGrid, filtered, 5);
    }

    _clearGrid(grid) {
        grid.destroy_all_children();
    }

    _populateGrid(grid, apps, columns) {
        const layout = grid.layout_manager;
        apps.forEach((app, index) => {
            const btn = this._createAppTile(app);
            layout.attach(btn, index % columns, Math.floor(index / columns), 1, 1);
        });
    }

    _createAppTile(app) {
        const box = new St.BoxLayout({
            vertical: true,
            style_class: 'rajos-launcher-tile-box',
            x_align: Clutter.ActorAlign.CENTER,
        });
        const icon = app.create_icon_texture(42);
        const label = new St.Label({
            text: app.get_name(),
            style_class: 'rajos-launcher-tile-label',
            x_align: Clutter.ActorAlign.CENTER,
        });
        box.add_child(icon);
        box.add_child(label);

        const button = new St.Button({
            style_class: 'rajos-launcher-tile',
            child: box,
            can_focus: true,
            x_expand: true,
        });
        button.connect('clicked', () => {
            app.activate();
            this._onAppLaunched?.();
        });
        return button;
    }

    destroy() {
        this.actor.destroy();
    }
}
