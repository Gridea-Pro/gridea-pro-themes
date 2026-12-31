# Nosky 无穹 (`nosky`)

> 无穹极简响应式文学日志，居窄栏阅读、清透青蓝点缀与细腻留白节奏。

- **Upstream Repository**: [https://github.com/ayorishy/Nosky-Typecho-theme](https://github.com/ayorishy/Nosky-Typecho-theme)
- **Original Author**: ayorishy
- **License**: `BSD-2-Clause` (verbatim upstream license preserved in `LICENSE`)
- **Gridea Pro Port**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: `jinja2` / Pongo2 (13 templates + `partials/header.html` + `partials/comment.html`)
- **Layout Archetype**: `minimal-literary-narrow`

## Features

- Rebuilt directly from the real upstream Typecho theme's visual DNA, colors, typography, and layout hierarchy.
- Modern light & dark mode with `color-scheme` and `localStorage` persistence.
- Inline SVG icons for search, light/dark toggle, and mobile navigation (no visible keyboard shortcut badges; `Cmd/Ctrl+K` listener stays active).
- Real client-side initialization for **Waline v3**, **Twikoo**, and **Giscus** (`commentSetting.commentPlatform|lower`) with `MutationObserver` dark-mode sync.
- Externalized special-page data at `assets/data/gallery.json` — swap it with your own JSON file anytime.
