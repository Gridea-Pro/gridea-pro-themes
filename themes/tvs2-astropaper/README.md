# AstroPaper · Dashed

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[AstroPaper](https://github.com/satnaing/astro-paper)** (Astro + Tailwind v4).

- **Original repository**: https://github.com/satnaing/astro-paper
- **Original author**: Sat Naing
- **Original license**: MIT (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of AstroPaper's `theme.css` (`#fdfdfd`/`#006cac` light, `#212737`/`#ff6b01` dark) and `global.css` (`max-w-3xl`, wavy active nav, dashed borders).

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
