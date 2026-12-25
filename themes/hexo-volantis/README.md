# Hexo Volantis (Gridea Pro Port)

> Port of hexo-theme-volantis with refined floating glass nav, modular content cards, and elevated typography.

- **Original Hexo Theme**: [https://github.com/volantis-x/hexo-theme-volantis](https://github.com/volantis-x/hexo-theme-volantis)
- **Original Author**: Volantis Team (volantis-x)
- **Original License**: MIT
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Floating pill-shaped glassmorphic navigation bar
- Modular post cards with category badge, reading time, and cover thumbnail
- Structured sidebar widgets (author card, categories, hot tags, recent memos)
- Full Gridea Pro pages: blog, archives, tags, categories, links, memos, about, guestbook

## UX & Design Improvements

- Replaced dense multi-row original nav with crisp single-row floating bar + inline SVG icons
- Removed cluttered third-party widget scripts for fast static rendering
- Improved line height (1.82) and CJK spacing for comfortable long-form reading
- Fixed mobile drawer contrast and overflow on narrow viewports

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

Attributed to Volantis Team (volantis-x) (MIT) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
