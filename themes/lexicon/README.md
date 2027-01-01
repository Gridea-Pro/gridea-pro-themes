# 《辞书》Lexicon — Gridea Pro 零骨架案头旗舰主题 (#25 / 30)

面向 **译者、语言学家与辞书编纂者** 打造的 Gridea Pro (`jinja2` / Go `pongo2/v6`) 主题。

首页 `index.html` 采用纯粹的 **零网站骨架** 设计：无导航栏、无页脚、无矩形文章卡片、无可见菜单文字、无首屏说明遮罩。打开即是 `100vw × 100vh` 俯视学者校样台，完全由零外部 CDN 的程序化 **Canvas 2D PBR 材质引擎** (`js/lexicon-desk.js`) 实时绘制。

## 案头器物 → 路由映射

| 案头器物 | 对应页面 | 说明 |
| --- | --- | --- |
| 钉压词源/译笔引文卡片 | `/post/<slug>/` | 悬停微微抬起并显露词条标题胶囊，点击直达正文 |
| 按年份排列的布面书脊 | `/archives/` | 编年辞书卷帙与归档索引 |
| 页边批注便签条 | `/memos/` | 短札记与零散随感 |
| 丝带书签与拇指切口签（词源 / 译笔 / 语料 / 札记） | `/tags/`、`/categories/` | 词条分类与标签谱系 |
| 案侧参引辞书与译友卡 | `/links/` | 友情链接与参考书目 |
| 镌刻黄铜版权铭牌 | `/about/` | 编纂者与关于页面 |
| 摊开的勘误与读者札记册 | `/guestbook/` | 留言板（支持 Waline v3 / Twikoo / Giscus 明暗模式） |
| 右下角暗酒红丝带圆点（或 `M` / `Space`） | 蓝图索引层 | 展开中文辞书索引总图，直达全站 13 页 |

## 内页与特性

- **全部 12 个内页** 统一沉浸于薄圣经纸、朱红校样记号、靛青旁注、暗酒红呢绒与丝带书签的材质世界：
  `blog.html`、`post.html`（含右侧垂直字母/词条阅读标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（`UNLISTED ENTRY · 404`）。
- **零外部 CDN**：所有材质、光影、字形与交互完全离线自给，使用系统与本地 CJK 衬线/无衬线字体栈。
- **完整 Gridea Pro 1.4.0 + Go `pongo2/v6` 兼容**：
  - 资源路径严格使用 `/css/...`、`/js/...`、`/media/...`（无 `/assets/` 前缀）。
  - 顶层上下文仅使用 `site`、`config`、`theme_config`。
  - `links` 字段使用 `siteName`、`siteLink`、`description`、`avatar`。
  - `archives` 字段使用 `Year` 与 `Posts`。
- **移动端适配**：支持 `390×844` 竖屏自适应缩放，所有触控热区 `>= 44px`，正文 `>= 15px`，全站零横向溢出。
- **低调角落控件**：无可见 `⌘K` / `Ctrl+K` / `<kbd>` 徽章（仍保留键盘快捷键 `Cmd/Ctrl+K` 搜索、`M`/`Space` 索引蓝图、`Esc` 关闭）。

## 作者

陈知予 (Chloe) — <https://chloe-card.vercel.app/>
