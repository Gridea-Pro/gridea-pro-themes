# 黑板 Chalkboard

面向教师、数学家与物理研究者的零骨架旗舰 Gridea Pro（`jinja2` / Go `pongo2/v6`）主题。

由 [陈知予 (Chloe)](https://chloe-card.vercel.app/) 原创设计与制作。

## 设计理念

《黑板》摒弃一切传统博客网页骨架：首屏是一块静谧、通透的 `100vw × 100vh` 哑光森林石板绿教室黑板，四周环绕温润拉丝橡木边框与粉笔槽。斜照而下的午后教室光束（深色模式切换为夜晚讲台暖灯）照亮细腻的擦拭粉尘云雾、手绘坐标轴与几何草图、彩色粉笔头、毛毡板擦以及木质米尺。

## 首屏实物映射

| 黑板实物 | 对应路由 | 说明 |
| --- | --- | --- |
| 板面粉笔方框引理 / 讲义区 | `/post/<slug>/` | 悬停微微提亮粉笔描边并显示讲义标题签 |
| 左侧学期课程装订册 | `/archives/` | 按年份归档的时间轴 |
| 左上角粉尘页边便签 | `/memos/` | 短篇随记与灵感提醒 |
| 粉笔槽彩色粉笔头（白/黄/珊瑚/天青） | `/tags/`、`/categories/` | 标签与学科分类入口 |
| 右侧研讨班 / 同行纸条 | `/links/` | 友情链接与研究小组 |
| 右上角拉丝黄铜门牌 | `/about/` | 关于讲师 / 站长 |
| 右下角答疑时间 Q&A 纸页 | `/guestbook/` | 留言板与交流讨论 |
| 左下角淡黄粉笔小点（或 `M` / `Space`） | 蓝图索引浮层 | 全站直达目录、检索与昼夜照明切换 |

## 特性亮点

- **零外部 CDN**：纯原生 Canvas 2D PBR 质感渲染引擎（`js/chalkboard-slate.js`）与系统 CJK 字体栈。
- **全站 13 页一致美学**：包含 `index.html`、`blog.html`、`post.html`（含左侧证明行号 / 进度标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（`ERASED · 404`）。
- **原生多平台评论深度适配**：内置 Waline v3、Twikoo 与 Giscus 初始化与明暗双色石板粉笔样式覆盖。
- **移动端触控适配**：完整适配 `390×844` 竖屏比例，所有交互热点与角标按钮触控尺寸 `≥ 44px`，正文 `≥ 15px`，零横向溢出。
- **Gridea Pro 1.4.0 & Go Pongo2 v6 严格兼容**：无 `/assets/` 前缀，仅使用 `site` / `config` / `theme_config`、`links` (`siteName`/`siteLink`/`description`/`avatar`) 与 `archives` (`Year`/`Posts`)。
