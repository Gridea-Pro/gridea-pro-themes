# Docket（《卷宗桌》）

> 面向律师、法学学者与档案工作者的零骨架俯视绿绒卷宗桌 Gridea Pro (`jinja2` / Pongo2 v6) 主题。

**作者**：陈知予 (Chloe) · [chloe-card.vercel.app](https://chloe-card.vercel.app/)<br>
**主题编号**：行业旗舰主题 #7 of 30<br>
**引擎**：`jinja2`（兼容 Gridea Pro `1.4.0` 与 Go `pongo2/v6`）

## 设计特点

- **零骨架首屏（`index.html`）**：无导航栏、无页脚、无矩形文章卡片、无常驻菜单文字、无首次加载说明弹窗。打开即是 `100vw × 100vh` 的俯视深绿呢绒/皮革案桌。
- **程序化 Canvas 2D 材质引擎（`js/docket-desk.js`）**：零外部 CDN，实时绘制绿绒皮革纹理、烫金边框与角花、黄铜台灯左上方向性晕光、红棉带扎装米白诉状纸卷宗、牛皮纸档案夹、红色火漆印章、玳瑁纹钢笔、黄铜镇纸与便签条。
- **桌面器物与路由映射**：
  - 红棉带卷宗与牛皮纸案卷 → 文章详情（`/post/<slug>/`）
  - 按年盖章档案盒 → 归档台账（`/archives/`）
  - 黄色法律批注便签条 → 随记（`/memos/`）
  - 彩色火漆印章与证物贴纸 → 标签索引（`/tags/`）
  - 字母/主题牛皮纸隔页（法理 / 判例 / 笔录 / 备忘）→ 分类（`/categories/`）
  - 侧边顾问名录卡片签 → 友链（`/links/`）
  - 镌刻黄铜桌牌 → 关于（`/about/`）
  - 翻开的来访登记簿 → 留言板（`/guestbook/`）
  - 右下角哑光绛红火漆圆点（或按 `M` / `Space`）→ 弹出卷宗目录蓝图索引面板。
- **全部 12 个内页风格统一**：`blog.html`、`post.html`（左侧带段落/卷宗号滚动标尺 `¶01`…）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（`CASE NOT FOUND · 404`）。
- **原生评论适配**：内置 `partials/comment.html`，支持 **Waline v3**、**Twikoo** 与 **Giscus**，并随台灯深色/晨光浅色模式实时同步。
- **移动端触控适配**：`@media (max-width: 768px)` 下自动切换为竖屏桌面构图，保证关键器物清晰可点（点击热区 ≥ 44×44px），无横向溢出，内页正文 ≥ 15px。

## 自定义配置

在 Gridea Pro 主题设置中可调整：

- `chambersTitle`：事务所 / 书房题名（默认 `知予卷宗室`）
- `chambersSubtitle`：编号前缀（默认 `DOCKET · ZY`）
- `counselName`：主理人署名（默认 `陈知予`）
- `lampWarmth`：台灯暖光强度（`0.6`–`1.2`）
- `filingYear`：卷宗起算年份（默认 `2024`）
- `defaultLampMode`：默认阅览模式（`lamp` 绿绒灯下 / `daylight` 卷宗晨光）
- `beian`：可选备案号

## Gridea Pro 1.4.0 兼容性说明

- 全部静态资源路径均已去除 `/assets/` 前缀，直接引用 `/css/...`、`/js/...`、`/media/...`、`/data/...`。
- 模板仅使用 `site`、`config`、`theme_config` 顶层上下文，遵循 `links` 字段名（`siteName` / `siteLink` / `description` / `avatar`）及 `archives` 首字母大写字段名（`Year` / `Posts`）。
- 100% 原生 Go Pongo2 v6 语法，无 Jinja2 专属语法残留。

## 许可协议

[MIT License](./LICENSE)
