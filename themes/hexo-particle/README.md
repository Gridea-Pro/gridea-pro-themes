# Particle (`hexo-particle`) — Gridea Pro 主题

移植自 ParticleX 主题，以澄澈冰蓝光感背景、轻盈毛玻璃编辑卡片与右侧信息栏打造清透阅读体验。

## 致谢与版权声明

- **原版 Hexo 主题**：[hexo-theme-particlex](https://github.com/theme-particlex/hexo-theme-particlex)
- **原作者**：`theme-particlex`（原协议：`MIT`）
- **Gridea Pro 移植与美化**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **模板引擎**：Jinja2 (Pongo2) · `engine: "jinja2"` & `templateEngine: "jinja2"`

## 保留的原版特性

- 澄澈冰蓝微光画布与悬浮毛玻璃文章卡片
- 右侧精巧博主名片、分类与热门标签信息栏
- 极简现代圆角比例与清爽留白
- 深空雾蓝暗色模式

## UX 与视觉优化

- 去除耗电的全屏鼠标连线 Canvas 特效，改为轻量 CSS 柔光渐变
- 增强卡片文字对比度与移动端单列自适应间距
- 为评论框赋予一致的毛玻璃冰蓝质感与柔和高亮边框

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
- **Giscus**：动态加载 `https://giscus.app/client.js`，并通过 `MutationObserver` + `postMessage` 实时同步浅色（`light`）与暗色（`transparent_dark`）主题

## 顶栏图标与交互

- 参考 `are.ink` 的克制内联 SVG 图标风格：放大镜搜索图标、太阳/月亮主题切换图标、三线移动端菜单图标
- 界面中**不显示** `⌘K` / `Ctrl+K` 徽章，但保留键盘快捷键监听（`Cmd/Ctrl+K` 或 `/` 唤起搜索弹窗）与完整 `aria-label` / `title` 无障碍提示


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
