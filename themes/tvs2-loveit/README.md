# LoveIt · Classic

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[LoveIt](https://github.com/dillonzq/LoveIt)** (Hugo).

- **Original repository**: https://github.com/dillonzq/LoveIt
- **Original author**: Dillon
- **Original license**: MIT (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of LoveIt's `_core/_variables.css` (`#161209`/`#1d6f94` light, `#131417`/`#1b1c20`/`#55bde2` dark) and centered profile + clean article summary rhythm.

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
