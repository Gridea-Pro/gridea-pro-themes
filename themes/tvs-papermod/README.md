# PaperMod (`tvs-papermod`)

Faithful Gridea Pro port of hugo-PaperMod — crisp monochrome high-contrast cards, 720px reading measure, and balanced dark mode surfaces.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/adityatelange/hugo-PaperMod
- **Original Author**: nanxiaobei and adityatelange
- **License**: `MIT`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `single` (`max-width: 760px`)
- **Palette (Light)**: Background `#f5f5f5`, Surface `#ffffff`, Text `#1f1f1f`, Accent `#1e1e1e`, Border `#eeeeee`
- **Palette (Dark)**: Background `#1d1e20`, Surface `#2e2e33`, Text `#c4c4c5`, Accent `#dadadb`, Border `#333333`
- **Border Radius**: `8px`
- **Source Files Referenced**: `assets/css/core/theme-vars.css (--nav-width: 1024px, --main-width: 720px, --radius: 8px, --theme: rgb(255,255,255)/rgb(29,30,32), --entry: #fff/rgb(46,46,51))`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
