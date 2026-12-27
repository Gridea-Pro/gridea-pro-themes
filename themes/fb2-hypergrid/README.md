# Hypergrid (`fb2-hypergrid`)

> Modern asymmetric split-frame tech blog with sticky meta rail and cerulean-cyan accents.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [超光速](https://www.ftls.xyz/)
- **Visual Notes:** ForeverBlog-connected Hugo technical blog. Inspired by its modern asymmetric content + sidebar TOC rail, cool mist/slate polish, sharp subtle borders, and cerulean-cyan highlights.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#F5F7FA` | `#FFFFFF` | `#16202A` | `#5C6B7A` | `#DCE3EA` | `#0D8A9E` |
| Dark | `#0F141B` | `#161D26` | `#E7EEF5` | `#92A3B5` | `#263241` | `#3AC1D4` |

- **Layout archetype:** `split_rail` (`header: floating_pill`)
- **Heading font stack:** `"Plus Jakarta Sans", "PingFang SC", "Noto Sans SC", system-ui, sans-serif`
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
