# AstroPaper (`tvs-astropaper`)

Faithful Gridea Pro port of AstroPaper — minimal editorial layout with crisp hairline dividers, monospace accents, and wavy active navigation.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/satnaing/astro-paper
- **Original Author**: Sat Naing
- **License**: `MIT`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `single` (`max-width: 768px`)
- **Palette (Light)**: Background `#fdfdfd`, Surface `#ffffff`, Text `#282728`, Accent `#006cac`, Border `#ece9e9`
- **Palette (Dark)**: Background `#212737`, Surface `#2a3145`, Text `#eaedf3`, Accent `#ff6b01`, Border `#ab4b08`
- **Border Radius**: `6px`
- **Source Files Referenced**: `src/styles/theme.css & src/styles/global.css (--background: #fdfdfd / #212737, --foreground: #282728 / #eaedf3, --accent: #006cac / #ff6b01, --border: #ece9e9 / #ab4b08, max-w-3xl)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
