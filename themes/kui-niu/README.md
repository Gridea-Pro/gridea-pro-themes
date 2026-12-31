# Kui Niu (夔牛) (`kui-niu`)

保留原版 `#FAF4E1` 暖米黄底色、`#686865` 1px 线框与 `5px 5px 0` 硬阴影、`#EBF7F5` 薄荷分类标签；修复原版仅写 `@media (min-width:1000px)` 导致移动端无样式的问题。

- **布局形态**：米黄复古粗框硬阴影 · 左右巨字导语 + 非对称大卡叠小卡网格
- **模板引擎**：Gridea Pro `jinja2` (Pongo2)
- **上游仓库**：[https://github.com/lyujp/halo-theme-kui-niu](https://github.com/lyujp/halo-theme-kui-niu)
- **原作者**：Lyu
- **移植与适配**：陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **开源协议**：GPL-3.0（完整原始协议见 `LICENSE`）

## 特性

- 保留上游核心视觉语言与色彩令牌，针对中文独立博客优化字体栈（`Noto Serif SC` / `Noto Sans SC`）与阅读行高（`1.75–1.92`）。
- 完整支持明暗双色切换（`data-theme` 同步 `MutationObserver`）、原生 `<dialog>` 站内检索与无侵入键盘快捷键监听（`Cmd/Ctrl+K`）。
- 内置 **Waline v3**、**Twikoo** 与 **Giscus** 原生评论适配，包含浅色与深色模式专属样式覆写。
- 精简无快捷键徽章顶栏，采用 `are.ink` 风格内联 SVG 图标（搜索、日夜切换、移动菜单）。

- 外置随记数据：`assets/data/moments.json` 供独立动态流扩展。

## 模板清单

包含全部 13 个必需模板（`index.html`、`blog.html`、`post.html`、`archives.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`memos.html`、`404.html`、`pages/about.html`、`pages/guestbook.html`）以及 `partials/header.html` 与 `partials/comment.html`。

## 致谢与协议

本主题移植自开源项目 [https://github.com/lyujp/halo-theme-kui-niu](https://github.com/lyujp/halo-theme-kui-niu)，原作者为 **Lyu**，遵循 **GPL-3.0** 开源协议分发。移植工作由 [陈知予 (Chloe)](https://chloe-card.vercel.app/) 完成。
