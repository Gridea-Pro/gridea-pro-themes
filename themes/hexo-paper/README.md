# Paper (`hexo-paper`) — Gridea Pro 主题

移植自 random-yang 的类纸风 Hexo Paper 主题，打造温润米白信纸边框、横格手账质感与棕褐色墨水阅读体验。

## 致谢与版权声明

- **原版 Hexo 主题**：[random-yang/paper](https://github.com/random-yang/paper)
- **原作者**：`random-yang`（原协议：`MIT`）
- **Gridea Pro 移植与美化**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **模板引擎**：Jinja2 (Pongo2) · `engine: "jinja2"` & `templateEngine: "jinja2"`

## 保留的原版特性

- 温润米白信笺纸面与内框装帧阴影
- 手账横格暗纹分隔与打字机等宽日期印记
- 复古棕褐墨水配色与典雅衬线阅读节奏
- 暖灯夜读深棕褐暗色模式

## UX 与视觉优化

- 用原生 CSS 变量暗色模式替换原版反色滤镜方案，避免图片颜色畸变
- 改善移动端纸张内边距与长表格横向滚动体验
- 评论区融入信纸虚线装帧、横格输入区与棕褐火漆色按钮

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
- **Giscus**：动态加载 `https://giscus.app/client.js`，并通过 `MutationObserver` + `postMessage` 实时同步浅色（`light_protanopia`）与暗色（`dark_dimmed`）主题

## 顶栏图标与交互

- 参考 `are.ink` 的克制内联 SVG 图标风格：放大镜搜索图标、太阳/月亮主题切换图标、三线移动端菜单图标
- 界面中**不显示** `⌘K` / `Ctrl+K` 徽章，但保留键盘快捷键监听（`Cmd/Ctrl+K` 或 `/` 唤起搜索弹窗）与完整 `aria-label` / `title` 无障碍提示


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
