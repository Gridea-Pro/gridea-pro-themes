# TVS2 Tailwind Starter

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[Tailwind Next.js Starter Blog](https://github.com/timlrx/tailwind-nextjs-starter-blog)** (Next.js + Tailwind v4).

- **Original repository**: https://github.com/timlrx/tailwind-nextjs-starter-blog
- **Original author**: Timothy Lin
- **Original license**: MIT (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of `tailwind-nextjs-starter-blog`'s `css/tailwind.css` rose-pink primary palette (`#ec4899` / `#db2777`, gray-950 `#030712` dark) and iconic split-column divided post rows.

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
