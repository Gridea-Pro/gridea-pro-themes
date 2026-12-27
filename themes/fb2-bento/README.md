# Bento (`fb2-bento`)

> Designer-developer bento portal with rounded card grid and sticky profile sidebar.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [张洪Heo](https://blog.zhheo.com/)
- **Visual Notes:** ForeverBlog veteran member (5y+). Inspired by its crisp rounded card grid, sticky side profile widget, clean publishing density bar, and energetic cobalt-blue (#425AEF) accent.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#F7F9FE` | `#FFFFFF` | `#1D2433` | `#606B82` | `#E1E6F2` | `#425AEF` |
| Dark | `#15171C` | `#1E2129` | `#EEF0F6` | `#9AA3B5` | `#2E3340` | `#6E83FF` |

- **Layout archetype:** `bento_portal` (`header: floating_pill`)
- **Heading font stack:** `"Plus Jakarta Sans", "PingFang SC", "Noto Sans SC", system-ui, sans-serif`
- **Body font stack:** `"Inter", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`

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
