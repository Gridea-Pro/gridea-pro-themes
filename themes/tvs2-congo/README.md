# TVS2 Congo

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[Congo](https://github.com/jpanther/congo)** (Hugo + Tailwind).

- **Original repository**: https://github.com/jpanther/congo
- **Original author**: James Panther
- **Original license**: MIT (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of Congo's `schemes/congo.css` exact RGB tokens (`zinc` neutral scale + violet `#7c3aed`/`#8b5cf6` primary + fuchsia secondary highlight).

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
