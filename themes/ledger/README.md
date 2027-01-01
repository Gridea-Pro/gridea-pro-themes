# ledger（《复写账》）

面向金融、投资与独立研究者的 **零骨架旗舰 Gridea Pro (`jinja2`/Pongo2) 主题**（行业旗舰第 10 套）。

## 桌面视觉与交互

- **零骨架首页 (`index.html`)**：无导航栏、无页脚、无矩形文章卡片、无常驻文字菜单与说明浮层。
- **程序化 Canvas 2D PBR 材质引擎 (`assets/js/ledger-desk.js`)**：实时绘制淡薄荷象牙绿栏复式账页、双红边审校线、隔行青绿横纹、蓝紫复写副联、胡桃木桌边、拉丝黄铜票夹、哑黑黄铜刻度尺、机械计算拨盘边缘与钢笔尖；零外部 CDN。
- **物象 → 路由映射**：
  - 主账页票夹编号凭证单 → 文章详情（`/post/<slug>/`，悬停时复写单向外抽出并显现标题/日期签）
  - 左上布脊年度账册 → 归档（`/archives/`）
  - 左下打孔复写便签回执 → 随记（`/memos/`）
  - 右侧彩色索引签（红 / 蓝 / 绿 / 琥）→ 标签（`/tags/`）
  - 顶部栏式分册索引耳标（纪要 / 研报 / 札记 / 复盘）→ 分类（`/categories/`）
  - 右上往来银行 / 协作方登记卡 → 友链（`/links/`）
  - 右下镌刻黄铜桌牌 → 关于（`/about/`）
  - 右下对账签收单 → 留言板（`/guestbook/`）
  - 左下角铜绿墨点（或按 `M` / `Space`）→ 呼出中文蓝图账册索引抽屉
- **全统一 12 个内页**：`blog.html`、`post.html`（左侧垂直行号/卷页滚动标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（`UNRECONCILED · 404`）。
- **双色照明 & 评论适配**：内置日光象牙（浅色）与台灯青灰（深色）两套配色，原生适配 **Waline v3**、**Twikoo** 与 **Giscus**，并随主题切换实时同步深浅色。
- **移动端适配**：针对 `≤ 768px` 与 `390×844` 竖屏自动切换单页账册重构与 ≥ 44px 触控热区，零横向溢出。

## Gridea Pro 1.4.0 兼容性

- 所有静态资源路径已去除 `/assets/` 前缀（`/css/...`、`/js/...`、`/media/...`）。
- 顶层上下文仅使用 `site`、`config`、`theme_config`。
- `links` 字段使用 `siteName`、`siteLink`、`description`、`avatar`。
- `archives` 字段使用首字母大写 `Year` 与 `Posts`。
- 100% 原生 Go `github.com/flosch/pongo2/v6` 语法。

## 作者与许可

- 设计与开发：**陈知予 (Chloe)** — <https://chloe-card.vercel.app/>
- 许可协议：MIT License
