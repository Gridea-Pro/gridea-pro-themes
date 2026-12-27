# Darkroom (`fb2-darkroom`)

> Travel-photography gallery showcase with widescreen 16:10 frames and brass accents.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [一间生活｜旅拍摄影](https://ncnccn.cn/)
- **Visual Notes:** ForeverBlog ecosystem travel photography blog. Inspired by its photo-essay storytelling rhythm, widescreen image framing, quiet caption typography, and analog brass accent.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#F6F6F5` | `#FFFFFF` | `#181817` | `#666662` | `#DFDFDA` | `#A67446` |
| Dark | `#0F1012` | `#17191C` | `#EFEFEB` | `#9E9E98` | `#2A2C31` | `#D29F6D` |

- **Layout archetype:** `photo_gallery` (`header: clean_bar`)
- **Heading font stack:** `"Noto Serif SC", "Songti SC", Georgia, serif`
- **Body font stack:** `"Inter", "PingFang SC", "Noto Sans SC", system-ui, sans-serif`

## Included Templates (13 Pages)

`index.html`, `blog.html`, `post.html`, `archives.html`, `tags.html`, `tag.html`, `categories.html`, `category.html`, `links.html`, `memos.html`, `404.html`, `pages/about.html`, `pages/guestbook.html`

## Native Comment Support

Deeply themed styling for all three native comment platforms (via `templates/partials/comment.html`, case-insensitive `commentSetting.commentPlatform|lower`):

- **Waline v3** — complete `--waline-*` variables and `.wl-*` overrides in light and dark modes
- **Twikoo** — complete `#twikoo` / `.tk-*` / `.el-*` overrides in light and dark modes
- **Giscus** — native `client.js` embed with `MutationObserver` dark-mode sync (`light` / `dark_dimmed`)

## Accessibility & Header Controls

- Clean inline SVG icons: magnifying-glass search trigger, sun/moon theme switch, and 3-line mobile menu button
- Client-side instant search modal with keyboard shortcut listener (`Cmd/Ctrl+K`, `Escape`) — no visual shortcut badges cluttering the header

## License

MIT © 2026 [陈知予 (Chloe)](https://chloe-card.vercel.app/)
