# Hexo Keep (Gridea Pro Port)

> Port of hexo-theme-keep as a calm minimalist Chinese reading room with crisp vertical rhythm and generous margins.

- **Original Hexo Theme**: [https://github.com/XPoet/hexo-theme-keep](https://github.com/XPoet/hexo-theme-keep)
- **Original Author**: XPoet
- **Original License**: GPL-3.0
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Keep's signature serene single-column reading layout
- Crisp horizontal hairline cards with generous vertical rhythm
- Clean reading progress bar and sticky TOC on article pages
- Minimalist archive timeline and subtle pill tags

## UX & Design Improvements

- Tuned CJK measure (max 68ch) and line-height (1.88) for eye comfort
- Unified header icon weights to match https://are.ink visual simplicity
- Removed redundant corner widget clutter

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

Attributed to XPoet (GPL-3.0) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **GPL-3.0**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
