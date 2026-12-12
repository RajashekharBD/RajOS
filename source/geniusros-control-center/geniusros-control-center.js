#!/usr/bin/env -S gjs -m
import Adw from 'gi://Adw?version=1';
import Gdk from 'gi://Gdk?version=4.0';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Gtk from 'gi://Gtk?version=4.0';
import System from 'system';

const SCHEMAS = {
    dock: 'org.gnome.shell.extensions.dash-to-dock',
    panel: 'org.gnome.shell.extensions.rajos-panel',
    qs: 'org.gnome.shell.extensions.rajos-quick-settings',
    notif: 'org.gnome.shell.extensions.geniusros-notifications',
    gestures: 'org.gnome.shell.extensions.geniusros-gestures',
    desktop: 'org.gnome.desktop.interface',
};

const DOCK_RESET_KEYS = [
    'background-opacity', 'border-radius', 'custom-background-color',
    'background-color', 'show-border', 'show-shadow', 'theme-mode',
    'dock-position', 'floating-margin', 'dash-max-icon-size',
    'icon-padding', 'icon-spacing', 'extend-height',
    'hover-animation-enabled', 'hover-scale', 'hover-lift', 'hover-duration',
    'dock-fixed', 'intellihide', 'intellihide-mode', 'autohide',
    'autohide-in-fullscreen', 'show-delay', 'hide-delay', 'animation-time',
    'require-pressure-to-show', 'pressure-threshold',
    'show-running', 'show-trash', 'show-mounts', 'show-show-apps-button',
];

const PANEL_RESET_KEYS = [
    'panel-visible', 'panel-height', 'custom-background-color',
    'background-color', 'background-opacity', 'floating-mode',
    'floating-margin', 'border-radius', 'show-border', 'border-width', 'border-color',
];

const QS_RESET_KEYS = [
    'custom-background-color', 'background-color', 'background-opacity',
    'border-radius', 'show-border', 'border-width', 'border-color',
    'menu-width', 'menu-padding', 'tile-radius', 'tile-spacing',
    'tile-padding', 'tile-active-color', 'tile-inactive-color',
    'slider-active-color', 'slider-track-color', 'slider-height',
];

const NOTIF_CENTER_RESET_KEYS = [
    'enable-customization', 'background-color', 'background-opacity',
    'border-radius', 'show-border', 'border-width', 'border-color',
    'popup-width', 'popup-padding', 'popup-spacing', 'show-shadow',
    'card-radius', 'card-background-color', 'card-background-opacity',
    'card-spacing', 'card-hover-color', 'card-active-color', 'card-icon-size',
    'calendar-background-color', 'accent-color', 'calendar-radius', 'calendar-spacing',
    'media-artwork-radius',
];

const BANNER_RESET_KEYS = [
    'banner-background-color', 'banner-background-opacity', 'banner-radius',
    'banner-show-border', 'banner-border-width', 'banner-border-color',
    'banner-width', 'banner-padding', 'banner-show-shadow',
    'banner-title-color', 'banner-body-color', 'banner-close-bg-color',
];

const GESTURES_RESET_KEYS = [
    'enabled', 'sensitivity', 'activation-threshold', 'natural-direction',
    'swipe3-left-enabled', 'swipe3-left-action',
    'swipe3-right-enabled', 'swipe3-right-action',
    'swipe3-up-enabled', 'swipe3-up-action',
    'swipe3-down-enabled', 'swipe3-down-action',
    'swipe4-left-enabled', 'swipe4-left-action',
    'swipe4-right-enabled', 'swipe4-right-action',
    'swipe4-up-enabled', 'swipe4-up-action',
    'swipe4-down-enabled', 'swipe4-down-action',
];

function loadSchema(schemaId) {
    const source = Gio.SettingsSchemaSource.get_default();
    const schema = source?.lookup(schemaId, true);
    if (!schema)
        return null;
    return new Gio.Settings({settings_schema: schema});
}

function makeSwitchRow(settings, key, title, subtitle = null) {
    const row = new Adw.SwitchRow({title, subtitle: subtitle ?? ''});
    settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
    return row;
}

