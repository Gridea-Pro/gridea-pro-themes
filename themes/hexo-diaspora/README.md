# Hexo Diaspora (Gridea Pro Port)

> Port of hexo-theme-diaspora with atmospheric full-bleed cover gallery split, poetic typography, and serene pacing.

- **Original Hexo Theme**: [https://github.com/Fechin/hexo-theme-diaspora](https://github.com/Fechin/hexo-theme-diaspora)
- **Original Author**: Fechin / dmoosocool
- **Original License**: MIT
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Signature Diaspora full-bleed cover hero split with featured essay info
- Alternating gallery-style article rows pairing imagery with quiet prose
- Minimal serif display headlines and generous vertical breathing room
- Focused distraction-free reading column on post pages

## UX & Design Improvements

- Removed fragile AJAX/history hijack transitions so back/forward works cleanly
- Added accessible dark mode and clean keyboard search without clutter
- Fixed full-bleed hero image clipping across ultrawide and mobile screens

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

Attributed to Fechin / dmoosocool (MIT) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
