# TVS2 Typo

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[Typo](https://github.com/tomfran/typo)** (Hugo).

- **Original repository**: https://github.com/tomfran/typo
- **Original author**: Francesco Tomaselli
- **Original license**: MIT (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of Typo's `vars.css` (`--main-width: 780px`, `--font-body: Literata`, `--code-border-radius: 10px`) and `colors/base16-default.css`.

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
