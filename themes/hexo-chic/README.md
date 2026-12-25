# Hexo Chic (Gridea Pro Port)

> Port of hexo-theme-Chic with crisp monochrome personal profile card, restrained elegance, and airy essay index.

- **Original Hexo Theme**: [https://github.com/Siricee/hexo-theme-Chic](https://github.com/Siricee/hexo-theme-Chic)
- **Original Author**: Siricee (Bentham)
- **Original License**: CC-BY-NC-SA-4.0
- **Port Author**: 陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **Template Engine**: Jinja2 (Pongo2) — `engine` and `templateEngine` set to `"jinja2"`

## Preserved Features

- Iconic centered Chic profile landing card with crisp typography
- Strict monochrome light/dark polarity inspired by editorial print
- Clean tabular archives and minimalist single-column essay stream
- Fine underline hover links and zero visual noise

## UX & Design Improvements

- Balanced vertical spacing so essays are immediately discoverable below the profile card
- Added inline SVG header icons replacing legacy font-icon dependencies
- Refined code block and blockquote styling in dark mode

## Pages Included

- `index.html`, `blog.html`, `post.html`, `archives.html`, `tags.html`, `tag.html`, `categories.html`, `category.html`, `links.html`, `memos.html`, `404.html`
- Standalone pages: `pages/about.html`, `pages/guestbook.html`

## Comment Systems

Real client initialization in `templates/partials/comment.html` (included on `post.html` and `pages/guestbook.html`):
- **Waline v3** (`@waline/client@v3` CSS + ESM `init`)
- **Twikoo** (`twikoo@1/dist/twikoo.all.min.js`)
- **Giscus** (`https://giscus.app/client.js` with `MutationObserver` dark-mode sync)

## Header Icons & Keyboard Search

Clean inline SVG icons inspired by `https://are.ink` (search, sun/moon theme toggle, 3-line mobile menu). No visible `⌘K` / `Ctrl+K` badges are shown in the UI, while keyboard shortcut listeners (`Cmd/Ctrl+K` and `Esc`) remain active.

## License

Attributed to Siricee (Bentham) (CC-BY-NC-SA-4.0) and ported for Gridea Pro by 陈知予 (Chloe). See `LICENSE` for details.


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **CC-BY-NC-SA-4.0（仅限非商业，衍生须采用同协议）**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
