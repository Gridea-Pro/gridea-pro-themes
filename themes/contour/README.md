# contour（《等高图》）

面向登山者、测绘师与户外摄影师的 **Gridea Pro**（`jinja2` / Go `pongo2/v6`）零骨架行业旗舰主题（#20 / 30）。

- **作者**：陈知予 (Chloe) — https://chloe-card.vercel.app/
- **模板引擎**：`jinja2`（完整兼容 Gridea Pro `1.4.0` 原生 Go `pongo2/v6` 运行时）
- **零外部 CDN**：纯本地 Canvas 2D PBR 材质渲染、本地 CSS 与 JS，无需外部字体或脚本依赖

## 设计与交互映射

首屏为 `100vw × 100vh` 俯视折叠 Tyvek 等高线地形图，平铺于哑光橄榄绿户外图桌之上，零导航栏、零页脚、零卡片列表、零说明浮层：

| 地图物件 | 对应路由 | 说明 |
| --- | --- | --- |
| 山脊三角峰标与营地图钉 | `/post/<slug>/` | 悬停高亮脊线轨迹并弹出海拔 / 峰名 / 标题标牌 |
| 卷折年份纸签 | `/archives/` | 编年归档索引 |
| 防水山径便签条 | `/memos/` | 轻量化随记与路况记录 |
| 海拔带图例（谷地 / 林线 / 垭口 / 顶峰） | `/tags/`、`/categories/` | 分类与标签目录 |
| 邻近山屋与登山俱乐部印章 | `/links/` | 友链页 |
| 刻字铝制三角点铭牌 | `/about/` | 关于页 |
| 摊开的山屋登顶登记簿 | `/guestbook/` | 留言板（支持 Waline v3 / Twikoo / Giscus） |
| 右下角哑光轨迹橙圆点（或 `M` / `Space`） | 图例蓝图抽屉 | 打开完整中文测绘图例导航 |

## 特性一览

- **13 个完整页面**：`index`、`blog`、`post`（附右侧垂直海拔 `m` 滚动标尺）、`archives`、`memos`、`tags`、`tag`、`categories`、`category`、`links`、`pages/about`、`pages/guestbook`、`404`（`OFF TRAIL · 404`）。
- **双色系主题**：晨光纸面（浅色）与夜营头灯（深色），同步评论区样式。
- **深度适配评论系统**：原生集成 Waline v3、Twikoo、Giscus（仅在后台配置 `serverURLs` / `envId` 时按需加载）。
- **移动端触控优化**：`390×844` 竖屏自适应重绘，所有热区与按钮满足 `>= 44px` 点击尺寸，正文 `>= 15px`，零横向溢出。
- **Gridea Pro 1.4.0 严格兼容**：无 `/assets/` 前缀，仅使用 `site` / `config` / `theme_config` 上下文，`links` 使用 `siteName`/`siteLink`/`description`/`avatar`，`archives` 使用 `Year`/`Posts`。
