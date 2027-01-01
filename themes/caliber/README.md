# caliber · 《机芯》

> 面向制表师与精密机械工程师的 Gridea Pro（`jinja2` / Pongo2）零骨架旗舰主题。

## 设计理念

- **零骨架工作台首页**：`index.html` 无导航栏、无页脚、无矩形文章卡片、无常驻文字菜单与说明遮罩。整个视口是一张 `100vw × 100vh` 俯视深青灰防静电制表垫，中央呈现一枚实时运转的黄铜与蓝钢机械机芯（按真实齿比缓慢咬合的轮系、4 Hz 摆轮与游丝、合成红宝石轴承、热处理蓝钢螺丝、蓝宝石镜面边缘与制表工具）。
- **实物即路由**：
  - 镌刻黄铜夹板与宝石检定签 → 文章详情 `/post/<slug>/`
  - 编号分格零件托盘（按年份）→ 归档 `/archives/`
  - 蜡纸机芯检定小条 → 随记 `/memos/`
  - 宝石分类盘（红宝石 / 蓝钢 / 黄金 / 银丝）→ 标签 `/tags/` 与分类 `/categories/`
  - 同行工坊火漆/黄铜印记 → 友链 `/links/`
  - 镌刻黄铜机芯铭牌 → 关于 `/about/`
  - 走时校对记录表 → 留言板 `/guestbook/`
  - 右下角哑光红宝石圆点（或按键 `M` / `Space`）→ 中文机芯蓝图全站导航叠加层
- **12 个统一内页**：`blog.html`、`post.html`（含右侧纵置摆频刻度阅读标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`（深度定制 Waline v3 / Twikoo / Giscus 明暗双色样式）、`404.html`（`MISSING JEWEL · 404`）。
- **零外部 CDN**：纯本地 Canvas 2D PBR 质感渲染引擎与 CJK 字体栈，离线即可流畅呈现。
- **移动端触控适配**：完整 `@media (max-width: 768px)` 与 `390×844` 竖屏画布重构，确保所有核心齿轮与夹板点击热区 ≥ 44px。

## 作者

**陈知予 (Chloe)** — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)

## 许可

基于 [MIT License](LICENSE) 开源发布。
