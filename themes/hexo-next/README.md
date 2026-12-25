# Hexo NexT（学者双栏手记）— Gridea Pro Theme Port

> Port of the iconic scholarly NexT (Muse/Pisces) theme featuring a crisp left brand card, reading counters, article TOC rail, and dark mode.

## Attribution

- **Original Hexo Theme**: [hexo-theme-next](https://github.com/iissnan/hexo-theme-next)
- **Original Author**: iissnan / theme-next
- **Original License**: MIT
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Signature Pisces dual-card layout with deep charcoal brand crest box
- Left rail author profile, post/category/tag counters, and vertical nav
- Spacious reading card with top hairline accent and reading progress bar
- Scholarly serif-sans pairing, sticky post TOC, and related reading cards

## UX & Layout Fixes in This Port

- Unified Muse/Pisces spacing rhythm and removed legacy Velocity.js animation lag
- Fixed TOC anchor scroll offset and mobile drawer overlap on short viewports
- Added accessible focus outlines and seamless dark-mode surface hierarchy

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

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
