# PaperMod · Rounded

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[PaperMod](https://github.com/adityatelange/hugo-PaperMod)** (Hugo).

- **Original repository**: https://github.com/adityatelange/hugo-PaperMod
- **Original author**: Aditya Telange & nanxiaobei
- **Original license**: MIT (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of PaperMod's `theme-vars.css`, `post-entry.css`, and `header.css` tokens (`--main-width: 720px`, `--nav-width: 1024px`, `--radius: 8px`).

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
