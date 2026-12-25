# Hexo Redefine (Gridea Pro Port)

> Port of hexo-theme-redefine with refined contemporary hairline-card journal styling, sharp contrast, and crisp precision.

- **Original Hexo Theme**: [https://github.com/EvanNotFound/hexo-theme-redefine](https://github.com/EvanNotFound/hexo-theme-redefine)
- **Original Author**: EvanNotFound (Evan Luo)
- **Original License**: GPL-3.0
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Redefine's crisp 1px hairline-bordered journal cards
- Refined modern typographic scale with restrained crimson accent
- Compact metadata row (date, reading time, category, word count)
- Dedicated links, memos, archives, about, and guestbook views

## UX & Design Improvements

- Kept only pure semantic HTML/CSS without heavy icon-font bundles
- Fixed tight mobile card padding and horizontal code overflow
- Balanced hairline borders in dark mode to avoid harsh white outlines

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

Attributed to EvanNotFound (Evan Luo) (GPL-3.0) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **GPL-3.0**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
