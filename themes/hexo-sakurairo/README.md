# Sakurairo (`hexo-sakurairo`) — Gridea Pro 主题

致敬 Sakurairo 的柔和粉雾头图与波浪分割线，以冷静克制的编辑部排版与毛玻璃导航重塑日常写作空间。

## 致谢与版权声明

- **原版 Hexo 主题**：[Sakurairo](https://github.com/mirai-mamori/Sakurairo)
- **原作者**：`mirai-mamori`（原协议：`GPL-2.0`）
- **Gridea Pro 移植与美化**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **模板引擎**：Jinja2 (Pongo2) · `engine: "jinja2"` & `templateEngine: "jinja2"`

## 保留的原版特性

- 居中圆形头像与柔和粉紫→雾蓝渐变全宽头图
- 经典轻波浪分割线与毛玻璃悬浮顶栏
- 交替图文故事卡与优雅衬线标题层次
- 暮色靛蓝暗色模式（平滑切换）

## UX 与视觉优化

- 去除过度饱和背景图干扰与弹窗广告位，让阅读回归宁静
- 优化顶栏透明度对比度，确保浅/深模式下导航文字均清晰可读
- 补齐 Gridea Pro 全 13 个模板（含分类/闪念/友链/留言板）
- Waline/Twikoo 採用毛玻璃软框与樱粉×雾蓝双色交互反馈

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
- **Giscus**：动态加载 `https://giscus.app/client.js`，并通过 `MutationObserver` + `postMessage` 实时同步浅色（`catppuccin_latte`）与暗色（`catppuccin_frappe`）主题

## 顶栏图标与交互

- 参考 `are.ink` 的克制内联 SVG 图标风格：放大镜搜索图标、太阳/月亮主题切换图标、三线移动端菜单图标
- 界面中**不显示** `⌘K` / `Ctrl+K` 徽章，但保留键盘快捷键监听（`Cmd/Ctrl+K` 或 `/` 唤起搜索弹窗）与完整 `aria-label` / `title` 无障碍提示


## Upstream license verification / 原作协议核验

This port retains the original authorship. The verified upstream license is **GPL-2.0**; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). The original supplied port attribution is preserved separately in [PORT-LICENSE.txt](PORT-LICENSE.txt). Where the source package previously stated a different upstream license, the verified upstream terms govern derivative distribution.
