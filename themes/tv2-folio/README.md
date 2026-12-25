# Folio · 竹笺 (`tv2-folio`)

Gridea Pro (`jinja2` / Pongo2) 原创独立博客主题 · **Travellings 开往 Batch 2**。

- **作者**：陈知予 (Chloe)（[https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)）
- **许可协议**：MIT
- **模板引擎**：`jinja2` / Pongo2
- **默认配色**：`light`（支持浅色 / 深色无缝切换）
- **布局形态**：`index_rail`

## 灵感来源与原创声明

- **启发站点**：[小竹の笔记本](https://notes.smallbamboo.cn)（来自 [开往 Travellings](https://www.travellings.cn/go.html) 社区目录）
- **视觉观察笔记**：Academic research-notebook aesthetic using crisp ivory paper, ultramarine (#2145e6) and royal violet (#7a00df) taxonomy accents, and structured long-form note hierarchy.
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

![Folio preview](./assets/media/preview.png)

## 配色速览

| Token | Light | Dark |
| --- | --- | --- |
| Background | `#fafaf8` | `#12141b` |
| Card | `#ffffff` | `#1f2330` |
| Text | `#1d2230` | `#eceff6` |
| Accent | `#2145e6` | `#7b9aff` |
| Secondary | `#6e18c9` | `#b785f7` |
