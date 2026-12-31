# Indexyz 索引志 (`indexyz`)

> 源自 Spectre 风格的极简等宽索引志，以表格台账呈现日期、标题、分类与标签。

- **Upstream Repository**: [https://github.com/gzare/Typecho-Indexyz](https://github.com/gzare/Typecho-Indexyz)
- **Original Author**: gzare
- **License**: `MIT` (verbatim upstream license preserved in `LICENSE`)
- **Gridea Pro Port**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: `jinja2` / Pongo2 (13 templates + `partials/header.html` + `partials/comment.html`)
- **Layout Archetype**: `mono-directory-index`

## Features

- Rebuilt directly from the real upstream Typecho theme's visual DNA, colors, typography, and layout hierarchy.
- Modern light & dark mode with `color-scheme` and `localStorage` persistence.
- Inline SVG icons for search, light/dark toggle, and mobile navigation (no visible keyboard shortcut badges; `Cmd/Ctrl+K` listener stays active).
- Real client-side initialization for **Waline v3**, **Twikoo**, and **Giscus** (`commentSetting.commentPlatform|lower`) with `MutationObserver` dark-mode sync.
- Externalized special-page data at `assets/data/changelog.json` — swap it with your own JSON file anytime.
