# SuJian 素笺 (`sujian`)

> 素笺一纸，温润宣纸底色、松烟墨字、朱砂印章点缀与宋体标题的专注阅读主题。

- **Upstream Repository**: [https://github.com/WishMelz/SuJian](https://github.com/WishMelz/SuJian)
- **Original Author**: WishMelz
- **License**: `MIT` (verbatim upstream license preserved in `LICENSE`)
- **Gridea Pro Port**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: `jinja2` / Pongo2 (13 templates + `partials/header.html` + `partials/comment.html`)
- **Layout Archetype**: `xuan-paper-cinnabar`

## Features

- Rebuilt directly from the real upstream Typecho theme's visual DNA, colors, typography, and layout hierarchy.
- Modern light & dark mode with `color-scheme` and `localStorage` persistence.
- Inline SVG icons for search, light/dark toggle, and mobile navigation (no visible keyboard shortcut badges; `Cmd/Ctrl+K` listener stays active).
- Real client-side initialization for **Waline v3**, **Twikoo**, and **Giscus** (`commentSetting.commentPlatform|lower`) with `MutationObserver` dark-mode sync.
- Externalized special-page data at `assets/data/books.json` — swap it with your own JSON file anytime.
