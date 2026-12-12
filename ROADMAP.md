# GeniusROS Development Roadmap

## Phase 1: Custom Floating Taskbar (`dash-to-dock`)
- [x] Establish Git baseline (`f3b7568`)
- [x] Step 1 & 2: GSettings schema, defaults, and bottom-centered floating geometry (`db9bbb8`)
- [ ] Step 3: Dynamic theming (`border-radius`, `background-opacity`, `icon-padding`, `icon-spacing`, light/dark contrast)
- [ ] Step 4: Smooth hover animations and modern running indicators
- [ ] Step 5: Preferences UI integration and isolated nested-session verification

## Phase 2: Visual Identity & Shell Theme
- [ ] Customize `gnome-shell-50.1/data/theme/` SCSS variables, panel styling, and elevation

## Phase 3: Redesigned Application Launcher
- [ ] Rework `appDisplay.js`, `iconGrid.js`, and `searchController.js` for a fast, modern launcher

## Phase 4: Window & Workspace Animations
- [ ] Tune easing curves and transforms in `windowManager.js` and `workspaceAnimation.js`

## Phase 5: Quick Settings & Notifications
- [ ] Redesign `quickSettings.js`, `js/ui/status/*`, `messageTray.js`, and `dateMenu.js`

## Phase 6: RAM & CPU Optimization
- [ ] Audit and trim unused Ubuntu extensions (`snapd-search-provider`, `web-search-provider`, etc.) and profile GJS memory/CPU usage

## Phase 7: Custom Bootable Ubuntu 26.04 ISO
- [ ] Build custom `.deb` packages, configure `dconf` defaults, and generate a bootable ISO
