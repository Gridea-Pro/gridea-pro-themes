# Hexo Kratos (Gridea Pro Port)

> Port of Kratos-Rebirth / Kratos with classic warm-sidebar blog layout, rounded white cards, and gentle serif-friendly prose.

- **Original Hexo Theme**: [https://github.com/Candinya/Kratos-Rebirth](https://github.com/Candinya/Kratos-Rebirth)
- **Original Author**: Candinya (Kratos-Rebirth) & Vtrois
- **Original License**: GPL-3.0
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Signature classic blog + warm right-hand profile/widget sidebar
- Rounded white article cards with excerpt, date, tags, and cover strip
- Author avatar bio card with live posts, categories, and tags stats
- Recent posts, tag cloud, and quick links sidebar blocks

## UX & Design Improvements

- Modernized outdated Bootstrap-era spacing into balanced CSS Grid
- Replaced harsh drop shadows with soft warm ambient elevation
- Improved button touch targets and inline SVG icon crispness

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

Attributed to Candinya (Kratos-Rebirth) & Vtrois (GPL-3.0) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **GPL-3.0**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
