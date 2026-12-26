# Butterfly (`tvs-butterfly`)

Faithful Gridea Pro port of hexo-theme-butterfly — bright blue #49B1F5 and cyan #00c4b6 card-driven blog with sticky right aside widgets.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/jerryc127/hexo-theme-butterfly
- **Original Author**: jerryc127
- **License**: `Apache-2.0`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `right-sidebar` (`max-width: 1200px`)
- **Palette (Light)**: Background `#f7f9fe`, Surface `#ffffff`, Text `#4c4948`, Accent `#49b1f5`, Border `#e3e8f0`
- **Palette (Dark)**: Background `#0d0d0d`, Surface `#1a1a1a`, Text `rgba(255, 255, 255, 0.78)`, Accent `#49b1f5`, Border `#2c2c2c`
- **Border Radius**: `8px`
- **Source Files Referenced**: `source/css/var.styl ($bright-blue: #49B1F5, $strong-cyan: #00c4b6, $light-orange: #FF7242, $light-red: #F47466)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
