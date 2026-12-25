# Whisper (`fb2-whisper`)

> Soft poetic micro-essay theme with linen-ivory ground and rosewood accents.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [呢喃](https://ninan.me/)
- **Visual Notes:** ForeverBlog member (1y+). Inspired by its delicate poetic tone, soft linen-ivory surfaces, unhurried narrow reading column, and subtle rosewood warmth.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#FCF9F7` | `#FFFFFF` | `#2A2022` | `#756366` | `#E9DEDA` | `#B5656A` |
| Dark | `#1A1618` | `#231E20` | `#F2EAEB` | `#B09CA0` | `#3A3034` | `#D6898E` |

- **Layout archetype:** `poetic_column` (`header: centered_brand`)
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
