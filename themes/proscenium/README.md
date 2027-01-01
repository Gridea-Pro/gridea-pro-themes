# proscenium · 《舞台》

面向戏剧导演、舞美设计与灯光设计师的 Gridea Pro (`jinja2` / Go Pongo2 v6) 零骨架旗舰主题。

## 设计理念

首页（`index.html`）摒弃传统导航栏、页脚与卡片流，以 `100vw × 100vh` 俯视黑曜石后台绘制台与黑松镜框舞台微缩模型盒作为全部界面，完全由零外部 CDN 的原生 **Canvas 2D PBR 风格材质引擎**（`js/proscenium-stage.js`）实时绘制：

- **提词剧本页与台位标记**：映射至文章详情（`/post/<slug>/`），悬停时柔和聚光灯束平滑扫过并浮现幕次/标题铭牌。
- **线装年度演出季剧单**：映射至归档（`/archives/`）。
- **胶带粘贴的舞台监督通告**：映射至随记（`/memos/`）。
- **半透明 Rosco 滤光色纸扇（暖琥 / 暮蓝 / 绯红 / 冷月）**：映射至标签（`/tags/`）与分类（`/categories/`）。
- **侧边友邻剧团票根**：映射至友链（`/links/`）。
- **黄铜舞台门铭牌**：映射至关于（`/about/`）。
- **后台演职员与观众签名簿**：映射至留言板（`/guestbook/`）。
- **左下角哑光琥珀提示灯点（或按 `M` / `Space`）**：唤出中文提词本蓝图导航面板。

## 页面清单（全部 13 页统一后台黑曜石/琥珀聚光美学）

- `index.html` — 零骨架微缩舞台灯光绘制台
- `blog.html` — 全部剧目场次索引
- `post.html` — 提词剧本阅读页（含右侧纵向幕次/场次/灯光提示标尺）
- `archives.html` — 年度季刊剧单（兼容 Gridea Pro `Year` / `Posts`）
- `memos.html` — 舞台监督通告随记
- `tags.html` / `tag.html` — 滤光色纸标签页
- `categories.html` / `category.html` — 演出门类色片页
- `links.html` — 友邻剧团票根（兼容 `siteName` / `siteLink` / `description` / `avatar`）
- `pages/about.html` — 舞台门黄铜铭牌
- `pages/guestbook.html` — 后台签名簿（支持 Waline v3 / Twikoo / Giscus 浅暗双色适配）
- `404.html` — `INTERMISSION · 404`

## 兼容性与约束

- 引擎：`"engine": "jinja2"` & `"templateEngine": "jinja2"`（通过真实 Go `github.com/flosch/pongo2/v6` 全量与空上下文校验）。
- 静态资源路径严格遵循 Gridea Pro 1.4.0 规则（无 `/assets/` 前缀）。
- 零外部 CDN 字体与图标依赖。
- 完整支持桌面端与 `390×844` 移动端竖屏自适应布局（触控热区 ≥ 44px，正文 ≥ 15px，零横向溢出）。

作者：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
