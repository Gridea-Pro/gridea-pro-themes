# Island (`fb2-island`)

> Higan-inspired ultra-minimal chronological index with crisp monospace dates.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [皓子的小站](https://howiehz.top/)
- **Visual Notes:** ForeverBlog-listed digital island. Inspired by its Higan-style compact chronological archive layout, crisp monospace date stamps, minimal visual noise, and clean link directory footer.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#FAFAFA` | `#FFFFFF` | `#17191C` | `#646B75` | `#E3E6EA` | `#3563E9` |
| Dark | `#121316` | `#191B1F` | `#EAECEF` | `#939BA7` | `#2A2E36` | `#6E92FA` |

- **Layout archetype:** `chrono_index` (`header: split_minimal`)
- **Heading font stack:** `"Inter", "PingFang SC", "Noto Sans SC", system-ui, sans-serif`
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
