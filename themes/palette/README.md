# palette · 《调色盘》

面向画家、插画师与艺术修复师的 **Gridea Pro**（`jinja2` / Go `pongo2/v6`）零骨架旗舰主题（行业旗舰主题 #22 / 30）。

- **作者**：陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **渲染引擎**：`jinja2`（Go `github.com/flosch/pongo2/v6`）
- **核心渲染**：零外部 CDN 的 **2× 超采样程序化 Canvas 2D PBR 材质引擎**（`js/palette-studio.js`）
- **双光线模式**：北窗昼光（浅色）/ 夜灯画室（深色），支持 `MutationObserver` 自动同步评论区明暗模式

## 零骨架首屏 · 实物路由映射

| 画室实物 | 对应路由 | 交互反馈 |
| --- | --- | --- |
| 钉在台面的迷你油画色稿 | `/post/<slug>/` | 悬停提升厚涂油光与阴影，显现颜料标牌 |
| 按年份叠放的亚麻速写本脊 | `/archives/` | 烫金年份与书脊微抬 |
| 皱纹纸胶带调色便签条 | `/memos/` | 轻抬与比例色带高亮 |
| 油画厚涂颜料堆（群青/赭石/熟褐/翡翠/钛白） | `/tags/`、`/categories/` | 指针暖光反射与色系标签 |
| 画廊/工作室展览票根 | `/links/` | 虚线撕口票根微偏 |
| 蚀刻黄铜画架铭牌 | `/about/` | 拉丝黄铜方向高光 |
| 摊开的棉浆访客留痕本 | `/guestbook/` | 书页微亮与中缝阴影 |
| 右下角哑光赭石圆点 / `M` / `Space` | 调色盘索引蓝图 | 展开完整中文路由索引浮层 |

## 完整模板清单（13 页 + 4 组件）

- `templates/index.html`（零骨架 100vw×100vh 俯视调色盘画室）
- `templates/blog.html`（绷布色稿目录）
- `templates/post.html`（长文阅读页，含右侧颜料层/笔触垂直进度标尺）
- `templates/archives.html`（按年叠放的亚麻速写本归档，使用 `Year` / `Posts`）
- `templates/memos.html`（皱纹纸胶带调色便签墙）
- `templates/tags.html`、`templates/tag.html`（颜料色标索引）
- `templates/categories.html`、`templates/category.html`（色系画架分类）
- `templates/links.html`（展览票根友链，使用 `siteName` / `siteLink` / `description` / `avatar`）
- `templates/pages/about.html`（黄铜铭牌关于页）
- `templates/pages/guestbook.html`（棉浆访客留痕本）
- `templates/404.html`（`BLANK CANVAS · 404` 空白绷布画框）
- `templates/partials/head.html`、`corner-chrome.html`、`blueprint.html`、`comment.html`

## 评论系统支持

`templates/partials/comment.html` 内置真实客户端初始化与明暗双模式样式覆盖：
- **Waline v3**（`--waline-*` 全套画室变量 + `.wl-*` 深度覆写）
- **Twikoo**（`#twikoo` 输入框、卡片与按钮覆写）
- **Giscus**（自动通过 `postMessage` 同步昼夜模式）

## Gridea Pro 1.4.0 兼容性

- 所有静态资源均采用根路径（`/css/...`、`/js/...`、`/media/...`），绝不使用 `/assets/` 前缀。
- 严格仅访问顶层上下文 `site`、`config`、`theme_config`。
- 兼容原生 Go `pongo2/v6` 语法与 Gridea Pro 全部 9 个自定义过滤器。
- 全站 13 页通过 `390×844` 移动端竖屏响应式校验，零横向溢出。
