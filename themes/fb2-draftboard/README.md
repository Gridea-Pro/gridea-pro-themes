# Draftboard (`fb2-draftboard`)

> Product-design editorial magazine with a bold featured card and RSS-orange spark.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [一稿计划｜LASTONE](https://lastone.art/)
- **Visual Notes:** ForeverBlog 2026 redesign lead site. Inspired by its clean editorial rhythm, featured lead card, crisp metadata lines, warm neutral surfaces, and RSS-orange (#FF6600) signature accent.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#FAF9F7` | `#FFFFFF` | `#18181B` | `#66635E` | `#E6E2DC` | `#FF6600` |
| Dark | `#111215` | `#191B20` | `#F2F1EE` | `#A09D96` | `#2A2D35` | `#FF7A24` |

- **Layout archetype:** `magazine` (`header: clean_bar`)
- **Heading font stack:** `"Noto Serif SC", "Songti SC", Georgia, serif`
- **Body font stack:** `"Inter", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif`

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
