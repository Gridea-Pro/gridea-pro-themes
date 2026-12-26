# Chirpy (`tvs-chirpy`)

Faithful Gridea Pro port of jekyll-theme-chirpy — fixed 260px left profile rail, crisp topbar, #0056b2 link blue, and airy light/dark reading panes.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/cotes2020/jekyll-theme-chirpy
- **Original Author**: Cotes Chung
- **License**: `MIT`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `left-sidebar` (`max-width: 1250px`)
- **Palette (Light)**: Background `#ffffff`, Surface `#ffffff`, Text `#34343c`, Accent `#0056b2`, Border `#efefef`
- **Palette (Dark)**: Background `#1b1b1e`, Surface `#1e1e1e`, Text `#afb0b1`, Accent `#8ab4f8`, Border `#2c2d2d`
- **Border Radius**: `10px`
- **Source Files Referenced**: `_sass/themes/_light.scss, _dark.scss & _variables.scss (--sidebar-bg: #f6f8fa / #1e1e1e, --main-bg: #fff / rgb(27,27,30), --link-color: #0056b2 / rgb(138,180,248), $sidebar-width: 260px)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
