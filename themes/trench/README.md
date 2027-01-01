# 探方 · Trench

> 面向考古学者、历史研究者与博物馆策展人的 Gridea Pro 零骨架旗舰主题（`jinja2` / Pongo2 v6）。

## 设计理念

《探方》（`trench`）放弃常规博客的顶部导航栏、页脚与卡片栅格。打开首页即是一方完整的 `100vw × 100vh` 俯视考古探方：层层夯实的赭石与生土剖面、绷紧在木桩上的橘赭色网格拉绳、黑白摄影比例尺与指北针、半埋在土层中的彩陶与青瓷陶片、钢制抹子与驼毛刷、以及系着红线的 Tyvek 出土签牌。

全部视觉材质均由本地原生 **Canvas 2D PBR 风格程序化引擎**（`js/trench-grid.js`）实时绘制，零外部 CDN 依赖。

## 器物 → 路由映射

| 探方器物 | 对应页面 | 说明 |
| --- | --- | --- |
| 探方内的陶片与签牌方格 | `/post/<slug>/` | 悬停时土层微微受光并浮现层位与标题签牌 |
| 左侧历年地层色带 | `/archives/` | 按年份排列的地层年表 |
| 右下铅笔田野便笺 | `/memos/` | 田野手记与零散随笔 |
| 土质色卡（表土 / 文化层 / 陶片 / 灰坑） | `/tags/` · `/categories/` | 标签与文化层位分类 |
| 侧边邻方与馆藏签牌 | `/links/` | 友链与合作机构 |
| 冲压黄铜基点铭牌 | `/about/` | 关于与探方说明 |
| 摊开的防水田野日记 | `/guestbook/` | 留言板与评论 |
| 右下角哑光赭石测桩圆点（或 `M` / `Space`） | 探方总平面图 | 展开中文蓝图导航覆层 |

## 模板结构

- 13 个完整模板：`index.html`、`blog.html`、`post.html`、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`404.html`、`pages/about.html`、`pages/guestbook.html`
- 公共片段：`partials/header.html`、`partials/footer.html`、`partials/comment.html`
- 文章页内置垂直 `cm` 发掘深度滚动标尺，随阅读进度实时标注地层编号
- 评论组件原生支持 **Waline v3**、**Twikoo** 与 **Giscus**，自动同步浅色（日光土层）与深色（暮色探方）模式

## 兼容性与作者

- 引擎：Gridea Pro `1.4.0+`（Go `pongo2/v6`，双 `"jinja2"` 配置）
- 静态资源路径：遵循 Gridea Pro 规则，无 `/assets/` 前缀
- 设计与开发：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- 许可协议：MIT License
