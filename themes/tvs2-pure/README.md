# TVS2 Pure

Faithful source-code-level **Gridea Pro** (`jinja2`/Pongo2) port of **[Astro Theme Pure](https://github.com/cworld1/astro-theme-pure)** (Astro + UnoCSS).

- **Original repository**: https://github.com/cworld1/astro-theme-pure
- **Original author**: CWorld
- **Original license**: Apache-2.0 (see `LICENSE` verbatim)
- **Gridea Pro port author**: [陈知予 (Chloe)](https://chloe-card.vercel.app/)

## Port notes

Faithful port of Astro Theme Pure's `app.css` HSL variables (`--primary: 200 29% 45%` light, `195 95% 85%` dark, `--background: 240 20.54% 5.2%` dark) and `global.css` `fade-in-up` motion.

## Features

- Complete 13-page templates (`index`, `blog`, `post`, `archives`, `tags`, `tag`, `categories`, `category`, `links`, `memos`, `404`, `pages/about`, `pages/guestbook`).
- Light/dark mode toggle synced to `localStorage` and Giscus iframe via `MutationObserver`.
- Clean inline SVG header controls (search, sun/moon toggle, 3-line mobile menu) with zero visible keyboard shortcut badges.
- Deeply themed native comments via `templates/partials/comment.html`: **Waline v3**, **Twikoo**, and **Giscus** (case-insensitive `commentSetting.commentPlatform|lower`).


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
