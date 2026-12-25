# Typography (`hexo-typography`) — Gridea Pro 主题

移植自 SumiMakito 的 Hexo Typography 主题，保留书页感左侧竖向题记栏与极简文学排版节奏。

## 致谢与版权声明

- **原版 Hexo 主题**：[hexo-theme-typography](https://github.com/SumiMakito/hexo-theme-typography)
- **原作者**：`SumiMakito`（原协议：`MIT`）
- **Gridea Pro 移植与美化**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **模板引擎**：Jinja2 (Pongo2) · `engine: "jinja2"` & `templateEngine: "jinja2"`

## 保留的原版特性

- 经典书页式左侧竖排题记与双标题（主标题 / 副题记）结构
- 象牙纸底色、墨炭正文与朱砂印章点缀色
- 克制的文学衬线行距与细线章节分隔
- 深夜暖墨暗色模式

## UX 与视觉优化

- 解决原版小屏设备下侧栏挤压正文导致断行异常的布局问题
- 增加柔和的目录与上一篇/下一篇章节式引导
- 使用极简内联 SVG 图标替代旧版字体图标，加载更快
- 将 Waline/Twikoo 重塑为无圆角书页细线印章风格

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
- **Giscus**：动态加载 `https://giscus.app/client.js`，并通过 `MutationObserver` + `postMessage` 实时同步浅色（`light_protanopia`）与暗色（`noborder_dark`）主题

## 顶栏图标与交互

- 参考 `are.ink` 的克制内联 SVG 图标风格：放大镜搜索图标、太阳/月亮主题切换图标、三线移动端菜单图标
- 界面中**不显示** `⌘K` / `Ctrl+K` 徽章，但保留键盘快捷键监听（`Cmd/Ctrl+K` 或 `/` 唤起搜索弹窗）与完整 `aria-label` / `title` 无障碍提示


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **MIT**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
