# Protium 氕读 (`protium`)

> 轻盈干净的 Material 风格阅读主题，青绿顶栏、立体双列卡片与温润阴影层级。

- **Upstream Repository**: [https://github.com/link9596/typecho-theme-Protium](https://github.com/link9596/typecho-theme-Protium)
- **Original Author**: link9596
- **License**: `MIT` (verbatim upstream license preserved in `LICENSE`)
- **Gridea Pro Port**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: `jinja2` / Pongo2 (13 templates + `partials/header.html` + `partials/comment.html`)
- **Layout Archetype**: `material-teal-cards`

## Features

- Rebuilt directly from the real upstream Typecho theme's visual DNA, colors, typography, and layout hierarchy.
- Modern light & dark mode with `color-scheme` and `localStorage` persistence.
- Inline SVG icons for search, light/dark toggle, and mobile navigation (no visible keyboard shortcut badges; `Cmd/Ctrl+K` listener stays active).
- Real client-side initialization for **Waline v3**, **Twikoo**, and **Giscus** (`commentSetting.commentPlatform|lower`) with `MutationObserver` dark-mode sync.
- Externalized special-page data at `assets/data/projects.json` — swap it with your own JSON file anytime.
