# Yangtuo 羊驼 (`yangtuo`)

> 源自 PureCSS 经典双栏分屏，深石青左侧名片导航与右侧翡翠绿轻盈文章流。

- **Upstream Repository**: [https://github.com/wangbuhui/yangtuo](https://github.com/wangbuhui/yangtuo)
- **Original Author**: wangbuhui
- **License**: `MIT` (verbatim upstream license preserved in `LICENSE`)
- **Gridea Pro Port**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: `jinja2` / Pongo2 (13 templates + `partials/header.html` + `partials/comment.html`)
- **Layout Archetype**: `slate-split-emerald`

## Features

- Rebuilt directly from the real upstream Typecho theme's visual DNA, colors, typography, and layout hierarchy.
- Modern light & dark mode with `color-scheme` and `localStorage` persistence.
- Inline SVG icons for search, light/dark toggle, and mobile navigation (no visible keyboard shortcut badges; `Cmd/Ctrl+K` listener stays active).
- Real client-side initialization for **Waline v3**, **Twikoo**, and **Giscus** (`commentSetting.commentPlatform|lower`) with `MutationObserver` dark-mode sync.
- Externalized special-page data at `assets/data/uses.json` — swap it with your own JSON file anytime.
