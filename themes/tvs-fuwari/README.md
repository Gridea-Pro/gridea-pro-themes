# Fuwari (`tvs-fuwari`)

Faithful Gridea Pro port of Fuwari — hue-tinted oklch bento cards, rounded 1rem geometry, left profile rail, and soft expand hover states.

![preview](./assets/media/preview.png)

## Original Open-Source Attribution

- **Source Repository**: https://github.com/saicaca/fuwari
- **Original Author**: saicaca
- **License**: `MIT`
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Faithful Source Tokens Ported

- **Layout Geometry**: `left-sidebar` (`max-width: 1160px`)
- **Palette (Light)**: Background `#f1f3fa`, Surface `#ffffff`, Text `#232634`, Accent `#5b7cfa`, Border `#e2e6f2`
- **Palette (Dark)**: Background `#161822`, Surface `#212533`, Text `#e8ebf7`, Accent `#8ca2ff`, Border `#33394f`
- **Border Radius**: `16px`
- **Source Files Referenced**: `src/styles/variables.styl & src/styles/main.css (--radius-large: 1rem, oklch hue-based --primary/--page-bg/--card-bg, .card-base & .expand-animation)`

## Features

- Complete **13-page** Gridea Pro (`jinja2` / Pongo2) template coverage
- Header icons inspired by `https://are.ink` (inline SVG search, sun/moon toggle, 3-line mobile menu; zero visible `⌘K`/`Ctrl+K` badges)
- Deeply themed native comment integrations in `templates/partials/comment.html`:
  - **Waline v3** (`--waline-*` variables & `.wl-*` overrides)
  - **Twikoo** (`#twikoo` / `.tk-*` overrides)
  - **Giscus** (`client.js` with `MutationObserver` dark-mode sync)


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
