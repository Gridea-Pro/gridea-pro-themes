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
