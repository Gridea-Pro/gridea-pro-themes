# ComBook 文档知识库 (`combook`)

> 专业文档中心与知识库布局，左侧固定树形目录、蓝色焦点色与双栏阅读区。

- **Upstream Repository**: [https://github.com/com-box/ComBook](https://github.com/com-box/ComBook)
- **Original Author**: com-box
- **License**: `MIT` (verbatim upstream license preserved in `LICENSE`)
- **Gridea Pro Port**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: `jinja2` / Pongo2 (13 templates + `partials/header.html` + `partials/comment.html`)
- **Layout Archetype**: `docs-knowledge-shell`

## Features

- Rebuilt directly from the real upstream Typecho theme's visual DNA, colors, typography, and layout hierarchy.
- Modern light & dark mode with `color-scheme` and `localStorage` persistence.
- Inline SVG icons for search, light/dark toggle, and mobile navigation (no visible keyboard shortcut badges; `Cmd/Ctrl+K` listener stays active).
- Real client-side initialization for **Waline v3**, **Twikoo**, and **Giscus** (`commentSetting.commentPlatform|lower`) with `MutationObserver` dark-mode sync.
- Externalized special-page data at `assets/data/docs.json` — swap it with your own JSON file anytime.
