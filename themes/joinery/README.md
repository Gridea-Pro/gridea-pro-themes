# 木作台 · Joinery

面向木工、细木匠与家具设计师的 Gridea Pro (`jinja2` / Pongo2 v6) **零骨架俯视木作台主题**（行业旗舰系列 #16 / 30）。

- **作者**：陈知予 (Chloe) — [chloe-card.vercel.app](https://chloe-card.vercel.app/)
- **模板引擎**：`jinja2`（兼容 Gridea Pro `1.4.0` 与 Go `github.com/flosch/pongo2/v6`）
- **零外部 CDN**：所有材质、木纹、榫卯样品、刨花、黄铜划线器、锯刃与交互逻辑均由本地 Canvas 2D PBR 引擎与原生 CSS/JS 渲染。

## 首页工作台对象映射

`index.html` 采用零导航栏、零页脚、零卡片、零首屏说明浮层的纯 `100vw × 100vh` 俯视油蜡榉木工作台：

| 桌面物件 | 对应路由 | 说明 |
| --- | --- | --- |
| 编号榫卯木样与手绘图纸 (`J-01`…) | `/post/<slug>/` | 悬停抬升投影并显示标题与榫卯编号铭牌 |
| 堆叠年轮圆木端面盘 | `/archives/` | 按年份归档 |
| 卷曲铅笔下料便签 | `/memos/` | 随记 / 短记 |
| 木种色板条（胡桃 / 樱桃 / 枫木 / 橡木） | `/categories/` · `/tags/` | 分类与标签索引 |
| 邻坊烙印挂签 | `/links/` | 友情链接 |
| 雕刻黄铜刨面铭牌 | `/about/` | 关于工坊 |
| 摊开油蜡皮面工坊日志 | `/guestbook/` | 留言板 |
| 右下角哑光黄铜孔眼圆点（或 `M` / `Space`） | 蓝图导航浮层 | 直达全部页面、搜索与明暗切换 |

## 包含模板（全部 13 页 + 2 个局部模板）

- `index.html`（零骨架木作台）
- `blog.html`（工单文章索引）
- `post.html`（正文阅读，含左侧 `mm` 毫米卷尺滚动标尺与评论区）
- `archives.html`（年轮归档，使用 Gridea Pro `Year` / `Posts`）
- `memos.html`（铅笔下料随记）
- `tags.html` / `tag.html`（木种色板标签）
- `categories.html` / `category.html`（木种色板分类）
- `links.html`（烙印挂签友链，使用 `siteName` / `siteLink` / `description` / `avatar`）
- `pages/about.html`（黄铜铭牌关于页）
- `pages/guestbook.html`（皮面日志留言板）
- `404.html`（`OFF-CUT · 404` 边角料缺页）
- `partials/header.html` / `partials/comment.html`（支持 Waline v3 / Twikoo / Giscus 双色主题自适应）

## 许可协议

MIT License © 陈知予 (Chloe)
