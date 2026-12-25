# Hexo Maupassant（大道至简纸墨）— Gridea Pro Theme Port

> Port of the beloved paper-and-ink Maupassant theme with a bottom-ruled tab header, refined essay typography, crisp sidebar widgets, and dark mode.

## Attribution

- **Original Hexo Theme**: [maupassant-hexo](https://github.com/tufu9441/maupassant-hexo)
- **Original Author**: tufu9441 / Cho / icylogic
- **Original License**: MIT
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Iconic bottom-ruled masthead with right-aligned bordered navigation tabs
- Clean 72% essay column paired with a crisp 28% right sidebar
- Subtle framed sidebar search box, categories, recent posts, tags, and links
- Elevated paper-and-ink CJK serif headings and comfortable reading rhythm

## UX & Layout Fixes in This Port

- Modernized font stack for crisp Chinese/Latin serif-sans balance
- Added accessible dark mode and responsive single-column mobile collapse
- Added real inline SVG header icons and full multi-engine comment support

## Comment System Integration

Supports **Waline v3**, **Twikoo**, and **Giscus** natively via `templates/partials/comment.html` (case-insensitive `commentSetting.commentPlatform|lower`), with custom CSS matched to this theme's typography, palette, border radius, and light/dark modes:

- **Waline v3**: Full `--waline-*` variable overrides + `.wl-panel`, `.wl-header`, `.wl-editor`, `.wl-btn`, `.wl-card`, `.wl-meta`, `.wl-content`, `.wl-action` rules.
- **Twikoo**: Styled `#twikoo`, `.tk-comments-container`, `.tk-submit`, `.tk-input`, `.tk-meta-input`, `.tk-comment`, `.tk-content`, `.tk-actions`, `.tk-expand`.
- **Giscus**: Dynamic `client.js` loader with `MutationObserver` dark-mode sync (`noborder_light` / `dark`).

## Header Controls

Clean inline SVG controls inspired by minimalist reading blogs:
- Search magnifying glass icon (or subtle framed search input) — keyboard shortcuts `/` and `Cmd/Ctrl+K` active with **no visible keycap badge**
- Sun / moon light-dark theme toggle
- 3-line mobile menu drawer trigger

## Pages Included

`index.html`, `blog.html`, `post.html`, `archives.html`, `tags.html`, `tag.html`, `categories.html`, `category.html`, `links.html`, `memos.html`, `404.html`, `pages/about.html`, `pages/guestbook.html`.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
