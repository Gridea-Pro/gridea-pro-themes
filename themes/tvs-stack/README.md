# Stack (`tvs-stack`)

Faithful Gridea Pro port of hugo-theme-stack — iconic 3-column card blog with left profile rail, cover-image article cards, and right widget column.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/CaiJimmy/hugo-theme-stack
- **Original Author**: CaiJimmy
- **License**: `GPL-3.0`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `three-col` (`max-width: 1280px`)
- **Palette (Light)**: Background `#f5f5fa`, Surface `#ffffff`, Text `#2c2c2c`, Accent `#34495e`, Border `rgba(218, 218, 218, 0.6)`
- **Palette (Dark)**: Background `#303030`, Surface `#424242`, Text `rgba(255, 255, 255, 0.9)`, Accent `#ecf0f1`, Border `rgba(255, 255, 255, 0.12)`
- **Border Radius**: `10px`
- **Source Files Referenced**: `assets/scss/variables.scss (--body-background: #f5f5fa / #303030, --accent-color: #34495e / #ecf0f1, --card-background: #fff / #424242, --card-border-radius: 10px)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
