# Hexo Aurora (Gridea Pro Port)

> Port of hexo-theme-aurora with soft modern gradient-accent bento cards, translucent surfaces, and calm futuristic polish.

- **Original Hexo Theme**: [https://github.com/auroral-ui/hexo-theme-aurora](https://github.com/auroral-ui/hexo-theme-aurora)
- **Original Author**: TriDiamond & bennyxguo (auroral-ui)
- **Original License**: MIT
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Soft aurora gradient-accent hero and subtle ambient glow
- Bento card grid mixing a wide featured article with profile & metric tiles
- Pill category filter bar and rounded tag badges
- Dark-first friendly contrast tokens that shine in both light and dark modes

## UX & Design Improvements

- Toned down heavy neon glows into refined pastel-aurora accents for long reading
- Eliminated heavy SPA bundle dependencies in favor of zero-lag static HTML
- Improved heading rhythm and table readability inside article prose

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

Attributed to TriDiamond & bennyxguo (auroral-ui) (MIT) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
