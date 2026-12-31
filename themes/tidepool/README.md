# 潮汐 Tidepool

为 **Gridea Pro**（`jinja2` / Pongo2）设计的零骨架俯视海岸潮间带岩池主题，由 **陈知予 (Chloe)**（https://chloe-card.vercel.app/）创作。

## 视觉与交互设计

- **零骨架首屏（`index.html`）**：无导航栏、无页脚、无矩形卡片、无首屏文字说明。整个视口（`100vw × 100vh`）是一座由原生 WebGL GLSL 片段着色器实时合成的日光海岸岩池。
- **原生 GLSL 着色器（`assets/js/tidepool-shader.js`）**：
  - 实时水波焦散（dual-layer Voronoi caustics）与深度折射
  - 指针移动 / 点击触发同心圆水波扩散
  - 法线贴图质感湿润卵石滩、暗色海岸玄武岩与暖琥珀色浅沙池底
  - 分层退潮岩环（左上阶梯台地）
  - 日光浅滩 / 月色夜潮平滑过渡
- **池内隐式导航元素**：
  - 沉底发光海玻璃 / 琥珀瓶片 → 文章（尺寸随篇幅缩放，共享标签自动聚拢，悬停微光共振）
  - 阶梯状退潮岩环（左上）→ `/archives/`
  - 浅湾折纸小船（右上）→ `/memos/`
  - 平衡叠石路标（左下）→ `/links/`
  - 珍珠贝壳回声口（右下）→ `/guestbook/`
  - 底部边缘哑光湿卵石（或按住 `Space`）→ 呼出中文潮汐蓝图导览
- **全内页同世界观（12 个内页）**：全部内页共享湿石板、盐棉纸、潮位标尺、卵石标签与贝壳回声谷视觉系统，无传统导航栏与页脚，仅保留左上角微雕潮纹返回标与右上角搜索/昼夜/蓝图微图标。

## 评论与数据

- 内置 `templates/partials/comment.html`，支持 **Waline v3**、**Twikoo** 与 **Giscus**，带 `MutationObserver` 深浅模式同步。
- `links.html` 支持读取外置 `assets/data/links.json`（亦可直接使用 Gridea Pro 后台友链数据）。
- 100% 本地静态资源与系统中文字体栈，零外部 CDN 依赖。

## 许可

MIT License © 2026 陈知予 (Chloe)
