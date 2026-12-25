# Vexo (`hexo-vexo`) — Gridea Pro 主题

移植自 yanm1ng 的 Hexo Vexo 主题，延续 Vue 启发的翠绿几何头图与清晰锐利的现代阅读层级。

## 致谢与版权声明

- **原版 Hexo 主题**：[hexo-theme-vexo](https://github.com/yanm1ng/hexo-theme-vexo)
- **原作者**：`yanm1ng`（原协议：`MIT`）
- **Gridea Pro 移植与美化**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **模板引擎**：Jinja2 (Pongo2) · `engine: "jinja2"` & `templateEngine: "jinja2"`

## 保留的原版特性

- 标志性翠绿深色几何网格头图横幅
- 顶部滚动吸顶白底导航与文章顶部阅读进度条
- 清晰单栏日期徽章、描边标签与等宽代码块样式
- 沉稳深森暗色模式

## UX 与视觉优化

- 去掉原版固定死板的硬编码英文导航，完整接入 Gridea Pro 菜单配置
- 改进代码块横向滚动与正文表格边框对比度
- 评论组件采用利落翠绿左标与等宽元信息排版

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
- **Giscus**：动态加载 `https://giscus.app/client.js`，并通过 `MutationObserver` + `postMessage` 实时同步浅色（`light`）与暗色（`dark_dimmed`）主题

## 顶栏图标与交互

- 参考 `are.ink` 的克制内联 SVG 图标风格：放大镜搜索图标、太阳/月亮主题切换图标、三线移动端菜单图标
- 界面中**不显示** `⌘K` / `Ctrl+K` 徽章，但保留键盘快捷键监听（`Cmd/Ctrl+K` 或 `/` 唤起搜索弹窗）与完整 `aria-label` / `title` 无障碍提示


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
