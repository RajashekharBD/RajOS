# RajOS

**RajOS** is a custom Linux desktop operating system based on **Ubuntu 26.04 LTS**, featuring a modernized **GNOME Shell 50.1** desktop environment and **Linux kernel 7.0**.

## Objectives

- **Modern & Unique Desktop Interface:** Refined shell chrome, typography, and cohesive light/dark theming.
- **Customizable Floating Taskbar:** Bottom-centered floating dock with dynamic width, configurable corner radius, background opacity, icon sizing/padding/spacing, and intelligent auto-hide.
- **Redesigned Application Launcher:** Fast, clean launcher with instant search.
- **Improved Window Animations:** Smooth, GPU-friendly window and workspace transitions.
- **Custom Quick Settings & Notifications:** Streamlined controls and grouped notification center.
- **Resource Efficiency:** Reduced RAM and CPU overhead by trimming unnecessary background services and extensions.
- **Custom Bootable ISO:** Reproducible `.deb` packaging and bootable Ubuntu 26.04 LTS ISO image.

## Repository Structure

```text
RajOS/
├── README.md
├── ROADMAP.md
├── .gitignore
└── source/
    ├── gnome-shell-50.1/                          # Upstream GNOME Shell 50.1 (Ubuntu 26.04)
    └── gnome-shell-ubuntu-extensions-50.26.04.8ubuntu/
        └── subprojects/
            └── dash-to-dock/                      # Nested Git repo for RajOS Floating Taskbar
```

## Branching Strategy

- `main` — Stable, tested milestones.
- `develop` — Active integration and feature development.

## Development & Testing

All shell and extension changes are built into an isolated staging directory (`staging/`) and tested in a nested GNOME Shell 50.1 Wayland session (`dbus-run-session -- gnome-shell --devkit --wayland`) without modifying host system files.

## Licensing

Original upstream copyright and license files are preserved in their respective source directories (`source/gnome-shell-50.1/COPYING`, `source/gnome-shell-ubuntu-extensions-50.26.04.8ubuntu/subprojects/dash-to-dock/COPYING`, etc.).
