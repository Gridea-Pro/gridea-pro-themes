# 浑天仪 · Orrery

为 **Gridea Pro**（`jinja2` / Pongo2 引擎）打造的零骨架三维桌面机械行星浑天仪主题，作者：**陈知予 (Chloe)**（[https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)）。

## 视觉与交互设计

- **零骨架首页（`100vw × 100vh`）**：无导航栏、无页脚、无矩形文章卡片、无常驻菜单文字、无首次加载说明遮罩。
- **100% 本地 Three.js 0.158.0 PBR 渲染**：
  - 仅在 `index.html` 加载本地 `assets/js/vendor/three.min.js`，零外部 CDN 依赖。
  - 程序化高分辨率 Canvas PBR 贴图：拉丝与氧化旧黄铜齿圈、刻度子午环（含度数与年份铭文）、深胡桃木圆座、深邃天鹅绒/石板台面、铭牌铜片与雪花石膏暖光中心灯。
  - `ExtrudeGeometry` 倒角齿轮组啮合联动，红/蓝宝石枢轴（`MeshPhysicalMaterial` 高折射率与清漆层）实时反光。
  - 拖拽旋转视角、滚轮缩放、悬停行星珠子减缓对应轨道并显示标题浮签；不支持 WebGL 时自动降级为高清静态矢量浑天仪图。
- **器物与路由映射**：
  - 轨道象牙玻璃球 / 黄铜棱镜指针 → 文章（`/post/...`）
  - 外圈分度子午年份环 → 归档（`/archives/`）
  - 内圈红宝石擒纵机构 → 随记（`/memos/`）
  - 底座啮合黄铜齿轮簇 → 标签（`/tags/`）
  - 四象限黄铜浑仪弧（春分 / 夏至 / 秋分 / 冬至） → 分类（`/categories/`）
  - 外围卫星月球轨道 → 友链（`/links/`）
  - 底座黄铜铭牌 → 关于（`/about/`）
  - 底座边缘共鸣铜铃 → 留言板（`/guestbook/`）
  - 右下角微刻星点（或按 `M` / `Space`）→ 中文星图/操作手册浮层。

## 十二个内页模板

全部内页统一沉浸于旧黄铜 / 午夜石板 / 象牙历书 / 宝石枢轴美学中，无传统导航栏与页脚：

- `blog.html`：星历账册式文章索引（赤经、倾角、轨道半径与象牙玻璃节点）
- `post.html`：象牙历书长文阅读页（深色模式为星夜石板暖金），附细长子午度数滚动标尺与原生评论
- `archives.html`：同心分度子午年份圆环与编年星历
- `memos.html`：沿细铜丝垂落的红宝石擒纵脉冲短笺
- `tags.html` / `tag.html`：啮合齿轮分类图谱与筛选账册
- `categories.html` / `category.html`：四象限浑仪面板与分类账册
- `links.html`：卫星轨道邻台观测站图谱
- `pages/about.html`：底座铭牌与制仪人跋记
- `pages/guestbook.html`：共鸣铜铃通信舱（支持 Waline v3 / Twikoo / Giscus，昼夜双模）
- `404.html`：未绘星域食影（`ECLIPSE · 404`）

## 评论系统

内置 `templates/partials/comment.html`，按 `commentSetting.commentPlatform|lower` 大小写不敏感匹配并真实初始化 **Waline v3**、**Twikoo**、**Giscus**，内置 `MutationObserver` 自动同步昼夜模式，并在主题色板中深度定制输入域、按钮、边框与嵌套回复样式。

## 外部数据说明

`assets/data/ephemeris.json` 存放观测台参考星历常量，可根据需要自由替换。

## 授权

MIT License © 陈知予 (Chloe).
