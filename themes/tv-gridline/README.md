# Gridline（纬线）

> Gridea Pro `jinja2`（Pongo2）原创主题 · 作者：[陈知予 (Chloe)](https://chloe-card.vercel.app/) · MIT 协议

Swiss-inspired modern grid theme built on crisp 1px hairlines, cool neutral planes, and precise timeline rhythm.

## 灵感来源（开往 Travellings 精选）

- **参考站点**：[Detached](https://detached.online)（Travellings #2040）
- **视觉观察**：Contemporary Astro + shadcn/ui inspired editorial grid with sharp hairline dividers and structured chronological archives.
- **原创声明**：本主题仅借鉴参考站点的排版节奏、留白比例与色彩情绪；所有模板代码、样式体系、组件与文案均为原创实现，未复制任何受版权保护的正文、个人简介或原始图片。

## 特性亮点

- **完整 13 页模板**：`index`、`blog`、`post`、`archives`、`tags`、`tag`、`categories`、`category`、`links`、`memos`、`404`、独立 `pages/about` 与 `pages/guestbook`
- **明暗双色模式**：内置 `light` 默认模式，支持右上角太阳/月亮按钮无缝切换并记忆偏好
- **简洁图标导航**：参考 `https://are.ink` 设计的内联 SVG 放大镜搜索按钮、明暗切换按钮与三线移动端菜单（无显眼快捷键角标，保留 `⌘K` / `Ctrl+K` / `/` 键盘监听与 `aria-label`）
- **深度定制评论区**（`templates/partials/comment.html`，兼容大小写 `commentSetting.commentPlatform|lower`）：
  - **Waline v3**：完整 `--waline-*` 变量与 `.wl-*` 组件浅/深双色覆盖
  - **Twikoo**：完整 `#twikoo` / `.tk-*` 浅/深双色覆盖
  - **Giscus**：官方 `client.js` + `MutationObserver` 明暗模式实时同步与配色匹配
- **开箱即用**：含 `config.json`、`LICENSE`（MIT）与 `1200×800` 预览图

## 安装

将本目录放入 Gridea Pro 的 `themes/tv-gridline/`，重启或刷新主题列表即可选用。

## 授权

[MIT License](./LICENSE) © 2026 陈知予 (Chloe)
