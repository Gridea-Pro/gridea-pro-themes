# Shoka (`hexo-shoka`) — Gridea Pro 主题

移植自 Hexo Shoka 主题，以克制的粉橘渐变头图、轻盈错落的双列图文卡片与柔和暗色模式重塑阅读体验。

## 致谢与版权声明

- **原版 Hexo 主题**：[hexo-theme-shoka](https://github.com/amehime/hexo-theme-shoka)
- **原作者**：`amehime`（原协议：`MIT`）
- **Gridea Pro 移植与美化**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **模板引擎**：Jinja2 (Pongo2) · `engine: "jinja2"` & `templateEngine: "jinja2"`

## 保留的原版特性

- 错落图文卡片节奏（桌面端封面左右交替排布）
- 柔和粉橘→天青圆弧渐变头图与浮动返回顶部
- 分类胶囊徽章、归档时间轴与独立闪念/友链页
- 原生暗色模式（深李紫灰配色）

## UX 与视觉优化

- 移除原版过于花哨的飘落粒子与侵入式背景动画，突出正文可读性
- 统一为内联 SVG 搜索/明暗切换/三线菜单图标，去掉可见 ⌘K 徽章
- 修复移动端导航折叠与卡片封面宽高比跳动问题
- 深度定制 Waline v3 / Twikoo / Giscus 圆角胶囊评论界面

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
