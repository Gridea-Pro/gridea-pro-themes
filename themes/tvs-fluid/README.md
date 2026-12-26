# Fluid (`tvs-fluid`)

Faithful Gridea Pro port of hexo-theme-fluid — Material banner hero paired with an elevated floating paper sheet and #30a9de sky accents.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/fluid-dev/hexo-theme-fluid
- **Original Author**: fluid-dev
- **License**: `GPL-3.0`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `banner-sheet` (`max-width: 1040px`)
- **Palette (Light)**: Background `#eeeeee`, Surface `#ffffff`, Text `#2c3e50`, Accent `#30a9de`, Border `#eaecef`
- **Palette (Dark)**: Background `#181c27`, Surface `#252d38`, Text `#c4c6c9`, Accent `#30a9de`, Border `#435266`
- **Border Radius**: `8px`
- **Source Files Referenced**: `source/css/_variables/base.styl ($body-bg-color: #eee / #181c27, $text-color: #3c4858 / #c4c6c9, $post-text-color: #2c3e50, $link-hover-color: #30a9de, $line-color: #eaecef / #435266)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
