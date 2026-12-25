# FB Vellum

一款原创 **Gridea Pro (`jinja2` / Pongo2)** 独立博客主题，由 **陈知予 (Chloe)** ([https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)) 设计制作。

## 灵感来源（十年之约 · ForeverBlog）

- **启发站点**：[伏枥之间 (WhistleWanderer)](https://leehenry.top/)
- **收录背景**：十年之约成员 · Astro 魔改极简风
- **视觉亮点**：兼顾现代静态博客的利落结构与人文随笔的细腻手感，留白比例舒服，文章元信息克制清晰。
- **原创声明**：本主题仅在布局结构、色彩比例、字体层级与留白节奏上汲取灵感，未复制任何受版权保护的文章正文、个人简介或原始图片。

## 特性概览

- **完整 13 页模板**：`index.html`、`blog.html`、`post.html`、`archives.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`memos.html`、`404.html`、`pages/about.html`、`pages/guestbook.html`
- **双色明暗主题**：默认 `light` 模式，支持顶栏太阳/月亮 SVG 图标无缝切换并持久化记忆
- **极简顶栏图标**：参考 `https://are.ink` 风格的内联 SVG 放大镜搜索（无可见快捷键徽章，保留 `Cmd/Ctrl+K` 键盘监听与无障碍提示）、日夜切换与三线移动端菜单
- **深度主题化评论区**：同时在文章页与留言板页引入 `templates/partials/comment.html`，兼容大小写 `commentSetting.commentPlatform`，内置：
  - **Waline v3**（完整 `--waline-*` 与 `.wl-*` 明暗双色覆盖）
  - **Twikoo**（完整 `#twikoo` 与 `.tk-*` 明暗双色覆盖）
  - **Giscus**（`client.js` 动态加载 + `MutationObserver` 同步明暗主题）
- **阅读体验**：文章进度条、自动目录导航、代码高亮基础样式、上一篇/下一篇与相关推荐、站内即时搜索弹窗

## 色彩规范

| 模式 | 背景 | 卡片 | 文字 | 次要文字 | 边框 | 强调色 |
| --- | --- | --- | --- | --- | --- | --- |
| Light | `#faf7f2` | `#fffdf9` | `#262320` | `#666057` | `#e4ddd1` | `#34597c` |
| Dark | `#151412` | `#1d1b18` | `#efebe4` | `#a19a8f` | `#332f2a` | `#79a8d4` |

## 许可协议

MIT License © 2026 陈知予 (Chloe)
