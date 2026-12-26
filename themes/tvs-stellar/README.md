# Stellar (`tvs-stellar`)

Faithful Gridea Pro port of hexo-theme-stellar — modular sidebar-first knowledge & blog layout with translucent slate blocks and sky-blue tokens.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/xaoxuu/hexo-theme-stellar
- **Original Author**: xaoxuu
- **License**: `MIT`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `left-sidebar` (`max-width: 1220px`)
- **Palette (Light)**: Background `#f8f9fb`, Surface `#ffffff`, Text `#1f2329`, Accent `#4ba7ee`, Border `rgba(15, 23, 42, 0.08)`
- **Palette (Dark)**: Background `#14161a`, Surface `#1c1f26`, Text `#e8eaf0`, Accent `#1bcdfc`, Border `rgba(255, 255, 255, 0.11)`
- **Border Radius**: `12px`
- **Source Files Referenced**: `source/css/_defines/const.styl & theme_base.styl ($color-md-light-blue: #4BA7EE, $color-mac-cyan: #1BCDFC, --background hsla, --block, --block-border)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
