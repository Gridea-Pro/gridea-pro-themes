# Even (`tvs-even`)

Faithful Gridea Pro port of hugo-theme-even — signature vermilion #c05b4d accent bar, warm #f8f5ec paper highlights, and 800px literary reading measure.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/olOwOlo/hugo-theme-even
- **Original Author**: olOwOlo
- **License**: `MIT`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `single` (`max-width: 800px`)
- **Palette (Light)**: Background `#fefefe`, Surface `#ffffff`, Text `#34495e`, Accent `#c05b4d`, Border `#e6e6e6`
- **Palette (Dark)**: Background `#1a1818`, Surface `#232020`, Text `#dedbd8`, Accent `#d97768`, Border `#383331`
- **Border Radius**: `4px`
- **Source Files Referenced**: `assets/sass/_variables.scss ($theme-color: #c05b4d, $deputy-color: #f8f5ec, $global-font-color: #34495e, $global-body-width: 800px)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
