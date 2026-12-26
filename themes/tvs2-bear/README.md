# TVS2 Bear

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[Hugo Bear Blog](https://github.com/janraasch/hugo-bearblog)** (Hugo).

- **Original repository**: https://github.com/janraasch/hugo-bearblog
- **Original author**: Jan Raasch
- **Original license**: MIT (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of Hugo Bear Blog's `layouts/partials/style.html` (`--width: 720px`, `#ffffff` / `#3273dc` light, signature `#01242e` / `#8cc2dd` deep-teal dark mode, dashed rules, monospace `<time>`).

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