function makeIntRow(settings, key, title, lower, upper, step) {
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

function makeDoubleRow(settings, key, title, lower, upper, step, digits) {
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

function makeColorRow(settings, key, title, withAlpha) {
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

function makeComboRow(settings, key, title, labels, values) {
    const row = new Adw.ComboRow({
        title,
        model: Gtk.StringList.new(labels),
    });
    const idx = values.indexOf(settings.get_string(key));
    if (idx >= 0)
        row.set_selected(idx);
    row.connect('notify::selected', () => {
        const val = values[row.get_selected()];
        if (val !== undefined)
            settings.set_string(key, val);
    });
    settings.connect(`changed::${key}`, () => {
        const newIdx = values.indexOf(settings.get_string(key));
        if (newIdx >= 0 && row.get_selected() !== newIdx)
            row.set_selected(newIdx);
    });
    return row;
}

function makeSectionResetGroup(settings, keys, label = 'Reset Section') {
    const group = new Adw.PreferencesGroup({title: 'Reset'});
    const row = new Adw.ActionRow({title: label});
    const btn = new Gtk.Button({
        label: 'Reset',
        valign: Gtk.Align.CENTER,
        css_classes: ['destructive-action'],
    });
    btn.connect('clicked', () => {
        for (const k of keys)
            settings.reset(k);
    });
    row.add_suffix(btn);
    group.add(row);
    return group;
}

function unavailablePage(title, schemaId) {
    const page = new Adw.PreferencesPage({title});
    const group = new Adw.PreferencesGroup({title});
    group.add(new Adw.ActionRow({
        title: 'Schema Not Loaded',
        subtitle: `Could not find ${schemaId} in GSETTINGS_SCHEMA_DIR.`,
    }));
    page.add(group);
    return page;
}

const GeniusROSControlCenterApp = GObject.registerClass(
class GeniusROSControlCenterApp extends Adw.Application {
    constructor() {
        super({
            application_id: 'org.geniusros.ControlCenter',
            flags: Gio.ApplicationFlags.FLAGS_NONE,
        });
    }

    vfunc_activate() {
        const sDock = loadSchema(SCHEMAS.dock);
        const sPanel = loadSchema(SCHEMAS.panel);
        const sQs = loadSchema(SCHEMAS.qs);
        const sNotif = loadSchema(SCHEMAS.notif);
        const sGestures = loadSchema(SCHEMAS.gestures);
        const sDesktop = loadSchema(SCHEMAS.desktop);

        const win = new Adw.ApplicationWindow({
            application: this,
            title: 'GeniusROS Control Center',
            default_width: 960,
            default_height: 680,
            width_request: 640,
            height_request: 480,
        });

        const stack = new Gtk.Stack({
            transition_type: Gtk.StackTransitionType.CROSSFADE,
        });

        const sections = [
            {id: 'overview', title: 'Overview', icon: 'view-grid-symbolic', keywords: 'status reset global overview'},
            {id: 'appearance', title: 'Appearance', icon: 'preferences-desktop-appearance-symbolic', keywords: 'theme dark light color mode'},
            {id: 'dock', title: 'Dock', icon: 'user-bookmarks-symbolic', keywords: 'taskbar dock margin radius icon hover autohide'},
            {id: 'panel', title: 'Top Panel', icon: 'preferences-desktop-display-symbolic', keywords: 'panel bar height floating border radius'},
            {id: 'windows', title: 'Window Appearance', icon: 'preferences-desktop-theme-symbolic', keywords: 'window controls traffic light macos nautilus files close minimize maximize'},
            {id: 'qs', title: 'Quick Settings', icon: 'preferences-system-symbolic', keywords: 'quick settings tile slider menu opacity'},
            {id: 'notif', title: 'Notification Center', icon: 'preferences-system-notifications-symbolic', keywords: 'notifications calendar media cards'},
            {id: 'banners', title: 'Notification Banners', icon: 'dialog-information-symbolic', keywords: 'banner toast popup title close'},
            {id: 'gestures', title: 'Keyboard & Gestures', icon: 'input-keyboard-symbolic', keywords: 'keyboard shortcut windows super touchpad gesture swipe three four finger wayland'},
            {id: 'about', title: 'About GeniusROS', icon: 'help-about-symbolic', keywords: 'about version ubuntu gnome kernel'},
        ];

        const detectSystemInfo = () => {
            const runCmd = cmd => {
                try {
                    const [ok, out] = GLib.spawn_command_line_sync(cmd);
                    if (ok && out)
                        return new TextDecoder().decode(out).trim();
                } catch (_e) {
                    // Fallback below
                }
                return null;
            };
            const readFileText = path => {
                try {
                    const [ok, bytes] = GLib.file_get_contents(path);
                    if (ok && bytes)
                        return new TextDecoder().decode(bytes);
                } catch (_e) {
                    // Fallback below
                }
                return '';
            };

            const osRelease = readFileText('/etc/os-release');
            const prettyMatch = osRelease.match(/^PRETTY_NAME="?([^"\n]+)"?/m);
            const baseDistro = prettyMatch ? prettyMatch[1] : 'Ubuntu';
            const kernel = runCmd('uname -r') ?? 'Unavailable';
            const arch = runCmd('uname -m') ?? 'Unavailable';
            const gnomeVer = runCmd('gnome-shell --version') ?? 'Unavailable';

            const cpuInfo = readFileText('/proc/cpuinfo');
            const cpuMatch = cpuInfo.match(/^model name\s*:\s*(.+)$/m);
            const processor = cpuMatch ? cpuMatch[1].trim() : 'Unavailable';

            const memInfo = readFileText('/proc/meminfo');
            const memTotalMatch = memInfo.match(/^MemTotal:\s*(\d+)\s*kB/m);
            const memAvailMatch = memInfo.match(/^MemAvailable:\s*(\d+)\s*kB/m);
            const totalGiB = memTotalMatch ? (Number(memTotalMatch[1]) / (1024 * 1024)).toFixed(1) : null;
            const availGiB = memAvailMatch ? (Number(memAvailMatch[1]) / (1024 * 1024)).toFixed(1) : null;
            const ram = totalGiB && availGiB
                ? `${totalGiB} GiB total (${availGiB} GiB available)`
                : (totalGiB ? `${totalGiB} GiB` : 'Unavailable');

            const gpuOut = runCmd('sh -c "lspci 2>/dev/null | grep -iE \'vga|3d|display\' | head -n 1"');
            const gpu = gpuOut ? gpuOut.replace(/^[0-9a-f:.]+\s+[^:]+:\s*/i, '').trim() : 'Software / Unavailable';

            const waylandDisplay = GLib.getenv('WAYLAND_DISPLAY');
            const sessionType = GLib.getenv('XDG_SESSION_TYPE');
            const displayServer = waylandDisplay
                ? `Wayland (${waylandDisplay})`
                : (sessionType || 'Unavailable');

            return {baseDistro, kernel, arch, gnomeVer, processor, ram, gpu, displayServer};
        };

        const sysInfo = detectSystemInfo();

        const navigateTo = sectionId => {
            const target = rowMeta.find(r => r._section.id === sectionId);
            if (target)
                listBox.select_row(target);
        };

        const buildOverview = () => {
            const page = new Adw.PreferencesPage({title: 'Overview'});

            // Welcome Banner
            const welcomeGroup = new Adw.PreferencesGroup();
            const welcomeBox = new Gtk.Box({
                orientation: Gtk.Orientation.HORIZONTAL,
                spacing: 16,
                halign: Gtk.Align.START,
                margin_top: 8,
                margin_bottom: 8,
                margin_start: 8,
                margin_end: 8,
            });
            welcomeBox.append(new Gtk.Image({
                icon_name: 'geniusros-control-center',
                pixel_size: 64,
                valign: Gtk.Align.CENTER,
            }));
            const welcomeText = new Gtk.Box({
                orientation: Gtk.Orientation.VERTICAL,
                spacing: 4,
                valign: Gtk.Align.CENTER,
            });
            welcomeText.append(new Gtk.Label({
                label: 'Welcome to GeniusROS',
                xalign: 0,
                css_classes: ['title-1'],
            }));
            welcomeText.append(new Gtk.Label({
                label: 'Version 0.1.0-dev · A modern, customizable Ubuntu-based desktop',
                xalign: 0,
                css_classes: ['dim-label'],
            }));
            welcomeBox.append(welcomeText);
            welcomeGroup.add(welcomeBox);
            page.add(welcomeGroup);

            // Desktop Customization 2-Column Card Grid
            const cardsGroup = new Adw.PreferencesGroup({
                title: 'Desktop Customization',
            });
            const grid = new Gtk.Grid({
                column_spacing: 12,
                row_spacing: 12,
                column_homogeneous: true,
                hexpand: true,
            });

            const cards = [
                {
                    id: 'appearance',
                    icon: 'preferences-desktop-appearance-symbolic',
                    title: 'Appearance',
                    desc: 'System light, dark, and dock theme mode',
                    status: sDesktop ? 'Ready' : 'Unavailable',
                },
                {
                    id: 'dock',
                    icon: 'user-bookmarks-symbolic',
                    title: 'Floating Dock',
                    desc: 'Position, margins, icons, hover, and auto-hide',
                    status: sDock ? 'Active' : 'Unavailable',
                },
                {
                    id: 'panel',
                    icon: 'preferences-desktop-display-symbolic',
                    title: 'Top Panel',
                    desc: 'Height, opacity, rounded corners, and borders',
                    status: sPanel ? (sPanel.get_boolean('panel-visible') ? 'Enabled' : 'Hidden') : 'Unavailable',
                },
                {
                    id: 'qs',
                    icon: 'preferences-system-symbolic',
                    title: 'Quick Settings',
                    desc: 'Menu surface, tile colors, and sliders',
                    status: sQs ? 'Active' : 'Unavailable',
                },
                {
                    id: 'notif',
                    icon: 'preferences-system-notifications-symbolic',
                    title: 'Notification Center',
                    desc: 'Popup cards, calendar, and media controls',
                    status: sNotif ? (sNotif.get_boolean('enable-customization') ? 'Enabled' : 'Disabled') : 'Unavailable',
                },
                {
                    id: 'banners',
                    icon: 'dialog-information-symbolic',
                    title: 'Notification Banners',
                    desc: 'Toast colors, typography, and close button',
                    status: sNotif ? (sNotif.get_boolean('enable-customization') ? 'Enabled' : 'Disabled') : 'Unavailable',
                },
            ];

            cards.forEach((c, idx) => {
                const btn = new Gtk.Button({
                    css_classes: ['card'],
                    hexpand: true,
                });
                const inner = new Gtk.Box({
                    spacing: 12,
                    margin_top: 12,
                    margin_bottom: 12,
                    margin_start: 14,
                    margin_end: 14,
                    hexpand: true,
                });
                inner.append(new Gtk.Image({
                    icon_name: c.icon,
                    pixel_size: 24,
                    valign: Gtk.Align.CENTER,
                }));
                const textBox = new Gtk.Box({
                    orientation: Gtk.Orientation.VERTICAL,
                    spacing: 2,
                    hexpand: true,
                    valign: Gtk.Align.CENTER,
                });
                textBox.append(new Gtk.Label({
                    label: c.title,
                    xalign: 0,
                    css_classes: ['heading'],
                }));
                textBox.append(new Gtk.Label({
                    label: c.desc,
                    xalign: 0,
                    wrap: true,
                    css_classes: ['caption', 'dim-label'],
                }));
                inner.append(textBox);
                const rightBox = new Gtk.Box({
                    orientation: Gtk.Orientation.HORIZONTAL,
                    spacing: 8,
                    valign: Gtk.Align.CENTER,
                });
                rightBox.append(new Gtk.Label({
                    label: c.status,
                    css_classes: ['caption', 'dim-label'],
                }));
                rightBox.append(new Gtk.Image({icon_name: 'go-next-symbolic'}));
                inner.append(rightBox);
                btn.set_child(inner);
                btn.connect('clicked', () => navigateTo(c.id));
                grid.attach(btn, idx % 2, Math.floor(idx / 2), 1, 1);
            });
            cardsGroup.add(grid);
            page.add(cardsGroup);

            // Live System Summary
            const sysGroup = new Adw.PreferencesGroup({
                title: 'System Summary',
                description: 'Detected live from your system',
            });
            for (const [label, value] of [
                ['Processor', sysInfo.processor],
                ['Memory (RAM)', sysInfo.ram],
                ['Graphics', sysInfo.gpu],
                ['Kernel', sysInfo.kernel],
                ['Architecture', sysInfo.arch],
            ]) {
                sysGroup.add(new Adw.ActionRow({
                    title: label,
                    subtitle: value,
                    use_markup: false,
                    subtitle_selectable: true,
                }));
            }
            page.add(sysGroup);
            return page;
        };

        const buildAppearance = () => {
            const page = new Adw.PreferencesPage({title: 'Appearance'});
            if (sDesktop) {
                const group = new Adw.PreferencesGroup({title: 'System Theme'});
                group.add(makeComboRow(
                    sDesktop, 'color-scheme', 'Color Scheme',
                    ['Default', 'Prefer Dark', 'Prefer Light'],
                    ['default', 'prefer-dark', 'prefer-light']
                ));
                page.add(group);
            }
            if (sDock) {
                const g = new Adw.PreferencesGroup({title: 'Dock Theme Mode'});
                g.add(makeComboRow(sDock, 'theme-mode', 'Dock Theme', ['Automatic', 'Light', 'Dark'], ['auto', 'light', 'dark']));
                page.add(g);
            }

            const resetGroup = new Adw.PreferencesGroup({title: 'Global Reset'});
            const row = new Adw.ActionRow({
                title: 'Reset All GeniusROS Appearance',
                subtitle: 'Restore Dock, Top Panel, Quick Settings, and Notifications to defaults',
                use_markup: false,
            });
            const btn = new Gtk.Button({
                label: 'Reset All',
                valign: Gtk.Align.CENTER,
                css_classes: ['destructive-action'],
            });
            btn.connect('clicked', () => {
                const dialog = new Adw.AlertDialog({
                    heading: 'Reset All Appearance Settings?',
                    body: 'This will restore all GeniusROS Dock, Top Panel, Quick Settings, Notification Center, and Banner settings to their default values.',
                    default_response: 'cancel',
                    close_response: 'cancel',
                });
                dialog.add_response('cancel', 'Cancel');
                dialog.add_response('reset', 'Reset All');
                dialog.set_response_appearance('reset', Adw.ResponseAppearance.DESTRUCTIVE);
                dialog.connect('response', (_d, resp) => {
                    if (resp !== 'reset')
                        return;
                    if (sDock) DOCK_RESET_KEYS.forEach(k => sDock.reset(k));
                    if (sPanel) PANEL_RESET_KEYS.forEach(k => sPanel.reset(k));
                    if (sQs) QS_RESET_KEYS.forEach(k => sQs.reset(k));
                    if (sNotif) {
                        NOTIF_CENTER_RESET_KEYS.forEach(k => sNotif.reset(k));
                        BANNER_RESET_KEYS.forEach(k => sNotif.reset(k));
                    }
                });
                dialog.present(win);
            });
            row.add_suffix(btn);
            resetGroup.add(row);
            page.add(resetGroup);
            return page;
        };

        const buildDock = () => {
            if (!sDock)
                return unavailablePage('Dock', SCHEMAS.dock);
            const page = new Adw.PreferencesPage({title: 'Dock'});

            const appearance = new Adw.PreferencesGroup({title: 'Appearance'});
            appearance.add(makeDoubleRow(sDock, 'background-opacity', 'Background Opacity', 0.0, 1.0, 0.05, 2));
            appearance.add(makeIntRow(sDock, 'border-radius', 'Corner Radius (px)', 0, 36, 1));
            appearance.add(makeSwitchRow(sDock, 'custom-background-color', 'Use Custom Background Color'));
            appearance.add(makeColorRow(sDock, 'background-color', 'Background Color', false));
            appearance.add(makeSwitchRow(sDock, 'show-border', 'Show Outer Border'));
            appearance.add(makeSwitchRow(sDock, 'show-shadow', 'Show Elevation Shadow'));
            page.add(appearance);

            const layout = new Adw.PreferencesGroup({title: 'Layout'});
            layout.add(makeComboRow(sDock, 'dock-position', 'Dock Position', ['Bottom', 'Left', 'Right', 'Top'], ['BOTTOM', 'LEFT', 'RIGHT', 'TOP']));
            layout.add(makeIntRow(sDock, 'floating-margin', 'Floating Margin (px)', 0, 48, 1));
            layout.add(makeIntRow(sDock, 'dash-max-icon-size', 'Icon Size (px)', 16, 96, 2));
            layout.add(makeIntRow(sDock, 'icon-padding', 'Icon Padding (px)', 0, 24, 1));
            layout.add(makeIntRow(sDock, 'icon-spacing', 'Icon Spacing (px)', 0, 32, 1));
            const dynRow = new Adw.SwitchRow({title: 'Dynamic Width'});
            dynRow.set_active(!sDock.get_boolean('extend-height'));
            dynRow.connect('notify::active', () => sDock.set_boolean('extend-height', !dynRow.get_active()));
            sDock.connect('changed::extend-height', () => dynRow.set_active(!sDock.get_boolean('extend-height')));
            layout.add(dynRow);
            page.add(layout);

            const behavior = new Adw.PreferencesGroup({title: 'Visibility & Animations'});
            behavior.add(makeSwitchRow(sDock, 'dock-fixed', 'Always Visible'));
            behavior.add(makeSwitchRow(sDock, 'intellihide', 'Intelligent Auto-Hide'));
            behavior.add(makeSwitchRow(sDock, 'autohide', 'Screen-Edge Auto-Hide'));
            behavior.add(makeSwitchRow(sDock, 'hover-animation-enabled', 'Enable Hover Animation'));
            behavior.add(makeDoubleRow(sDock, 'hover-scale', 'Hover Enlargement', 1.0, 1.5, 0.05, 2));
            behavior.add(makeIntRow(sDock, 'hover-lift', 'Hover Lift Distance (px)', 0, 20, 1));
            page.add(behavior);

            page.add(makeSectionResetGroup(sDock, DOCK_RESET_KEYS, 'Reset Dock Settings'));
            return page;
        };

        const buildPanel = () => {
            if (!sPanel)
                return unavailablePage('Top Panel', SCHEMAS.panel);
            const page = new Adw.PreferencesPage({title: 'Top Panel'});
            const g1 = new Adw.PreferencesGroup({title: 'Appearance'});
            g1.add(makeDoubleRow(sPanel, 'background-opacity', 'Background Opacity', 0.0, 1.0, 0.05, 2));
            g1.add(makeIntRow(sPanel, 'border-radius', 'Corner Radius (px)', 0, 32, 1));
            g1.add(makeSwitchRow(sPanel, 'custom-background-color', 'Use Custom Background Color'));
            g1.add(makeColorRow(sPanel, 'background-color', 'Background Color', false));
            g1.add(makeSwitchRow(sPanel, 'show-border', 'Show Outer Border'));
            g1.add(makeIntRow(sPanel, 'border-width', 'Border Width (px)', 1, 6, 1));
            g1.add(makeColorRow(sPanel, 'border-color', 'Border Color', true));
            page.add(g1);

            const g2 = new Adw.PreferencesGroup({title: 'Position & Size'});
            g2.add(makeSwitchRow(sPanel, 'panel-visible', 'Show Top Panel'));
            g2.add(makeIntRow(sPanel, 'panel-height', 'Panel Height (px)', 20, 64, 2));
            g2.add(makeSwitchRow(sPanel, 'floating-mode', 'Floating Panel Mode'));
            g2.add(makeIntRow(sPanel, 'floating-margin', 'Floating Margin (px)', 0, 32, 1));
            page.add(g2);

            page.add(makeSectionResetGroup(sPanel, PANEL_RESET_KEYS, 'Reset Top Panel Settings'));
            return page;
        };

        const buildWindows = () => {
            const page = new Adw.PreferencesPage({title: 'Window Appearance'});
            const wmSettings = loadSchema('org.gnome.desktop.wm.preferences');

            let currentStyle = 'traffic';
            let currentSize = 18;
            let currentSpacing = 8;

            const writeTheme = () => {
                try {
                    const cfg = GLib.get_user_config_dir();
                    for (const sub of ['gtk-4.0', 'gtk-3.0']) {
                        const dir = GLib.build_filenamev([cfg, sub]);
                        GLib.mkdir_with_parents(dir, 0o755);
                        const css = currentStyle === 'traffic'
                            ? `windowcontrols { border-spacing: ${currentSpacing}px; }\n` +
                              `windowcontrols button { min-width: ${currentSize}px; min-height: ${currentSize}px; padding: 0; margin: 0 1px; background: transparent; border: none; box-shadow: none; }\n` +
                              `windowcontrols button > image { min-width: ${currentSize}px; min-height: ${currentSize}px; padding: 0; margin: 0; border-radius: 999px; color: transparent; -gtk-icon-size: 12px; }\n` +
                              `windowcontrols:hover button > image { color: rgba(0,0,0,0.65); }\n` +
                              `windowcontrols button.close > image { background-color: #ff5f57; }\n` +
                              `windowcontrols button.minimize > image { background-color: #febc2e; }\n` +
                              `windowcontrols button.maximize > image { background-color: #28c840; }\n` +
                              `window:backdrop windowcontrols button.close > image, window:backdrop windowcontrols button.minimize > image, window:backdrop windowcontrols button.maximize > image { background-color: alpha(currentColor, 0.22); }\n` +
                              `window.nautilus-window { border-radius: 14px; }\n` +
                              `window.nautilus-window .navigation-sidebar row { border-radius: 8px; margin: 1px 6px; }\n` +
                              `window.nautilus-window .path-bar-box { border-radius: 10px; }\n`
                            : `windowcontrols { border-spacing: ${currentSpacing}px; }\n`;
                        GLib.file_set_contents(GLib.build_filenamev([dir, 'gtk.css']), css);
                    }
                } catch (_e) {
                    // Ignore write errors
                }
            };

            // Live Preview Card
            const previewGroup = new Adw.PreferencesGroup({
                title: 'Live Preview',
                description: 'Applies to Nautilus and GTK/Libadwaita windows inside the isolated GeniusROS session.',
            });
            const previewBar = new Gtk.Box({
                orientation: Gtk.Orientation.HORIZONTAL,
                spacing: 8,
                margin_top: 12,
                margin_bottom: 12,
                margin_start: 16,
                margin_end: 16,
                css_classes: ['card'],
            });
            const dotBox = new Gtk.Box({spacing: currentSpacing, valign: Gtk.Align.CENTER});
            const makeDot = color => new Gtk.Box({
                width_request: currentSize,
                height_request: currentSize,
                css_classes: ['circular'],
            });
            const dots = ['#ff5f57', '#febc2e', '#28c840'].map(c => {
                const d = makeDot(c);
                const p = new Gtk.CssProvider();
                p.load_from_string(`box { background-color: ${c}; border-radius: 999px; }`);
                d.get_style_context().add_provider(p, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);
                return d;
            });
            dots.forEach(d => dotBox.append(d));
            const previewTitle = new Gtk.Label({
                label: 'Files — GeniusROS',
                hexpand: true,
                halign: Gtk.Align.CENTER,
                css_classes: ['heading'],
            });
            previewBar.append(dotBox);
            previewBar.append(previewTitle);
            previewGroup.add(previewBar);
            page.add(previewGroup);

            const updatePreview = placement => {
                dotBox.set_spacing(currentSpacing);
                dots.forEach((d, i) => {
                    d.set_size_request(currentSize, currentSize);
                    const p = new Gtk.CssProvider();
                    const colors = ['#ff5f57', '#febc2e', '#28c840'];
                    p.load_from_string(currentStyle === 'traffic'
                        ? `box { background-color: ${colors[i]}; border-radius: 999px; }`
                        : 'box { background-color: alpha(currentColor, 0.25); border-radius: 4px; }');
                    d.get_style_context().add_provider(p, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION);
                });
                previewBar.remove(dotBox);
                previewBar.remove(previewTitle);
                if (placement === 'right') {
                    previewBar.append(previewTitle);
                    previewBar.append(dotBox);
                } else {
                    previewBar.append(dotBox);
                    previewBar.append(previewTitle);
                }
            };

            const controlsGroup = new Adw.PreferencesGroup({title: 'Window Controls'});
            const styleRow = new Adw.ComboRow({
                title: 'Button Style',
                model: Gtk.StringList.new(['Traffic-Light (macOS-inspired)', 'Traditional']),
                selected: 0,
            });
            const placeRow = new Adw.ComboRow({
                title: 'Button Placement',
                model: Gtk.StringList.new(['Left (Top-Left)', 'Right (Top-Right)']),
                selected: (wmSettings?.get_string('button-layout') ?? '').startsWith('close') ? 0 : 1,
            });
            const sizeRow = new Adw.SpinRow({
                title: 'Button Size (px)',
                adjustment: new Gtk.Adjustment({lower: 12, upper: 24, step_increment: 1, value: 18}),
            });
            const spacingRow = new Adw.SpinRow({
                title: 'Button Spacing (px)',
                adjustment: new Gtk.Adjustment({lower: 4, upper: 16, step_increment: 1, value: 8}),
            });

            const applyAll = () => {
                const placement = placeRow.get_selected() === 0 ? 'left' : 'right';
                currentStyle = styleRow.get_selected() === 0 ? 'traffic' : 'traditional';
                currentSize = Math.round(sizeRow.adjustment.get_value());
                currentSpacing = Math.round(spacingRow.adjustment.get_value());
                wmSettings?.set_string('button-layout',
                    placement === 'left' ? 'close,minimize,maximize:' : ':minimize,maximize,close');
                writeTheme();
                updatePreview(placement);
            };

            styleRow.connect('notify::selected', applyAll);
            placeRow.connect('notify::selected', applyAll);
            sizeRow.adjustment.connect('value-changed', applyAll);
            spacingRow.adjustment.connect('value-changed', applyAll);

            controlsGroup.add(styleRow);
            controlsGroup.add(placeRow);
            controlsGroup.add(sizeRow);
            controlsGroup.add(spacingRow);
            page.add(controlsGroup);

            const resetGroup = new Adw.PreferencesGroup({title: 'Reset'});
            const resetRow = new Adw.ActionRow({title: 'Restore Default Window Appearance'});
            const resetBtn = new Gtk.Button({
                label: 'Reset',
                valign: Gtk.Align.CENTER,
                css_classes: ['destructive-action'],
            });
            resetBtn.connect('clicked', () => {
                styleRow.set_selected(0);
                placeRow.set_selected(1);
                sizeRow.adjustment.set_value(18);
                spacingRow.adjustment.set_value(8);
                applyAll();
            });
            resetRow.add_suffix(resetBtn);
            resetGroup.add(resetRow);
            page.add(resetGroup);

            const noteGroup = new Adw.PreferencesGroup({title: 'Compatibility Note'});
            noteGroup.add(new Adw.ActionRow({
                title: 'Application Support',
                subtitle: 'Traffic-light buttons apply to GTK4/Libadwaita and GTK3 client-side decorated windows (including Nautilus, Terminal, and Settings). Reopen already-running apps to pick up updated gtk.css rules.',
                use_markup: false,
            }));
            page.add(noteGroup);

            return page;
        };

        const buildQs = () => {
            if (!sQs)
                return unavailablePage('Quick Settings', SCHEMAS.qs);
            const page = new Adw.PreferencesPage({title: 'Quick Settings'});
            const g1 = new Adw.PreferencesGroup({title: 'Menu Appearance'});
            g1.add(makeDoubleRow(sQs, 'background-opacity', 'Background Opacity', 0.0, 1.0, 0.05, 2));
            g1.add(makeIntRow(sQs, 'border-radius', 'Corner Radius (px)', 0, 36, 1));
            g1.add(makeSwitchRow(sQs, 'custom-background-color', 'Use Custom Background Color'));
            g1.add(makeColorRow(sQs, 'background-color', 'Background Color', false));
            g1.add(makeSwitchRow(sQs, 'show-border', 'Show Outer Border'));
            g1.add(makeIntRow(sQs, 'border-width', 'Border Width (px)', 1, 6, 1));
            g1.add(makeColorRow(sQs, 'border-color', 'Border Color', true));
            g1.add(makeIntRow(sQs, 'menu-width', 'Menu Width (px)', 300, 600, 10));
            g1.add(makeIntRow(sQs, 'menu-padding', 'Menu Padding (px)', 4, 36, 2));
            page.add(g1);

            const g2 = new Adw.PreferencesGroup({title: 'Tiles & Sliders'});
            g2.add(makeIntRow(sQs, 'tile-radius', 'Tile Corner Radius (px)', 0, 28, 1));
            g2.add(makeIntRow(sQs, 'tile-spacing', 'Tile Spacing (px)', 0, 24, 1));
            g2.add(makeIntRow(sQs, 'tile-padding', 'Tile Padding (px)', 0, 24, 1));
            g2.add(makeColorRow(sQs, 'tile-active-color', 'Active Tile Color', true));
            g2.add(makeColorRow(sQs, 'tile-inactive-color', 'Inactive Tile Color', true));
            g2.add(makeIntRow(sQs, 'slider-height', 'Slider Track Height (px)', 2, 16, 1));
            g2.add(makeColorRow(sQs, 'slider-active-color', 'Slider Active Color', true));
            g2.add(makeColorRow(sQs, 'slider-track-color', 'Slider Track Color', true));
            page.add(g2);

            page.add(makeSectionResetGroup(sQs, QS_RESET_KEYS, 'Reset Quick Settings'));
            return page;
        };

        const buildNotif = () => {
            if (!sNotif)
                return unavailablePage('Notification Center', SCHEMAS.notif);
            const page = new Adw.PreferencesPage({title: 'Notification Center'});
            const g1 = new Adw.PreferencesGroup({title: 'Appearance'});
            g1.add(makeSwitchRow(sNotif, 'enable-customization', 'Enable Custom Styling'));
            g1.add(makeColorRow(sNotif, 'background-color', 'Background Color', false));
            g1.add(makeDoubleRow(sNotif, 'background-opacity', 'Background Opacity', 0.0, 1.0, 0.05, 2));
            g1.add(makeIntRow(sNotif, 'border-radius', 'Corner Radius (px)', 0, 36, 1));
            g1.add(makeSwitchRow(sNotif, 'show-border', 'Show Outer Border'));
            g1.add(makeIntRow(sNotif, 'border-width', 'Border Width (px)', 1, 6, 1));
            g1.add(makeColorRow(sNotif, 'border-color', 'Border Color', true));
            g1.add(makeIntRow(sNotif, 'popup-width', 'Popup Width (px)', 480, 1100, 10));
            g1.add(makeIntRow(sNotif, 'popup-padding', 'Inner Padding (px)', 4, 36, 2));
            g1.add(makeIntRow(sNotif, 'popup-spacing', 'Inner Spacing (px)', 0, 28, 1));
            g1.add(makeSwitchRow(sNotif, 'show-shadow', 'Show Elevation Shadow'));
            page.add(g1);

            const g2 = new Adw.PreferencesGroup({title: 'Cards, Calendar & Media'});
            g2.add(makeIntRow(sNotif, 'card-radius', 'Card Corner Radius (px)', 0, 28, 1));
            g2.add(makeColorRow(sNotif, 'card-background-color', 'Card Background Color', false));
            g2.add(makeDoubleRow(sNotif, 'card-background-opacity', 'Card Opacity', 0.0, 1.0, 0.05, 2));
            g2.add(makeIntRow(sNotif, 'card-spacing', 'Card Spacing (px)', 0, 24, 1));
            g2.add(makeIntRow(sNotif, 'card-icon-size', 'Application Icon Size (px)', 16, 48, 2));
            g2.add(makeColorRow(sNotif, 'calendar-background-color', 'Calendar Background', true));
            g2.add(makeColorRow(sNotif, 'accent-color', 'Accent / Selected Date Color', true));
            g2.add(makeIntRow(sNotif, 'media-artwork-radius', 'Album Artwork Radius (px)', 0, 24, 1));
            page.add(g2);

            page.add(makeSectionResetGroup(sNotif, NOTIF_CENTER_RESET_KEYS, 'Reset Notification Center'));
            return page;
        };

        const buildBanners = () => {
            if (!sNotif)
                return unavailablePage('Notification Banners', SCHEMAS.notif);
            const page = new Adw.PreferencesPage({title: 'Notification Banners'});
            const g1 = new Adw.PreferencesGroup({title: 'Banner Styling'});
            g1.add(makeColorRow(sNotif, 'banner-background-color', 'Banner Background Color', false));
            g1.add(makeDoubleRow(sNotif, 'banner-background-opacity', 'Banner Opacity', 0.0, 1.0, 0.05, 2));
            g1.add(makeIntRow(sNotif, 'banner-radius', 'Banner Corner Radius (px)', 0, 36, 1));
            g1.add(makeSwitchRow(sNotif, 'banner-show-border', 'Show Banner Border'));
            g1.add(makeIntRow(sNotif, 'banner-border-width', 'Banner Border Width (px)', 1, 6, 1));
            g1.add(makeColorRow(sNotif, 'banner-border-color', 'Banner Border Color', true));
            g1.add(makeIntRow(sNotif, 'banner-width', 'Banner Width (px)', 260, 720, 10));
            g1.add(makeIntRow(sNotif, 'banner-padding', 'Banner Padding (px)', 4, 32, 2));
            g1.add(makeSwitchRow(sNotif, 'banner-show-shadow', 'Show Banner Shadow'));
            g1.add(makeColorRow(sNotif, 'banner-title-color', 'Banner Title Color', true));
            g1.add(makeColorRow(sNotif, 'banner-body-color', 'Banner Message Color', true));
            g1.add(makeColorRow(sNotif, 'banner-close-bg-color', 'Close Button Background', true));
            page.add(g1);

            page.add(makeSectionResetGroup(sNotif, BANNER_RESET_KEYS, 'Reset Notification Banners'));
            return page;
        };

        const buildGestures = () => {
            if (!sGestures)
                return unavailablePage('Keyboard & Gestures', SCHEMAS.gestures);
            const page = new Adw.PreferencesPage({title: 'Keyboard & Gestures'});

            // 1. Keyboard Shortcuts Section
            const kbGroup = new Adw.PreferencesGroup({
                title: 'Keyboard Shortcuts',
                description: 'Native Wayland keybindings via Mutter (no X11, no xdotool, no host Ubuntu changes).',
            });
            kbGroup.add(makeComboRow(
                sGestures, 'shortcut-preset', 'Shortcut Preset',
                ['Windows Style (Default)', 'Native GNOME', 'Custom'],
                ['windows', 'gnome', 'custom']
            ));

            const kbItems = [
                ['kb-open-files', 'Open Files', 'Super+E', 'Active'],
                ['kb-open-settings', 'Open System Settings', 'Super+I', 'Active'],
                ['kb-show-desktop', 'Toggle Show Desktop', 'Super+D', 'Active'],
                ['kb-lock-screen', 'Lock Screen', 'Super+L', 'Active'],
                ['kb-run-dialog', 'Run Command Dialog', 'Super+R', 'Active'],
                ['kb-system-search', 'System Search', 'Super+S', 'Active'],
                ['kb-quick-settings', 'Quick Settings', 'Super+A', 'Active'],
                ['kb-notifications', 'Notification Center', 'Super+N', 'Active'],
                [null, 'Clipboard History', 'Super+V', 'Pending (no daemon)'],
                ['kb-overview', 'Activities Overview', 'Super+Tab', 'Active'],
                ['kb-screenshot', 'Screenshot Selection', 'Super+Shift+S', 'Active'],
                [null, 'Save Full-screen Screenshot', 'Super+Print', 'Native GNOME'],
                [null, 'Snap Left / Right / Max / Restore', 'Super+Arrows', 'Native GNOME'],
                ['kb-minimize-all', 'Minimize All Windows', 'Super+M', 'Active'],
                ['kb-ws-create', 'Create Workspace', 'Super+Ctrl+D', 'Active'],
                ['kb-ws-prev', 'Previous Workspace', 'Super+Ctrl+Left', 'Active'],
                ['kb-ws-next', 'Next Workspace', 'Super+Ctrl+Right', 'Active'],
                ['kb-ws-close', 'Close Current Workspace', 'Super+Ctrl+F4', 'Active'],
                [null, 'Pinned Applications', 'Super+1..9', 'Native Dock'],
                [null, 'Switch Input Language', 'Super+Space', 'Native GNOME'],
                ['kb-sys-monitor', 'System Monitor', 'Ctrl+Shift+Escape', 'Active'],
                [null, 'Terminal', 'Ctrl+Alt+T', 'Native Ubuntu'],
                [null, 'Switch Applications / Close Window', 'Alt+Tab / Alt+F4', 'Native GNOME'],
            ];

            for (const [key, title, shortcut, status] of kbItems) {
                const row = new Adw.ActionRow({
                    title,
                    subtitle: `${shortcut} · ${status}`,
                    use_markup: false,
                });
                if (key) {
                    const resetBtn = new Gtk.Button({
                        label: 'Reset',
                        valign: Gtk.Align.CENTER,
                    });
                    resetBtn.connect('clicked', () => sGestures.reset(key));
                    row.add_suffix(resetBtn);
                }
                kbGroup.add(row);
            }
            page.add(kbGroup);

            const kbResetKeys = [
                'shortcut-preset',
                ...kbItems.map(i => i[0]).filter(Boolean),
            ];
            page.add(makeSectionResetGroup(sGestures, kbResetKeys, 'Reset All Shortcuts'));

            // 2. Touchpad Gestures Section
            const actionLabels = [
                'No Action', 'Switch Applications', 'Switch Workspaces',
                'Show Desktop', 'Activities Overview', 'Application Launcher',
                'Screenshot Tool', 'Notification Center', 'Quick Settings',
                'Maximize Window', 'Minimize Window',
            ];
            const actionValues = [
                'none', 'switch-apps', 'switch-workspaces',
                'show-desktop', 'overview', 'app-launcher',
                'screenshot', 'notifications', 'quick-settings',
                'maximize', 'minimize',
            ];

            const general = new Adw.PreferencesGroup({
                title: 'Wayland Touchpad Gestures',
                description: 'Uses native GNOME Shell / Mutter TOUCHPAD_SWIPE events (no X11, no sudo, no background daemon). Individual gestures are disabled by default to avoid overriding native GNOME gestures.',
            });
            general.add(makeSwitchRow(sGestures, 'enabled', 'Enable Custom Gestures'));
            general.add(makeDoubleRow(sGestures, 'sensitivity', 'Gesture Sensitivity', 0.2, 3.0, 0.1, 1));
            general.add(makeIntRow(sGestures, 'activation-threshold', 'Activation Threshold (px)', 20, 300, 10));
            general.add(makeSwitchRow(sGestures, 'natural-direction', 'Natural Swipe Direction'));
            page.add(general);

            const addFingerGroup = (fingers, title) => {
                const g = new Adw.PreferencesGroup({title});
                for (const [dir, label] of [
                    ['left', 'Swipe Left'],
                    ['right', 'Swipe Right'],
                    ['up', 'Swipe Up'],
                    ['down', 'Swipe Down'],
                ]) {
                    const prefix = `swipe${fingers}-${dir}`;
                    g.add(makeSwitchRow(sGestures, `${prefix}-enabled`, `Enable ${fingers}-Finger ${label}`));
                    g.add(makeComboRow(sGestures, `${prefix}-action`, `${label} Action`, actionLabels, actionValues));
                }
                page.add(g);
            };

            addFingerGroup(3, 'Three-Finger Gestures');
            addFingerGroup(4, 'Four-Finger Gestures');

            const hw = new Adw.PreferencesGroup({title: 'Hardware Compatibility'});
            hw.add(new Adw.ActionRow({
                title: 'Backend',
                subtitle: 'Native Wayland / libinput via Mutter Clutter.EventType.TOUCHPAD_SWIPE',
                use_markup: false,
            }));
            hw.add(new Adw.ActionRow({
                title: 'Physical Touchpad Note',
                subtitle: 'Multi-finger swipe testing requires a Wayland session with a physical touchpad or libinput-compatible device.',
                use_markup: false,
            }));
            page.add(hw);

            page.add(makeSectionResetGroup(sGestures, GESTURES_RESET_KEYS, 'Reset Gesture Settings'));
            return page;
        };

        const buildAbout = () => {
            const runCmd = cmd => {
                try {
                    const [ok, out] = GLib.spawn_command_line_sync(cmd);
                    if (ok && out)
                        return new TextDecoder().decode(out).trim();
                } catch (_e) {
                    // Fallback below
                }
                return null;
            };
            const readFileText = path => {
                try {
                    const [ok, bytes] = GLib.file_get_contents(path);
                    if (ok && bytes)
                        return new TextDecoder().decode(bytes);
                } catch (_e) {
                    // Fallback below
                }
                return '';
            };

            const osRelease = readFileText('/etc/os-release');
            const prettyMatch = osRelease.match(/^PRETTY_NAME="?([^"\n]+)"?/m);
            const baseDistro = prettyMatch ? prettyMatch[1] : 'Ubuntu';

            const kernel = runCmd('uname -r') ?? 'Unknown';
            const arch = runCmd('uname -m') ?? 'Unknown';
            const gnomeVer = runCmd('gnome-shell --version') ?? 'Unknown';

            const cpuInfo = readFileText('/proc/cpuinfo');
            const cpuMatch = cpuInfo.match(/^model name\s*:\s*(.+)$/m);
            const processor = cpuMatch ? cpuMatch[1].trim() : 'Unknown';

            const memInfo = readFileText('/proc/meminfo');
            const memMatch = memInfo.match(/^MemTotal:\s*(\d+)\s*kB/m);
            const ram = memMatch
                ? `${(Number(memMatch[1]) / (1024 * 1024)).toFixed(1)} GiB`
                : 'Unknown';

            const gpuOut = runCmd('sh -c "lspci 2>/dev/null | grep -iE \'vga|3d|display\' | head -n 1"');
            const gpu = gpuOut ? gpuOut.replace(/^[0-9a-f:.]+\s+[^:]+:\s*/i, '').trim() : 'Software / Unknown';

            const waylandDisplay = GLib.getenv('WAYLAND_DISPLAY');
            const sessionType = GLib.getenv('XDG_SESSION_TYPE');
            const displayServer = waylandDisplay
                ? `Wayland (${waylandDisplay})`
                : (sessionType || 'Unknown');

            const sysSummary = [
                'GeniusROS 0.1.0-dev (Active Development)',
                `Base Distribution: ${baseDistro}`,
                `Desktop Shell: ${gnomeVer}`,
                `Kernel: ${kernel}`,
                `Architecture: ${arch}`,
                `Display Server: ${displayServer}`,
                `Processor: ${processor}`,
                `RAM: ${ram}`,
                `GPU: ${gpu}`,
            ].join('\n');

            const page = new Adw.PreferencesPage({title: 'About GeniusROS'});

            // 1. Logo & Branding Hero
            const heroGroup = new Adw.PreferencesGroup();
            const heroBox = new Gtk.Box({
                orientation: Gtk.Orientation.VERTICAL,
                spacing: 8,
                halign: Gtk.Align.CENTER,
                margin_top: 12,
                margin_bottom: 12,
            });
            heroBox.append(new Gtk.Image({
                icon_name: 'geniusros-control-center',
                pixel_size: 80,
            }));
            heroBox.append(new Gtk.Label({
                label: 'GeniusROS',
                css_classes: ['title-1'],
            }));
            heroBox.append(new Gtk.Label({
                label: 'Version 0.1.0-dev · Active Development',
                css_classes: ['dim-label'],
            }));
            heroGroup.add(heroBox);
            page.add(heroGroup);

            // 2. Automatically Detected System Information
            const sysGroup = new Adw.PreferencesGroup({
                title: 'System Information',
                description: 'Detected live from your system',
            });
            for (const [label, value] of [
                ['Base Distribution', baseDistro],
                ['GNOME Version', gnomeVer],
                ['Kernel Version', kernel],
                ['System Architecture', arch],
                ['Display Server', displayServer],
                ['Processor', processor],
                ['Memory (RAM)', ram],
                ['Graphics (GPU)', gpu],
            ]) {
                sysGroup.add(new Adw.ActionRow({
                    title: label,
                    subtitle: value,
                    subtitle_selectable: true,
                }));
            }

            const copyRow = new Adw.ActionRow({
                title: 'Copy System Information',
                subtitle: 'Copy full system details to the clipboard',
            });
            const copyBtn = new Gtk.Button({
                label: 'Copy',
                valign: Gtk.Align.CENTER,
                css_classes: ['suggested-action'],
            });
            copyBtn.connect('clicked', () => {
                Gdk.Display.get_default()?.get_clipboard()?.set(sysSummary);
                copyBtn.set_label('Copied');
            });
            copyRow.add_suffix(copyBtn);
            sysGroup.add(copyRow);
            page.add(sysGroup);

            // 3. About the Developer
            const devGroup = new Adw.PreferencesGroup({title: 'About the Developer'});
            devGroup.add(new Adw.ActionRow({title: 'Name', subtitle: 'Rajashekhar B Durgad'}));
            devGroup.add(new Adw.ActionRow({title: 'Role', subtitle: 'Founder & Lead Developer', use_markup: false}));
            devGroup.add(new Adw.ActionRow({title: 'GitHub', subtitle: 'RajashekharBD'}));
            devGroup.add(new Adw.ActionRow({title: 'Project', subtitle: 'GeniusROS'}));
            page.add(devGroup);

            // 4. Vision & Objectives
            const visionGroup = new Adw.PreferencesGroup({
                title: 'Project Vision & Objectives',
                description: 'Building a modern, lightweight, customizable Ubuntu-based desktop with a floating taskbar, refined top panel, cohesive Quick Settings, Notification Center, and unified Control Center.',
            });
            page.add(visionGroup);

            // 5. Project Links
            const linksGroup = new Adw.PreferencesGroup({title: 'Project Links'});
            const addLink = (title, url) => {
                const row = new Adw.ActionRow({
                    title,
                    subtitle: url,
                    activatable: true,
                });
                row.add_suffix(new Gtk.Image({icon_name: 'external-link-symbolic'}));
                row.connect('activated', () => {
                    Gtk.UriLauncher.new(url).launch(win, null, null);
                });
                linksGroup.add(row);
            };
            addLink('GitHub Repository', 'https://github.com/RajashekharBD/RajOS');
            addLink('Report an Issue', 'https://github.com/RajashekharBD/RajOS/issues');
            addLink('Release Notes', 'https://github.com/RajashekharBD/RajOS/releases');
            page.add(linksGroup);

            // 6. Credits & Open-Source Licenses
            const creditsGroup = new Adw.PreferencesGroup({title: 'Credits & Acknowledgements'});
            creditsGroup.add(new Adw.ActionRow({
                title: 'Built On',
                subtitle: 'Ubuntu · Debian · GNOME · Linux · Open-Source Contributors',
            }));
            creditsGroup.add(new Adw.ActionRow({
                title: 'Open-Source Licenses',
                subtitle: 'Upstream components retain their original licenses (GPL-2.0+, GPL-3.0+, LGPL). See COPYING/LICENSE files in the repository.',
            }));
            page.add(creditsGroup);

            return page;
        };

        stack.add_named(buildOverview(), 'overview');
        stack.add_named(buildAppearance(), 'appearance');
        stack.add_named(buildDock(), 'dock');
        stack.add_named(buildPanel(), 'panel');
        stack.add_named(buildWindows(), 'windows');
        stack.add_named(buildQs(), 'qs');
        stack.add_named(buildNotif(), 'notif');
        stack.add_named(buildBanners(), 'banners');
        stack.add_named(buildGestures(), 'gestures');
        stack.add_named(buildAbout(), 'about');

        const searchEntry = new Gtk.SearchEntry({
            placeholder_text: 'Search settings…',
            margin_start: 8,
            margin_end: 8,
            margin_top: 4,
            margin_bottom: 4,
        });

        const listBox = new Gtk.ListBox({
            selection_mode: Gtk.SelectionMode.SINGLE,
            css_classes: ['navigation-sidebar'],
        });

        const rowMeta = [];
        for (const sec of sections) {
            const box = new Gtk.Box({
                spacing: 10,
                margin_top: 8,
                margin_bottom: 8,
                margin_start: 8,
                margin_end: 8,
            });
            box.append(new Gtk.Image({icon_name: sec.icon}));
            box.append(new Gtk.Label({label: sec.title, xalign: 0}));
            const row = new Gtk.ListBoxRow({child: box});
            row._section = sec;
            listBox.append(row);
            rowMeta.push(row);
        }

        const contentHeader = new Adw.HeaderBar();
        const contentTitle = new Adw.WindowTitle({title: 'Overview'});
        contentHeader.set_title_widget(contentTitle);

        const contentView = new Adw.ToolbarView();
        contentView.add_top_bar(contentHeader);
        contentView.set_content(stack);

        listBox.connect('row-selected', (_lb, row) => {
            if (!row)
                return;
            stack.set_visible_child_name(row._section.id);
            contentTitle.set_title(row._section.title);
        });

        searchEntry.connect('search-changed', () => {
            const q = searchEntry.get_text().trim().toLowerCase();
            for (const row of rowMeta) {
                const hay = `${row._section.title} ${row._section.keywords}`.toLowerCase();
                row.visible = !q || hay.includes(q);
            }
        });

        listBox.select_row(rowMeta[0]);

        const sidebarHeader = new Adw.HeaderBar();
        sidebarHeader.set_title_widget(new Adw.WindowTitle({title: 'GeniusROS'}));

        const sidebarBox = new Gtk.Box({orientation: Gtk.Orientation.VERTICAL});
        sidebarBox.append(searchEntry);
        const sidebarScroll = new Gtk.ScrolledWindow({
            hscrollbar_policy: Gtk.PolicyType.NEVER,
            vexpand: true,
            child: listBox,
        });
        sidebarBox.append(sidebarScroll);

        const sidebarView = new Adw.ToolbarView();
        sidebarView.add_top_bar(sidebarHeader);
        sidebarView.set_content(sidebarBox);

        const splitView = new Adw.NavigationSplitView({
            sidebar: new Adw.NavigationPage({title: 'GeniusROS', child: sidebarView}),
            content: new Adw.NavigationPage({title: 'Overview', child: contentView}),
        });

        win.set_content(splitView);
        win.present();
    }
});

const app = new GeniusROSControlCenterApp();
app.run([System.programInvocationName, ...ARGV]);
