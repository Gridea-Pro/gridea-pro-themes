# sonar《声呐》

面向海洋生物学家、潜水员、水下声学测绘师与深海记录者的零骨架沉浸式 **Gridea Pro** (`jinja2` / Pongo2) 主题。

- **作者**：陈知予 (Chloe) · <https://chloe-card.vercel.app/>
- **许可协议**：MIT
- **模板引擎**：`jinja2`（兼容 Gridea Pro `1.4.0` 与 Go `pongo2/v6`）
- **外部依赖**：零外部 CDN，纯原生 Canvas 2D 材质与声学渲染引擎

## 设计理念

首页（`index.html`）摒弃传统博客的导航栏、页脚、矩形卡片和常驻菜单文字，呈现一台 `100vw × 100vh` 俯视深海靛青声呐绘图控制台：

- 阳极氧化深海靛青控制台面板与四角内六角螺钉
- 凹陷式玻璃 CRT 声呐示波屏、平滑旋转荧光青径向声束与余辉衰减轨迹
- 海底等深地形回波轮廓与极坐标方位角 / 深度量程环
- 滚花黄铜增益 / 量程旋钮（可点击交互调节扫描速率与余辉）
- 底部微弱漂移的声学回波记录纸带（Echogram）

## 控制台实体与路由映射

| 实体物件 | 跳转路由 | 交互说明 |
| :--- | :--- | :--- |
| 荧光声呐目标光点（Contact Blips） | `/post/<slug>/` | 悬停锁定十字准星并显示方位/深度/标题，点击进入文章 |
| 年份航次磁带卷盘（Cruise Log Reels） | `/archives/` | 左侧双盘滚动磁带卷，按年份查看航次归档 |
| 水听器值守纸条（Watch-Note Slips） | `/memos/` | 左下角金属夹热敏纸条，进入随记流 |
| 水深带标尺（表层 / 中层 / 深渊 / 海沟） | `/tags/`、`/categories/` | 垂直水层区段标记，跳转标签与分类 |
| 邻近科考浮标呼号（Buoy Callsigns） | `/links/` | 右侧应答信标阵列，进入友情链接 |
| 铆接拉丝钛金属铭牌（Hull Plaque） | `/about/` | 右上角钛合金铭牌，进入关于页面 |
| 潜水观测甲板日志（Deck Log） | `/guestbook/` | 右下角防水缝线日志本，进入留言板 |
| 右下角青色信标圆点（或 `M` / `Space`） | 航图索引覆盖层 | 展开中文声呐蓝图索引面板 |

## 完整页面列表（13 个模板）

`index.html`、`blog.html`、`post.html`（内置垂直米制深度滚动标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（`NO ECHO · 404`）。

## 评论系统支持

`templates/partials/comment.html` 同时支持 **Waline v3**、**Twikoo** 与 **Giscus**，并内置深海夜航（暗色）与海图绘图纸（浅色）两套完整变量覆盖样式，随 `MutationObserver` 自动同步切换。

## 移动端与无障碍

- 完整适配 `@media (max-width: 768px)` 与 `390×844` 竖屏视口
- Canvas 声呐台在竖屏下自动重排为上下布局，所有触控热区 `>= 44px`
- 正文字号 `>= 15px`，全站零横向溢出
- 顶部内页仅保留极简角落图标（搜索、明暗切换、菜单抽屉），不展示任何 `<kbd>` 或 `⌘K` 徽标，同时保留键盘快捷键（`Cmd/Ctrl+K` 搜索、`M`/`Space` 索引、`Esc` 关闭）

## 自定义数据文件

`assets/data/expeditions.json` 提供可选的航次与深度区段示例数据，可根据实际观测记录自行替换。
