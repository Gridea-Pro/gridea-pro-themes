# Glacier · 《冰芯》

> 旗舰零骨架 Gridea Pro (`jinja2` / Pongo2 v6) 主题 #10 of 10<br>
> 作者：**陈知予 (Chloe)** · [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)

《冰芯》是一座静谧而通透的 `100vw × 100vh` WebGL GLSL 次表面散射（Subsurface Scattering）极地冰芯与磨砂玻璃地层档案。

## 核心设计特征

- **首页零骨架（Zero Skeleton）**：无顶栏导航、无页脚、无矩形文章卡片、无可见菜单文字、无首次加载说明浮层。
- **真实触感着色器（零外部 CDN）**：
  - `js/glacier-shader.js` 使用原生 WebGL GLSL 实时渲染极地冰芯剖面：苍蓝/乳白蛋白石冰层带、微气泡群、古老尘埃与火山灰细纹、内部次表面散射柔光、发丝级冰裂纹及指针视差折射。
  - 当环境不支持 WebGL 时，自动降级为高分辨率 2× 超采样 Canvas 2D 渲染。
- **首页嵌入式地层交互对象**：
  - **琥珀微光气泡节点**：文章（`/post/<slug>/`），悬停点亮所在冰层并浮现磨砂标题胶囊。
  - **底部基底基岩带**：归档（`/archives/`）。
  - **左侧霜蚀玻璃采样管**：随记（`/memos/`）。
  - **晶体雪花分类标记**：标签（`/tags/`）。
  - **分层季节冰架（春融 / 夏光 / 秋霜 / 冬凝）**：分类（`/categories/`）。
  - **远方浅色地平线石冢**：友链（`/links/`）。
  - **底部镌刻黄铜深度铭牌**：关于（`/about/`）。
  - **微澜融水冰隙腔体**：留言板（`/guestbook/`）。
  - **左下角冰蓝圆点（或 `M` / `Space`）**：唤出中文冰芯蓝图浮层（直达全部页面与搜索/昼夜切换）。
- **12 个内页完整共处于同一冰芯物理世界**：包含文章页左侧实时**米制冰芯深度标尺**（随滚动同步）、年份基岩归档、玻璃采样管随记、雪花标签簇、季节冰架分类、石冢友链、黄铜铭牌关于页、融水裂隙留言板与 `EMPTY CORE · 404`。
- **原生评论适配**：内置 **Waline v3 / Twikoo / Giscus** 真实初始化与昼夜自动同步，并深度定制极昼与极夜磨砂玻璃样式。
- **Gridea Pro 1.4.0 / Go Pongo2 v6 严格兼容**：所有静态资源均采用 `/css/...`、`/js/...`、`/media/...` 根路径（无 `/assets/` 前缀），全面兼容 `site` / `config` / `theme_config`、`links` (`siteName` / `siteLink` / `description` / `avatar`) 及 `archives` (`Year` / `Posts`)。

## 自定义季节冰架说明

`assets/data/seasons.json` 存放了四时冰架（春融 / 夏光 / 秋霜 / 冬凝）的辅助深度与色温注记，可按需替换或扩展。

## 许可证

MIT License © 陈知予 (Chloe)
