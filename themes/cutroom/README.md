# 剪辑台 Cutroom

行业零骨架旗舰 Gridea Pro (`jinja2` / Pongo2 v6) 主题 **#1 of 30** — 为电影导演、摄影师与剪辑师打造的 `100vw × 100vh` 俯视 **16mm 胶片剪辑灯台与赛璐珞片条工作台**。

- 作者：陈知予 (Chloe) — [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- 引擎：Gridea Pro 1.4.0 (`jinja2` / `github.com/flosch/pongo2/v6`)
- 外部依赖：**零外部 CDN**（全部材质由原生 Canvas 2D PBR 风格程序化引擎实时绘制）
- 许可：MIT License

## 首页物体与路由映射

首页（`index.html`）完全零网站骨架：**无导航栏、无页脚、无矩形文章卡片、无可见菜单文字、无首次加载说明弹窗**。

| 桌面实体 | 对应路由 | 交互说明 |
| --- | --- | --- |
| 主赛璐珞胶片条画格 | `/post/<slug>/` | 悬停点亮乳剂光晕并浮现极简标题/日期签 |
| 右上叠放铝制胶片圆盒 | `/archives/` | 按年份归档的胶片盒 |
| 左下红/白蜡笔场记签 | `/memos/` | 贴在灯台边缘的随记纸条 |
| 上轨透光色片色卡 | `/tags/` | 胶片色温/色片标签索引 |
| 左轨金属分卷隔板（A卷 / B卷 / 剪余 / 样片） | `/categories/` | 阳极氧化铝分类导轨 |
| 右下片盒交换邮签 | `/links/` | 友链片商交换标签 |
| 左下雕刻导演拍板角牌 | `/about/` | 导演与站点档案 |
| 右上声画同步剪辑日志 | `/guestbook/` | 同步单留言板 |
| 左下角微缩琥珀齿孔圆点（或按 `M` / `Space`） | 蓝图索引层 | 展开中文剪辑台蓝图与全部直达链接 |

## 12 个内页视觉统一

全部 12 个内页均在同一张背光磨砂亚克力灯台、哑光深灰铝框导轨、赛璐珞齿孔与红蜡笔批注系统中展开：

- `blog.html` — 接触印相胶片条（Contact Sheet）
- `post.html` — 背光阅读胶片卷 + 右侧实时 `00:00:00:00` 纵向时码标尺
- `archives.html` — 按 `Year` 编号的铝制胶片圆盒
- `memos.html` — 胶带黏贴的蜡笔场记纸条
- `tags.html` / `tag.html` — 透光色片色卡架与单色片检索卷
- `categories.html` / `category.html` — 金属分卷隔板与单卷目录
- `links.html` — 胶片交换锡盒邮签（使用 `siteName` / `siteLink` / `description` / `avatar`）
- `pages/about.html` — 导演拍板与摄影台档案
- `pages/guestbook.html` — 声画同步留言单（支持 Waline v3 / Twikoo / Giscus 双色主题）
- `404.html` — `MISSING REEL · 404` 断片片头帧

## 安装与配置

1. 将主题压缩包 `cutroom.zip` 导入 Gridea Pro 主题目录（解压后确保目录名为 `cutroom`）。
2. 在 Gridea Pro 设置中选择 **剪辑台 Cutroom**。
3. 可在「主题自定义配置」中调整台号铭牌、胶片边码、默认灯台色温与黄铜放大镜开关。
4. 评论支持 Waline v3、Twikoo 与 Giscus：在 Gridea Pro 评论设置中填入对应 `serverURLs` 或 `envId` 即可自动加载并同步昼夜灯台模式。
