# Fluid · Slate（流光静谧板面）— Gridea Pro Theme Port

> Port of the Material-inspired Fluid theme featuring a tranquil slate cover hero, overlapping elevated paper board, clean typography, and dark mode.

## Attribution

- **Original Hexo Theme**: [hexo-theme-fluid](https://github.com/fluid-dev/hexo-theme-fluid)
- **Original Author**: Fluid-dev
- **Original License**: GPL-3.0
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Tranquil tall cover hero overlapping an elevated Material paper reading board
- Clean horizontal article items with crisp rounded thumbnails
- Single-column serene reading flow inside the floating board with sticky TOC
- Integrated dark-mode switcher, search modal, links grid, and memos stream

## UX & Layout Fixes in This Port

- Removed Bootstrap JS/CSS payload for instant loading and zero layout shift
- Fixed negative-margin board clipping on mobile viewports
- Refined line-height and measure (68ch) for comfortable CJK long-form reading

## Comment System Integration

Supports **Waline v3**, **Twikoo**, and **Giscus** natively via `templates/partials/comment.html` (case-insensitive `commentSetting.commentPlatform|lower`), with custom CSS matched to this theme's typography, palette, border radius, and light/dark modes:

- **Waline v3**: Full `--waline-*` variable overrides + `.wl-panel`, `.wl-header`, `.wl-editor`, `.wl-btn`, `.wl-card`, `.wl-meta`, `.wl-content`, `.wl-action` rules.
- **Twikoo**: Styled `#twikoo`, `.tk-comments-container`, `.tk-submit`, `.tk-input`, `.tk-meta-input`, `.tk-comment`, `.tk-content`, `.tk-actions`, `.tk-expand`.
- **Giscus**: Dynamic `client.js` loader with `MutationObserver` dark-mode sync (`noborder_light` / `dark_dimmed`).

## Header Controls

Clean inline SVG controls inspired by minimalist reading blogs:
- Search magnifying glass icon (or subtle framed search input) — keyboard shortcuts `/` and `Cmd/Ctrl+K` active with **no visible keycap badge**
- Sun / moon light-dark theme toggle
- 3-line mobile menu drawer trigger

## Pages Included

`index.html`, `blog.html`, `post.html`, `archives.html`, `tags.html`, `tag.html`, `categories.html`, `category.html`, `links.html`, `memos.html`, `404.html`, `pages/about.html`, `pages/guestbook.html`.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **GPL-3.0**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
