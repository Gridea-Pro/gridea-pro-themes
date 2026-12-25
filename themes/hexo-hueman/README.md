# Hexo Hueman（结构杂志网格）— Gridea Pro Theme Port

> Port of the structured magazine theme Hueman with a bold dark masthead, lead story highlight, two-column editorial card grid, and right-rail widgets.

## Attribution

- **Original Hexo Theme**: [hexo-theme-hueman](https://github.com/ppoffice/hexo-theme-hueman)
- **Original Author**: Ruipeng Zhang (PPOffice)
- **Original License**: GPL-2.0
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Bold magazine masthead with horizontal category/nav bar and subtle search input
- Featured lead story card above a balanced 2-column magazine article grid
- Structured right sidebar with recent posts, categories, tags, and memos
- Crisp editorial typography and responsive mobile drawer

## UX & Layout Fixes in This Port

- Equalized 2-column magazine card heights using flex layout
- Replaced legacy jQuery and FontAwesome with clean inline SVG icons
- Fixed narrow-viewport header crowding and added smooth dark mode

## Comment System Integration

Supports **Waline v3**, **Twikoo**, and **Giscus** natively via `templates/partials/comment.html` (case-insensitive `commentSetting.commentPlatform|lower`), with custom CSS matched to this theme's typography, palette, border radius, and light/dark modes:

- **Waline v3**: Full `--waline-*` variable overrides + `.wl-panel`, `.wl-header`, `.wl-editor`, `.wl-btn`, `.wl-card`, `.wl-meta`, `.wl-content`, `.wl-action` rules.
- **Twikoo**: Styled `#twikoo`, `.tk-comments-container`, `.tk-submit`, `.tk-input`, `.tk-meta-input`, `.tk-comment`, `.tk-content`, `.tk-actions`, `.tk-expand`.
- **Giscus**: Dynamic `client.js` loader with `MutationObserver` dark-mode sync (`light` / `dark`).

## Header Controls

Clean inline SVG controls inspired by minimalist reading blogs:
- Search magnifying glass icon (or subtle framed search input) — keyboard shortcuts `/` and `Cmd/Ctrl+K` active with **no visible keycap badge**
- Sun / moon light-dark theme toggle
- 3-line mobile menu drawer trigger

## Pages Included

`index.html`, `blog.html`, `post.html`, `archives.html`, `tags.html`, `tag.html`, `categories.html`, `category.html`, `links.html`, `memos.html`, `404.html`, `pages/about.html`, `pages/guestbook.html`.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **GPL-2.0**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
