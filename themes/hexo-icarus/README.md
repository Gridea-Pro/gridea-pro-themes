# Hexo Icarus（三栏卡片门户）— Gridea Pro Theme Port

> Port of PPOffice's delicate 3-column card portal Icarus with balanced profile/feed/widget columns, rounded cards, and clean blue accents.

## Attribution

- **Original Hexo Theme**: [hexo-theme-icarus](https://github.com/ppoffice/hexo-theme-icarus)
- **Original Author**: Ruipeng Zhang (PPOffice)
- **Original License**: MIT
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Balanced 3-column desktop grid (Profile + Categories | Article Cards | Tags + Recent)
- Graceful 2-column tablet and 1-column mobile collapse
- Clean sticky navbar with framed subtle search bar and SVG theme toggle
- Rich cover thumbnails, reading time badges, and structured archive timeline

## UX & Layout Fixes in This Port

- Replaced heavy Bulma framework CSS with compact semantic grid styles
- Equalized widget vertical spacing and prevented cover image aspect distortion
- Fixed navbar wrapping on 1024px–1200px viewports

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

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
