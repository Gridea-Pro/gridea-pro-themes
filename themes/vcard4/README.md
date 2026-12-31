# Theme vCard4 (`vcard4`)

保留原版 `#121212` 深黑画布、`#1e1e1f` 黑曜石圆角卡片与 `#ffdb70` 流金强调色，同时补齐浅色模式、中文阅读排版与原生评论皮肤。

- **布局形态**：固定左侧个人名片栏 + 右侧黑曜石圆角工作台与内嵌标签导航
- **模板引擎**：Gridea Pro `jinja2` (Pongo2)
- **上游仓库**：[https://github.com/Anyexyz/theme-vcard4](https://github.com/Anyexyz/theme-vcard4)
- **原作者**：Anye
- **移植与适配**：陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **开源协议**：GPL-3.0（完整原始协议见 `LICENSE`）

## 特性

- 保留上游核心视觉语言与色彩令牌，针对中文独立博客优化字体栈（`Noto Serif SC` / `Noto Sans SC`）与阅读行高（`1.75–1.92`）。
- 完整支持明暗双色切换（`data-theme` 同步 `MutationObserver`）、原生 `<dialog>` 站内检索与无侵入键盘快捷键监听（`Cmd/Ctrl+K`）。
- 内置 **Waline v3**、**Twikoo** 与 **Giscus** 原生评论适配，包含浅色与深色模式专属样式覆写。
- 精简无快捷键徽章顶栏，采用 `are.ink` 风格内联 SVG 图标（搜索、日夜切换、移动菜单）。

- 外置专题页数据：`assets/data/gallery.json`（相册）与 `assets/data/moments.json`（随记）。

## 模板清单

包含全部 13 个必需模板（`index.html`、`blog.html`、`post.html`、`archives.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`memos.html`、`404.html`、`pages/about.html`、`pages/guestbook.html`）以及 `partials/header.html` 与 `partials/comment.html`。

## 致谢与协议

本主题移植自开源项目 [https://github.com/Anyexyz/theme-vcard4](https://github.com/Anyexyz/theme-vcard4)，原作者为 **Anye**，遵循 **GPL-3.0** 开源协议分发。移植工作由 [陈知予 (Chloe)](https://chloe-card.vercel.app/) 完成。
