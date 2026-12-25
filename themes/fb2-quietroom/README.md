# Quietroom (`fb2-quietroom`)

> Serene Ghost-style photography and reading journal with wide airy margins.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [Siwei Li](https://siwei.li/)
- **Visual Notes:** ForeverBlog member (#5984). Inspired by its serene Ghost-style vertical rhythm, calm chalk-and-slate palette, quiet hairline dividers, and focus on photography alongside reflective writing.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#FCFCFB` | `#FFFFFF` | `#1C2124` | `#626C72` | `#E3E7E9` | `#2D5F73` |
| Dark | `#131619` | `#1A1F23` | `#ECEFF1` | `#98A4AC` | `#2A3238` | `#6FA6BC` |

- **Layout archetype:** `ghost_journal` (`header: split_minimal`)
- **Heading font stack:** `"Source Serif 4", "Noto Serif SC", Georgia, serif`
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
