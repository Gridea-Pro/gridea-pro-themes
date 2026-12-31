# iMM 简读 (`imm`)

> 紧凑移动端优先的 640px 单栏阅读流，搭配渐变横幅、置顶徽章与轻盈卡片。

- **Upstream Repository**: [https://github.com/airinghost/typecho-theme-imm](https://github.com/airinghost/typecho-theme-imm)
- **Original Author**: airinghost / ZhangJet
- **License**: `GPL-3.0` (verbatim upstream license preserved in `LICENSE`)
- **Gridea Pro Port**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: `jinja2` / Pongo2 (13 templates + `partials/header.html` + `partials/comment.html`)
- **Layout Archetype**: `gradient-hero-cards`

## Features

- Rebuilt directly from the real upstream Typecho theme's visual DNA, colors, typography, and layout hierarchy.
- Modern light & dark mode with `color-scheme` and `localStorage` persistence.
- Inline SVG icons for search, light/dark toggle, and mobile navigation (no visible keyboard shortcut badges; `Cmd/Ctrl+K` listener stays active).
- Real client-side initialization for **Waline v3**, **Twikoo**, and **Giscus** (`commentSetting.commentPlatform|lower`) with `MutationObserver` dark-mode sync.
- Externalized special-page data at `assets/data/reading.json` — swap it with your own JSON file anytime.
