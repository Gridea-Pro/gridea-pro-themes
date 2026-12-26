# TVS2 Blowfish

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[Blowfish](https://github.com/nunocoracao/blowfish)** (Hugo + Tailwind).

- **Original repository**: https://github.com/nunocoracao/blowfish
- **Original author**: Nuno Coração
- **Original license**: MIT (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of Blowfish's `schemes/blowfish.css` exact slate neutral (`#f8fafc`–`#0f172a`), blue primary (`#3b82f6`/`#2563eb`), and cyan secondary (`#06b6d4`) tokens.

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
