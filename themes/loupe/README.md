# Loupe · 戒台

面向珠宝设计师、宝石鉴定师与金工匠人的 Gridea Pro（`jinja2` / Go `pongo2/v6`）零骨架旗舰主题。

- **作者**：陈知予 (Chloe) · <https://chloe-card.vercel.app/>
- **许可**：MIT License
- **模板引擎**：`jinja2`（兼容 Gridea Pro `1.4.0` 与 Go `github.com/flosch/pongo2/v6`）
- **外部依赖**：零外部 CDN，全部光学宝石、绒垫纹理与金属工具均由原生 Canvas 2D PBR 风格程序引擎实时绘制。

## 设计语言与器物隐喻

首页（`index.html`）摒弃传统博客骨架——无顶部导航栏、无页脚、无矩形文章卡片、无常驻文字菜单。整屏 `100vw × 100vh` 呈现一块俯视深碳灰天鹅绒宝石分级盘：

| 桌面器物 | 对应路由 | 说明 |
| --- | --- | --- |
| 白色折纸钻包纸与宝石槽 | `/post/<slug>/` | 悬停点亮宝石刻面与火彩，并浮现标题与克拉编号胶囊 |
| 按年份编号的暗绒归档抽屉 | `/archives/` | 每年一格绒面抽屉，汇总历年记录 |
| 工作台微缩随记便签 | `/memos/` | 金属夹固定的碎语便笺 |
| 切工/矿物色标徽章 | `/tags/`、`/categories/` | 蓝宝、祖母绿、摩根、黄晶四色矿物分类 |
| 合作工坊成色印记名片 | `/links/` | 友链卡片（`siteName` / `siteLink` / `description` / `avatar`） |
| 雾金雕刻工作台铭牌 | `/about/` | 关于页 |
| 摊开的定制手绘委托本 | `/guestbook/` | 留言板（含 Waline v3 / Twikoo / Giscus 双色主题适配） |
| 右下角雾金包边圆点 / `M` / `Space` | 鉴定单蓝图覆盖层 | 轻点或按键展开中文分级索引，直达全部栏目 |

## 内页结构（13 页完整统一）

- `index.html`：暗绒分级盘零骨架入口
- `blog.html`：钻包总账（全部文章列表）
- `post.html`：阅读纸单 + 右侧垂直毫米/克拉卡尺滚动标尺 + 评论区
- `archives.html`：编号暗绒抽屉归档（使用 Gridea Pro 原生 `Year` / `Posts`）
- `memos.html`：台面随记便笺
- `tags.html` / `tag.html`：矿物色标与切工标签
- `categories.html` / `category.html`：宝石分盘目录
- `links.html`：合作工坊字印名录
- `pages/about.html`：雾金雕刻台铭牌
- `pages/guestbook.html`：定制委托手绘本与留言板
- `404.html`：`EMPTY SETTING · 404` 空戒托页

## 兼容性与配置说明

- 静态资源路径遵循 Gridea Pro `1.4.0` 规则，统一省略 `/assets/` 前缀（使用 `/css/...`、`/js/...`、`/media/...`）。
- 模板仅访问顶层上下文 `site`、`config`、`theme_config`。
- 支持 `commentSetting.commentPlatform`（忽略大小写）切换 **Waline v3**、**Twikoo** 与 **Giscus**，并通过 `MutationObserver` 自动同步明暗外观。
- 手机端（`390×844`）自动切换竖向分级盘构图，保证交互热区 `>= 44px`、正文字号 `>= 15px`、无横向溢出。
