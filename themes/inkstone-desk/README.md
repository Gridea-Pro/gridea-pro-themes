# 砚台 · Inkstone

主题目录为 `inkstone-desk`。

Gridea Pro (`jinja2` / Pongo2 v6) 行业零骨架旗舰主题 **#23 / 30**，专为书法家、水墨画家与篆刻人设计。

- **作者**：[陈知予 (Chloe)](https://chloe-zhiyu.vercel.app/)（主页：[chloe-card.vercel.app](https://chloe-card.vercel.app/)）
- **引擎**：`jinja2`（兼容 Gridea Pro `1.4.0` 与 Go `flosch/pongo2/v6`）
- **许可证**：MIT

## 设计理念

首页是一方纯粹的 `100vw × 100vh` 俯瞰式文房书案：深色毛毡铺底，暖白生宣铺展，左侧卷轴筒按年份陈列，中央歙端石砚盛满泛着微光的宿墨，松烟墨锭、竹管毛笔、青瓷笔搁、朱砂印泥与青瓷水滴各安其位，窗前竹影缓缓游移。

首页**零骨架**：无导航栏、无页脚、无矩形卡片、无可见菜单文字、无首屏说明遮罩。点击案上器物即可进入对应页面：

| 案头器物 | 对应页面 | 交互说明 |
| --- | --- | --- |
| 宣纸墨笺与钤印卷页 | `/post/<slug>/` | 悬停泛起暖墨晕，显示标题与朱砂印签 |
| 编年卷轴筒 | `/archives/` | 按年份收存历年篇章 |
| 折叠诗笺 / 草稿便笺 | `/memos/` | 零散随记与句读札记 |
| 朱砂石印（楷 / 行 / 草 / 印） | `/tags/`、`/categories/` | 印文索引与门类分架 |
| 侧边翰墨印痕 | `/links/` | 友链与同道交换印记 |
| 镌刻铜牌 / 方印 | `/about/` | 砚铭与斋号自述 |
| 线装《题跋册》 | `/guestbook/` | 开放留言与题跋 |
| 右下角朱砂小点 / `M` / `Space` | 目录蓝图浮层 | 唤出文房目录、搜索与明暗切换 |

## 特性

- **零外部 CDN 材质引擎**：纯 Canvas 2D 程序化 PBR 风格绘制毛毡纤维、生宣纸絮、歙端石纹、墨池高光波纹、松烟描金、青瓷釉光与动态竹影。
- **全部 13 个模板统一美学**：包含 `index.html`、`blog.html`、`post.html`（含右侧墨韵竖向进度标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（《留白 · 404》）。
- **原生评论深浅色适配**：内置 `Waline v3`、`Twikoo`、`Giscus` 初始化逻辑与宣纸/夜读双套主题变量覆写。
- **移动端触控适配**：`390×844` 竖屏自适应重排书案器物比例，触控热区不小于 `44px`，正文不小于 `15px`，零横向溢出。
- **Gridea Pro 1.4.0 严格兼容**：无 `/assets/` 前缀引用；仅使用 `site` / `config` / `theme_config`；友链严格使用 `siteName` / `siteLink` / `description` / `avatar`；归档严格使用 `Year` / `Posts`。
