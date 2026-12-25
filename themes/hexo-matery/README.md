# Hexo Matery (Gridea Pro Port)

> Port of hexo-theme-matery with elevated material card grid, crisp hero header, and clean geometric hierarchy.

- **Original Hexo Theme**: [https://github.com/blinkfox/hexo-theme-matery](https://github.com/blinkfox/hexo-theme-matery)
- **Original Author**: blinkfox
- **Original License**: Apache-2.0
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Elevated Material Design cards with crisp depth and rounded media headers
- Signature overlapping featured-panel band below the site hero
- Balanced 3-column responsive grid on index and blog pages
- Clean chip-style tags and structured category cards

## UX & Design Improvements

- Replaced heavy Materialize CSS + jQuery stack with lightweight native CSS Grid
- Removed garish neon rainbow gradients in favor of cohesive teal/indigo elevation
- Added consistent focus states and high-contrast dark mode surfaces

## Pages Included

- `index.html`, `blog.html`, `post.html`, `archives.html`, `tags.html`, `tag.html`, `categories.html`, `category.html`, `links.html`, `memos.html`, `404.html`
- Standalone pages: `pages/about.html`, `pages/guestbook.html`

## Comment Systems

Real client initialization in `templates/partials/comment.html` (included on `post.html` and `pages/guestbook.html`):
- **Waline v3** (`@waline/client@v3` CSS + ESM `init`)
- **Twikoo** (`twikoo@1/dist/twikoo.all.min.js`)
- **Giscus** (`https://giscus.app/client.js` with `MutationObserver` dark-mode sync)

## Header Icons & Keyboard Search

Clean inline SVG icons inspired by `https://are.ink` (search, sun/moon theme toggle, 3-line mobile menu). No visible `⌘K` / `Ctrl+K` badges are shown in the UI, while keyboard shortcut listeners (`Cmd/Ctrl+K` and `Esc`) remain active.

## License

Attributed to blinkfox (Apache-2.0) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **Apache-2.0**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
