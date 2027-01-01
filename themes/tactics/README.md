# Tactics · 《棋盘与战术板》

面向教练、国际象棋/围棋棋手与策略研究者的 Gridea Pro (`jinja2` / Pongo2 v6) 零骨架旗舰主题（行业旗舰主题第 29 套 / 30）。

- **作者**：陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **模板引擎**：`jinja2`（Go `github.com/flosch/pongo2/v6`）
- **外部 CDN**：零外部 CDN（纯程序化 Canvas 2D 材质与系统 CJK 衬线/无衬线字体栈）

## 核心特征

1. **零骨架首页（`index.html`）**：
   - 无顶部导航栏、无页脚、无矩形文章卡片、无可见菜单文字、首屏无说明浮层。
   - `100vw × 100vh` 俯视胡桃木外框与淡枫木/玫瑰木 8×8 棋盘，配程序化木纹、斜向投影、车削木质棋子与哑光云子、粉笔虚线战术箭头、双盘模拟棋钟边缘、夹扣记谱纸。
2. **实物到路由映射**：
   - 棋盘关键格 / 落子标记 → 文章（`/post/<slug>/`，悬停高亮粉笔箭头路径并浮现着法编号/标题铭牌）
   - 左侧年代记谱纸活页夹 → 归档（`/archives/`）
   - 场边白板便利贴便笺 → 随记（`/memos/`）
   - 阶段色标棋子（开局 / 中局 / 残局 / 复盘） → 标签（`/tags/`）与分类（`/categories/`）
   - 侧边俱乐部 / 对弈友部三角锦旗 → 友链（`/links/`）
   - 边框黄铜铭牌 → 关于（`/about/`）
   - 右下复盘签簿 → 留言板（`/guestbook/`）
   - 右下角哑光黄铜棋钟圆点（或按键 `M` / `Space`）→ 呼出中文战术索引蓝图覆层
3. **全套 13 页统一世界观**：
   - `index.html`、`blog.html`、`post.html`（含左侧纵向 `1–N` 回合号滚动标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（`ILLEGAL MOVE · 404`）。
4. **评论组件**：支持 **Waline v3**、**Twikoo**、**Giscus**，均适配日间胡桃木与夜读乌木双配色，并仅在用户填写对应服务地址时按需初始化。
5. **移动端适配**：针对 `390×844` 竖屏优化 Canvas 比例、保证 `>= 44px` 触控热区、正文字号 `>= 15px`、全站零横向溢出。

## 自定义配置

可在 Gridea Pro 主题设置中修改 `boardTitle`（铭牌标题）、`boardSubtitle`（副题）、`coachNote`（场边短签）、`defaultTheme`（默认明暗模式）、`clockEnabled`（棋钟走针开关）与 `footerText`（记谱纸落款）。

## 许可

MIT License © 陈知予 (Chloe)
