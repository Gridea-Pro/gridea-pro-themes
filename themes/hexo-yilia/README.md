# Hexo Yilia（分栏固定名片）— Gridea Pro Theme Port

> Port of Litten's iconic split-pane Yilia theme with a fixed left profile panel, overlapping circular avatar, and gallery-clean right essay feed.

## Attribution

- **Original Hexo Theme**: [hexo-theme-yilia](https://github.com/litten/hexo-theme-yilia)
- **Original Author**: Litten
- **Original License**: ISC
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Signature fixed left profile column with top tonal header band
- Overlapping circular avatar, bio, vertical nav, and compact tags/categories
- Scrollable right canvas with crisp white essay cards and top-right dates
- Instant slide-out mobile menu and built-in search modal

## UX & Layout Fixes in This Port

- Removed outdated webpack/Node build requirement for pure static delivery
- Rebuilt mobile collapse into a smooth top bar and accessible drawer
- Added dark mode and unified Waline v3 / Twikoo / Giscus comment styling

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

This port retains the original authorship. The verified upstream license is **ISC**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
