import Clutter from 'gi://Clutter';
import St from 'gi://St';

export class LauncherSearchBar {
    constructor(onQueryChanged, onActivateFirst, onEscape) {
        this._onQueryChanged = onQueryChanged;
        this._onActivateFirst = onActivateFirst;
        this._onEscape = onEscape;

        this.entry = new St.Entry({
            style_class: 'rajos-launcher-search',
            hint_text: 'Search applications...',
            can_focus: true,
            x_expand: true,
        });

        this._searchIcon = new St.Icon({
            icon_name: 'edit-find-symbolic',
            style_class: 'rajos-launcher-search-icon',
        });
        this.entry.set_primary_icon(this._searchIcon);

        this._text = this.entry.get_clutter_text();
        this._textChangedId = this._text.connect('text-changed', () => {
            this._onQueryChanged?.(this.entry.get_text());
        });
        this._activateId = this._text.connect('activate', () => {
            this._onActivateFirst?.();
        });
        this._keyPressId = this._text.connect('key-press-event', (_actor, event) => {
            if (event.get_key_symbol() === Clutter.KEY_Escape) {
                if (this.entry.get_text().length > 0) {
                    this.entry.set_text('');
                } else {
                    this._onEscape?.();
                }
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });
    }

    focus() {
        this.entry.grab_key_focus();
    }

    clear() {
        this.entry.set_text('');
    }

    destroy() {
        if (this._text) {
            this._text.disconnect(this._textChangedId);
            this._text.disconnect(this._activateId);
            this._text.disconnect(this._keyPressId);
        }
        this.entry.destroy();
    }
}
