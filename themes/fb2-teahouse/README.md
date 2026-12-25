# Teahouse (`fb2-teahouse`)

> Calm literary essayist blog with rice-paper tones and celadon-sage rules.

An original **Gridea Pro** (`jinja2` / Pongo2) theme by [陈知予 (Chloe)](https://chloe-card.vercel.app/), released under the MIT License.

## Design Inspiration

- **Inspired Blog:** [如品之茗](https://daqianmen.com/)
- **Visual Notes:** ForeverBlog member (#6404). Inspired by its serene literary essayist pacing, quiet rice-paper background, soft sage-green ink accents, and spacious card margins.
- **Originality Note:** Only high-level layout rhythm, palette balance, typography, and whitespace principles were used as inspiration. No copyrighted text, personal bios, or original images were copied.

## Palette & Typography

| Mode | Background | Surface | Text | Muted | Border | Accent |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#F9F8F4` | `#FFFFFF` | `#232924` | `#667067` | `#DFDED4` | `#4A6B53` |
| Dark | `#141815` | `#1B211C` | `#E9ECE9` | `#9AA59B` | `#2D362E` | `#7BA886` |

- **Layout archetype:** `literary_cards` (`header: centered_brand`)
- **Heading font stack:** `"Noto Serif SC", "Songti SC", "Times New Roman", serif`
- **Body font stack:** `"PingFang SC", "Noto Sans SC", "Inter", system-ui, sans-serif`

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
