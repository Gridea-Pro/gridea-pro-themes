# Fogpaper / 雾纸

Gridea Pro Jinja2 (Pongo2) editorial theme. Light by default, with restrained gray-blue typography, a static ink motif, and an optional manual dark mode.

![Fogpaper — generic fixture preview](assets/media/preview.png)

## Installation

Place the `fogpaper` directory in Gridea Pro's themes folder. Select Fogpaper in theme settings, configure the site name, description, menus and optional avatar, then render the site. RSS, tags, categories, friend links, memos and SEO are provided by Gridea Pro.

## Settings

| Parameter | Purpose |
| --- | --- |
| fogpaperEyebrow | Short label above the home title |
| fogpaperAbout | Optional plain-text About copy |
| socialGithub / socialTwitter | Optional public profile URLs |
| footerSlogan | Optional footer sentence |

The search modal opens from the header or footer without leaving the page. The fallback URL `/search/?q=...` also reads the same-origin `/api/search.json`. Results are rendered as text, not raw HTML; no search provider or CDN is required.

## Comments

In Gridea Pro's built-in comment settings, enable comments and choose Waline or Giscus. For **Waline**, set the public HTTPS server URL. For **Giscus**, configure the repository, repository ID, discussion category and category ID. The bundled Waline 3.18.0 UMD and CSS are served from the blog itself (no CDN dependency), with the included upstream MIT license. Waline requires HTTPS and rejects insecure URLs or embedded credentials. The relevant service is loaded only after the reader selects “加载评论”, and follows the theme's light/dark setting. Giscus requires Discussions and the Giscus GitHub app to be enabled on the designated public repository.

Waline and Giscus are optional third-party services. They require network access and a working server/repository configured by the site owner. No comments SDK is loaded if comments are disabled; unsupported or incomplete settings show a polite unavailable message. Do not place service secrets in theme settings.

## Accessibility and performance

Keyboard navigation, focus outlines, skip link, touch targets, responsive menus, native collapsible table of contents, wide-code/table/formula scrolling, lazy list covers, light-first design and print stylesheet. No external font, simulation or animation dependencies.

## Attribution

Original CSS, markup and scripts built on the official Gridea Pro theme builder scaffold (MIT). Visual inspiration: [Sumi](https://github.com/kpab/astro-sumi), MIT, copyright 2026 kpab; its license is preserved. No Sumi demo text, image assets, fonts, simulation or scripts are incorporated.

Theme author: Alano. Licenses: MIT, see LICENSE, LICENSE-SUMI, and the bundled Waline license at assets/media/fogpaper-waline/LICENSE.


## Optional installed-web-app pull to refresh

Set **已安装 PWA 下拉刷新** to “启用” only if the host already provides an installed standalone web app. The theme adds a small local gesture controller and indicator, not an installer, service worker, manifest, splash image or site identity. Normal browser tabs and non-touch desktops are unaffected. Input fields, scrollable sections, dialogs and already-open or loading third-party comments prevent the custom gesture; this deliberately protects drafts that cannot be safely inspected. Reduced-motion settings are respected. The browser controls its own installation and startup experience.

The dark palette is neutral graphite, and mobile adjacent-article links use independent full-width rows. Waline's editorial styling does not replace the service's normal privacy or login settings. Per-site analytics, translated content and native launch images are intentionally outside this generic theme.

Regression: `node --test themes/fogpaper/tests/pwa-refresh.test.cjs` from the theme repository root (Node built-in test runner; no extra dependencies). The synthetic fixture was rendered with Gridea Pro 1.4.0 and exercised in isolated Chromium 141 without sending comments; 320/390/430/1280px, mobile metadata and archive date positions, adjacent-link alignment, reduced heading sizes, neutral dark palette, Waline click-to-load and control sizing, standalone opt-in/default-off and a protected unsent draft. Actual installed iOS device behavior is not claimed from the simulated browser.
