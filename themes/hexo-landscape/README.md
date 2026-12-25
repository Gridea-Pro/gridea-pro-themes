# Hexo Landscape（经典横幅社论）— Gridea Pro Theme Port

> Port of Hexo's classic banner-editorial Landscape theme with elevated paper cards, right-rail widgets, dark mode, and crisp inline SVG controls.

## Attribution

- **Original Hexo Theme**: [hexo-theme-landscape](https://github.com/hexojs/hexo-theme-landscape)
- **Original Author**: Tommy Chen / Hexo Team
- **Original License**: MIT
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Atmospheric full-width banner header with overlay title and subtitle
- Centered editorial feed with crisp white paper cards and right-rail sidebar
- Subtle framed search input, theme switcher, and responsive mobile drawer
- Clean archives timeline, tags/categories cloud, links grid, and memos stream

## UX & Layout Fixes in This Port

- Replaced legacy jQuery popup search and icon font with lightweight inline SVG controls and keyboard-accessible modal
- Fixed narrow-screen horizontal overflow on code blocks and sidebar collapse
- Elevated dark-mode contrast for blockquotes, tables, and meta bars

## Comment System Integration

Supports **Waline v3**, **Twikoo**, and **Giscus** natively via `templates/partials/comment.html` (case-insensitive `commentSetting.commentPlatform|lower`), with custom CSS matched to this theme's typography, palette, border radius, and light/dark modes:

- **Waline v3**: Full `--waline-*` variable overrides + `.wl-panel`, `.wl-header`, `.wl-editor`, `.wl-btn`, `.wl-card`, `.wl-meta`, `.wl-content`, `.wl-action` rules.
- **Twikoo**: Styled `#twikoo`, `.tk-comments-container`, `.tk-submit`, `.tk-input`, `.tk-meta-input`, `.tk-comment`, `.tk-content`, `.tk-actions`, `.tk-expand`.
- **Giscus**: Dynamic `client.js` loader with `MutationObserver` dark-mode sync (`light` / `dark_dimmed`).

## Header Controls

Clean inline SVG controls inspired by minimalist reading blogs:
- Search magnifying glass icon (or subtle framed search input) — keyboard shortcuts `/` and `Cmd/Ctrl+K` active with **no visible keycap badge**
- Sun / moon light-dark theme toggle
- 3-line mobile menu drawer trigger

## Pages Included

`index.html`, `blog.html`, `post.html`, `archives.html`, `tags.html`, `tag.html`, `categories.html`, `category.html`, `links.html`, `memos.html`, `404.html`, `pages/about.html`, `pages/guestbook.html`.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
