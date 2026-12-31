# SimplePrower 纸页 (`simpleprower`)

> 致敬 ProwerV5 的经典双栏纸面博客，米白信纸主体、湖蓝链接与右侧检索边栏。

- **Upstream Repository**: [https://github.com/CHN-STUDENT/SimpleProwerV5](https://github.com/CHN-STUDENT/SimpleProwerV5)
- **Original Author**: CHN-STUDENT
- **License**: `MIT` (verbatim upstream license preserved in `LICENSE`)
- **Gridea Pro Port**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: `jinja2` / Pongo2 (13 templates + `partials/header.html` + `partials/comment.html`)
- **Layout Archetype**: `classic-paper-right-rail`

## Features

- Rebuilt directly from the real upstream Typecho theme's visual DNA, colors, typography, and layout hierarchy.
- Modern light & dark mode with `color-scheme` and `localStorage` persistence.
- Inline SVG icons for search, light/dark toggle, and mobile navigation (no visible keyboard shortcut badges; `Cmd/Ctrl+K` listener stays active).
- Real client-side initialization for **Waline v3**, **Twikoo**, and **Giscus** (`commentSetting.commentPlatform|lower`) with `MutationObserver` dark-mode sync.
- Externalized special-page data at `assets/data/bookmarks.json` — swap it with your own JSON file anytime.
