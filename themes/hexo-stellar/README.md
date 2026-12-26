# Stellar · Docs (Gridea Pro Port)

> Port of hexo-theme-stellar with structured docs-and-journal split layout, sticky left rail, and clean hierarchy.

- **Original Hexo Theme**: [https://github.com/xaoxuu/hexo-theme-stellar](https://github.com/xaoxuu/hexo-theme-stellar)
- **Original Author**: xaoxuu
- **Original License**: MIT
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Signature left-rail docs/wiki layout paired with right-hand journal stream
- Integrated framed search bar in the rail for fast keyboard discovery
- Breadcrumb-style article header with structured metadata and TOC
- Dedicated wiki-like categories, archives timeline, links, and memos views

## UX & Design Improvements

- Collapsed deep nested sidebar menus into clean scannable top-level groups
- Unified light/dark surface tokens so code blocks and callouts stay legible
- Added responsive top bar fallback below 960px so mobile never feels cramped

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

Attributed to xaoxuu (MIT) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
