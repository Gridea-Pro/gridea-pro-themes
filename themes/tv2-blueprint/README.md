# Blueprint · 蓝图 (`tv2-blueprint`)

Gridea Pro (`jinja2` / Pongo2) 原创独立博客主题 · **Travellings 开往 Batch 2**。

- **作者**：陈知予 (Chloe)（[https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)）
- **许可协议**：MIT
- **模板引擎**：`jinja2` / Pongo2
- **默认配色**：`light`（支持浅色 / 深色无缝切换）
- **布局形态**：`sidebar_tech`

## 灵感来源与原创声明

- **启发站点**：[JustPureH2O 的博客](https://justpureh2o.cn/)（来自 [开往 Travellings](https://www.travellings.cn/go.html) 社区目录）
- **视觉观察笔记**：Astro-powered knowledge notebook combining steel blue (#0080c0 / #7996af), warm amber highlights (#ff9800), JetBrains Mono technical tags, and a disciplined reading layout.
- **原创声明**：本主题仅在版式结构、配色比例、字体节奏与留白哲学上致敬灵感站点，**未复制任何受版权保护的正文、个人简介、头像或原始图片**。所有模板代码、样式与预览图均为原创实现。

## 特性

- 完整 **13 页模板**：`index.html`、`blog.html`、`post.html`、`archives.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`memos.html`、`404.html`、独立页 `pages/about.html` 与 `pages/guestbook.html`。
- **深度定制评论样式**（`templates/partials/comment.html`，已接入 `post.html` 与 `pages/guestbook.html`，大小写不敏感匹配 `commentSetting.commentPlatform|lower`）：
  - **Waline v3**：完整 `--waline-*` 变量与 `.wl-*` 浅/深双色覆盖。
  - **Twikoo**：完整 `#twikoo` / `.tk-*` 浅/深双色覆盖。
  - **Giscus**：原生 `client.js` 加载 + `MutationObserver` 自动同步深浅配色（`light` / `dark_dimmed`）。
- **极简顶栏图标**（参考 `are.ink` 线性风格）：内联 SVG 放大镜搜索按钮、日月主题切换、三横线移动端菜单；无可见 `⌘K` / `Ctrl+K` 角标（保留快捷键监听与 `aria-label` / `title`）。
- **阅读体验**：站内搜索弹窗（`/api/search.json`）、文章阅读进度条、自动目录（TOC）、响应式抽屉导航与无障碍焦点样式。

## 预览

![Blueprint preview](./assets/media/preview.png)

## 配色速览

| Token | Light | Dark |
| --- | --- | --- |
| Background | `#f6f8fa` | `#11161c` |
| Card | `#ffffff` | `#1f2935` |
| Text | `#1e293b` | `#e6edf3` |
| Accent | `#0073ad` | `#49a8db` |
| Secondary | `#c96e00` | `#f5a524` |
