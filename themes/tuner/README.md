# 调谐台 · Tuner

**Gridea Pro 行业零骨架旗舰主题 #21 / 30** — 专为播客主理人、声音设计师与业余无线电爱好者打造的 `100vw × 100vh` 复古拉丝香槟铝与胡桃木侧板调谐控制台。

- **作者**：陈知予 (Chloe) · [chloe-card.vercel.app](https://chloe-card.vercel.app/)
- **模板引擎**：Gridea Pro `1.4.0`（Go `github.com/flosch/pongo2/v6`）
- **外部依赖**：零外部 CDN（纯本地 Canvas 2D PBR 材质渲染、内联 SVG 图标、系统 CJK 字体栈）
- **评论支持**：Waline v3 / Twikoo / Giscus（深浅双色面板适配）

## 首页台面物件与路由映射

首页 `index.html` 采用纯粹零网站骨架设计（无导航栏、无页脚、无矩形文章卡片、无常驻说明浮层）：

| 台面物件 | 目标路由 | 交互反馈 |
| --- | --- | --- |
| 琥珀背光频率窗预设 / 纸质播音提示条 | `/post/<slug>/` | 悬停平滑驱动红色频率指针滑向对应频率，弹出半透明频点标题签 |
| 堆叠年度开盘磁带 / 卡带盒 | `/archives/` | 悬停微抬升并亮起磁带索引灯 |
| 黄色演播室通联便签 | `/memos/` | 悬停微晃，直达通联随记墙 |
| 波段切换拨动开关（人声 / 采样 / 电台 / 对谈） | `/tags/`、`/categories/` | 拨杆切换，直达频段矩阵与频道分类 |
| 邻台频率 QSL 通联卡 | `/links/` | 展示相邻电台呼号与链接 |
| 铆接拉丝铝工作室铭牌 | `/about/` | 展示电台呼号、网格坐标与设备简介 |
| 听众 QSL 通联日志簿 | `/guestbook/` | 直达留言簿（支持评论组件） |
| 右下角哑光琥珀指示灯（或 `M` / `Space`） | 台面跳线图覆盖层 | 展开中文跳线蓝图与全部快捷路由 |

## 内页视觉统一（共 12 个内页）

`blog.html`（节目录音单）、`post.html`（含侧边垂直 **dB / 时间码滚动标尺**）、`archives.html`（盘带归档）、`memos.html`（通联随记）、`tags.html` / `tag.html`、`categories.html` / `category.html`、`links.html`（QSL 卡墙）、`pages/about.html`（铭牌档案）、`pages/guestbook.html`（QSL 通联簿）、`404.html`（`NO SIGNAL · 404`）。

## 自定义数据与兼容说明

- 所有资源路径遵循 Gridea Pro 1.4.0 规则（直接引用 `/css/...`、`/js/...`、`/media/...`，不包含 `/assets/` 前缀）。
- 顶层上下文仅使用 `site`、`config`、`theme_config`；友链字段使用 `siteName` / `siteLink` / `description` / `avatar`；归档字段使用 `Year` / `Posts`。
- 移动端（`max-width: 768px` / `390×844`）自动切换为竖屏高对比触控台面布局，所有热区 ≥ 44px，正文 ≥ 15px，零横向溢出。
- 附加参考数据存放于 `assets/data/stations.json`，可按需替换。
