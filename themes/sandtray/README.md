# 沙盘室 · Sandtray

> Gridea Pro（`jinja2` / Pongo2 v6）零骨架行业旗舰主题 **#11 of 30**<br>
> 适用人群：心理咨询师、艺术疗愈实践者、内省散文与随笔作者<br>
> 作者：陈知予 (Chloe) · <https://chloe-card.vercel.app/>

## 设计理念

首页（`index.html`）摒弃一切常规网站骨架——没有顶部导航栏、没有页脚、没有矩形文章卡片、没有常驻菜单文字，也没有首次加载时的说明遮罩。打开页面时，你看到的是一只 `100vw × 100vh` 的俯拍浅雪松木沙盘：

- **沙面器物与圆润石子** → 对应文章（`/post/<slug>/`），悬停时影子微暖并浮出细纸签提示标题与日期
- **叠石年轮 cairn** → 对应归档（`/archives/`）
- **木框边缘的亚麻纸笺** → 对应随记（`/memos/`）
- **色玻璃珠（青 / 琥 / 雾 / 陶）** → 对应标签（`/tags/`）
- **四象沙区竹线（梦境 / 关系 / 观察 / 独白）** → 对应分类（`/categories/`）
- **右上角木质小 shelf 铭牌** → 对应友链（`/links/`）
- **底部温润黄铜房间铭牌** → 对应关于（`/about/`）
- **右下角摊开的亚麻留痕本** → 对应留言板（`/guestbook/`）
- **右下角哑光圆石点**（或按 `M` / `Space`）→ 呼出中文《沙盘室索引图》浮层与日夜光线切换

全部 12 个内页（`blog.html`、`post.html`、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`）完全延续浅雪松、耙纹米白砂、哑光石与软亚麻材质，文章页右侧配有一把安静的垂直 **呼吸/潮汐阅读标尺**。

## 引擎与规范

- 模板引擎：`jinja2`（Gridea Pro Go `pongo2/v6` 原生语法，无 Jinja2 三元/宏/自定义 `{% set %}`）
- 零外部 CDN：内置纯原生 Canvas 2D PBR 材质引擎（`js/sandtray-desk.js`），不依赖外部字体或图片 CDN
- 静态资源路径遵循 Gridea Pro 1.4.0 规则（已剥离 `/assets/` 前缀，直接使用 `/css/...`、`/js/...`、`/data/...`、`/media/...`）
- 完整支持 **Waline v3 / Twikoo / Giscus** 亮暗双模式原生主题化评论样式（`templates/partials/comment.html`）
- 完整适配桌面端（`1200×800` 及以上）与移动端竖屏（`390×844` 触控重排，点击热区 ≥ 44px）

## 自定义数据

- 沙盘器物预设位于 `assets/data/tray-objects.json`，可按需调整器物造型、象限位置与色玻璃珠标签配色。
- 在 Gridea Pro 后台「主题设置 → 房间铭牌 / 沙盘布局 / 视觉与氛围」即可修改副标题、房间编号、四象名称、默认光线与涟漪强度。
