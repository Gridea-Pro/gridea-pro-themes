# Clover (`hexo-clover`) — Gridea Pro 主题

移植自 esappear 的 Hexo Clover 主题，呈现清爽空气感的双列画廊卡片与笔记本式归档体验。

## 致谢与版权声明

- **原版 Hexo 主题**：[hexo-theme-clover](https://github.com/esappear/hexo-theme-clover)
- **原作者**：`esappear`（原协议：`待核实`）
- **移植版授权**：待确认，详见同目录下的 `LICENSE`。
- **Gridea Pro 移植与美化**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **模板引擎**：Jinja2 (Pongo2) · `engine: "jinja2"` & `templateEngine: "jinja2"`

## 保留的原版特性

- 标志性首页 project-card 双列画廊卡片布局
- 草木鼠尾草绿主题色与留白呼吸感
- 清爽笔记本风格的归档/标签/分类列表
- 暗色林间石板模式

## UX 与视觉优化

- 为无封面文章自动提供柔和草木纹占位背景，避免网格高低不齐
- 补充原生站内搜索弹窗与响应式移动端抽屉菜单
- 完善评论组件鼠尾草绿焦点态与表单留白

## 页面覆盖

包含 Gridea Pro 全套 13 个模板：

- `index.html`、`blog.html`、`post.html`、`archives.html`
- `tags.html`、`tag.html`、`categories.html`、`category.html`
- `links.html`、`memos.html`、`404.html`
- 独立页面：`pages/about.html`、`pages/guestbook.html`

## 原生深度定制评论系统

`templates/partials/comment.html` 已接入真实可用的三大评论系统（在 `post.html` 与 `pages/guestbook.html` 中自动渲染），使用 `commentSetting.commentPlatform|lower` 不区分大小写匹配，并针对本主题浅色/暗色变量完成深度视觉融合：

- **Waline v3**：`@waline/client@v3` CSS + ESM `init({ el: '#waline', serverURL, path, lang: 'zh-CN', dark: 'html[data-theme="dark"]' })`
- **Twikoo**：`twikoo@1/dist/twikoo.all.min.js` + `window.twikoo.init({ envId, el: '#twikoo', path, lang: 'zh-CN' })`
- **Giscus**：动态加载 `https://giscus.app/client.js`，并通过 `MutationObserver` + `postMessage` 实时同步浅色（`noborder_light`）与暗色（`dark_dimmed`）主题

## 顶栏图标与交互

- 参考 `are.ink` 的克制内联 SVG 图标风格：放大镜搜索图标、太阳/月亮主题切换图标、三线移动端菜单图标
- 界面中**不显示** `⌘K` / `Ctrl+K` 徽章，但保留键盘快捷键监听（`Cmd/Ctrl+K` 或 `/` 唤起搜索弹窗）与完整 `aria-label` / `title` 无障碍提示
