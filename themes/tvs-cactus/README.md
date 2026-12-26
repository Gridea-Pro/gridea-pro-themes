# Cactus (`tvs-cactus`)

Faithful Gridea Pro port of hexo-theme-cactus — authentic retro-terminal monospace rhythm with emerald #2bbc8a and classic dark/light palettes.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/probberechts/hexo-theme-cactus
- **Original Author**: Pieter Robberechts
- **License**: `MIT`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `single` (`max-width: 720px`)
- **Palette (Light)**: Background `#fafafa`, Surface `#ffffff`, Text `#22272a`, Accent `#2bbc8a`, Border `#d6d6d6`
- **Palette (Dark)**: Background `#1d1f21`, Surface `#232629`, Text `#c9cacc`, Accent `#2bbc8a`, Border `#404040`
- **Border Radius**: `3px`
- **Source Files Referenced**: `source/css/_variables.styl, _colors/dark.styl & _colors/classic.styl ($font-family-body: Menlo/Meslo LG, 14px/1.725, #1d1f21 / #fafafa, #2bbc8a, #d480aa)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
