# Butterfly · Hero（全幅视觉双栏）— Gridea Pro Theme Port

> Port of the modern card-based Butterfly theme featuring a full-bleed atmospheric hero, alternating thumbnail cards, sleek info rail, and dark mode.

## Attribution

- **Original Hexo Theme**: [hexo-theme-butterfly](https://github.com/jerryc127/hexo-theme-butterfly)
- **Original Author**: JerryC
- **Original License**: Apache-2.0
- **Gridea Pro Port Author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2)

## Preserved Signature Features

- Full-bleed atmospheric hero header with centered title, tagline, and scroll cue
- Translucent sticky header with clean inline SVG search, theme, and menu icons
- Sleek two-column grid with alternating horizontal cover cards and right info rail
- Profile card counters, announcement widget, tags cloud, and post TOC

## UX & Layout Fixes in This Port

- Eliminated heavy JS parallax stutter with pure CSS atmospheric gradients
- Fixed alternating card image aspect ratio bugs on medium screens
- Improved text contrast over hero and in dark-mode comment containers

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

This port retains the original authorship. The verified upstream license is **Apache-2.0**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
