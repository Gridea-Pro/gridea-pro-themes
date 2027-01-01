# 海图室 · Chartroom

> 行业零骨架旗舰 Gridea Pro (`jinja2` / Pongo2 v6) 主题 **#5 / 30**<br>
> 面向航海家、户外领队与地理学者<br>
> 作者：陈知予 (Chloe) · [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)

## 设计理念

《海图室》（`chartroom`）把博客变成一张铺在深色柚木海图桌上的古董水深羊皮纸海图。首页没有任何导航栏、页脚、矩形文章卡片或说明浮层——打开即是一盏暖黄台灯照亮的 `100vw × 100vh` 俯视海图桌面。

所有内容路由都化作图台上的真实物理对象：

- **航迹上的星标与测深点** → 文章列表（`/post/<slug>/`），悬停高亮对应航段并浮现经纬坐标与标题签
- **按年份捆扎的卷筒海图标签** → 归档航志（`/archives/`）
- **黄铜镇纸压住的甲板便笺** → 随记（`/memos/`）
- **磁罗盘方位刻度** → 标签航向标（`/tags/`）
- **浅滩 / 陆架 / 深槽 / 海渊 水深图例条** → 分类（`/categories/`）
- **海岸灯塔与邻港标记** → 友链（`/links/`）
- **海图台左下角的黄铜经纬铭牌** → 关于（`/about/`）
- **港簿登记印章** → 留言板（`/guestbook/`）
- **右下角哑光黄铜罗盘圆点**（或按 `M` / `Space`）→ 展开中文海图蓝图索引与即时检索

## 技术特性

- **零外部 CDN**：纯原生 Canvas 2D 程序化 PBR 质感引擎（`js/chartroom-map.js`）实时绘制羊皮纸纹理、折痕、等深线、海岸点刻、恒向线网格、柚木桌面边缘、拉丝黄铜平行尺、分规、玻璃罩磁罗盘与暖光台灯暗角。
- **双光线模式**：默认「台灯羊皮纸」（日间暖光），可一键切换至「夜航赤灯」（深蓝海军海图与琥珀赤灯）。
- **全站 13 页统一世界观**：`index.html`、`blog.html`、`post.html`（内置垂直纬度/海里滚动标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（`UNCHARTED · 404`）。
- **原生多平台评论支持**：完整实现 **Waline v3**、**Twikoo**、**Giscus** 客户端初始化与日/夜双模式海图样式覆写，并通过 `MutationObserver` 自动同步暗色状态。
- **严格兼容 Gridea Pro 1.4.0 & Go `pongo2/v6`**：
  - 全部静态资源使用 `/css/...`、`/js/...`、`/media/...`（无 `/assets/` 前缀）
  - 仅使用顶层上下文 `site`、`config`、`theme_config`
  - `links` 使用 `siteName` / `siteLink` / `description` / `avatar`
  - `archives` 使用大写 `Year` / `Posts`
  - 100% 原生 Pongo2 模板语法

## 自定义航点坐标（可选）

主题内置 `assets/data/sample-waypoints.json` 作为默认航点参考数据，发布时可根据自己的游记与地理笔记替换为真实经纬坐标。

## 开源协议

MIT License © 2026 陈知予 (Chloe)
