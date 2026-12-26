# Cactus · Terminal（极简等宽终端）— Gridea Pro Theme Port

> Port of Pieter Robberechts' minimalist monospace literary theme Cactus, featuring crisp chronological writing lists, emerald underlines, and live dark/light switching.

## Attribution

- **Original Hexo Theme**: [hexo-theme-cactus](https://github.com/probberechts/hexo-theme-cactus)
- **Original Author**: Pieter Robberechts
- **Original License**: MIT
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Ultra-minimalist centered monospace layout with generous whitespace
- Iconic chronological Writing list (YYYY-MM-DD  Title) and compact dot nav
- Signature emerald-green accent underlines in both light and dark modes
- Minimal inline post TOC, clean links list, and literary memos feed

## UX & Layout Fixes in This Port

- Added real runtime dark/light mode toggle (original Cactus fixed colorscheme at build time)
- Improved CJK + monospace fallback stack for sharp bilingual alignment
- Added clean mobile menu and keyboard-accessible search dialog

## Comment System Integration

Supports **Waline v3**, **Twikoo**, and **Giscus** natively via `templates/partials/comment.html` (case-insensitive `commentSetting.commentPlatform|lower`), with custom CSS matched to this theme's typography, palette, border radius, and light/dark modes:

- **Waline v3**: Full `--waline-*` variable overrides + `.wl-panel`, `.wl-header`, `.wl-editor`, `.wl-btn`, `.wl-card`, `.wl-meta`, `.wl-content`, `.wl-action` rules.
- **Twikoo**: Styled `#twikoo`, `.tk-comments-container`, `.tk-submit`, `.tk-input`, `.tk-meta-input`, `.tk-comment`, `.tk-content`, `.tk-actions`, `.tk-expand`.
- **Giscus**: Dynamic `client.js` loader with `MutationObserver` dark-mode sync (`light` / `dark_high_contrast`).

## Header Controls

Clean inline SVG controls inspired by minimalist reading blogs:
- Search magnifying glass icon (or subtle framed search input) — keyboard shortcuts `/` and `Cmd/Ctrl+K` active with **no visible keycap badge**
- Sun / moon light-dark theme toggle
- 3-line mobile menu drawer trigger

## Pages Included

`index.html`, `blog.html`, `post.html`, `archives.html`, `tags.html`, `tag.html`, `categories.html`, `category.html`, `links.html`, `memos.html`, `404.html`, `pages/about.html`, `pages/guestbook.html`.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
