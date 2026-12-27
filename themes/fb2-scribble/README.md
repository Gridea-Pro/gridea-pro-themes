# Scribble (`fb2-scribble`)

> Borderless single-column writing blog with warm charcoal prose and fountain-slate ink.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [小十的个人博客](https://www.xiaoten.com/)
- **Visual Notes:** ForeverBlog-listed Hugo personal blog. Inspired by its clean writing-first simplicity, warm off-white and charcoal contrast, active Twikoo guestbook focus, and calm understated links.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#F8F7F4` | `#FFFFFF` | `#22211F` | `#66635E` | `#E3DFD8` | `#486073` |
| Dark | `#151514` | `#1D1D1B` | `#EEEDE8` | `#A09D96` | `#2E2E2B` | `#7FA0B8` |

- **Layout archetype:** `borderless_prose` (`header: split_minimal`)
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
