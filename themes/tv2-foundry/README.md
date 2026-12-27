# Foundry · 铸坊 (`tv2-foundry`)

Gridea Pro (`jinja2` / Pongo2) 原创独立博客主题 · **Travellings 开往 Batch 2**。

- **作者**：陈知予 (Chloe)（[https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)）
- **许可协议**：MIT
- **模板引擎**：`jinja2` / Pongo2
- **默认配色**：`dark`（支持浅色 / 深色无缝切换）
- **布局形态**：`monograph`

## 灵感来源与原创声明

- **启发站点**：[Micfong's Space](https://micfong.space)（来自 [开往 Travellings](https://www.travellings.cn/go.html) 社区目录）
- **视觉观察笔记**：Crisp studio monograph layout balancing charcoal/obsidian dark chrome (#181818) and warm alabaster light ground with a bold burnt-orange signature accent (#ec6f27).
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

![Foundry preview](./assets/media/preview.png)

## 配色速览

| Token | Light | Dark |
| --- | --- | --- |
| Background | `#f7f6f4` | `#141414` |
| Card | `#ffffff` | `#212121` |
| Text | `#171717` | `#ecebe8` |
| Accent | `#cf5a17` | `#ec6f27` |
| Secondary | `#2f2f2f` | `#d4d2cd` |
