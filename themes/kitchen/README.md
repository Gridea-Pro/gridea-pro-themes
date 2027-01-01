# 备菜台 · Kitchen

面向主厨、烘焙师与饮食作家的零骨架旗舰 Gridea Pro (`jinja2` / Pongo2) 主题。

- **作者**：陈知予 (Chloe) · <https://chloe-card.vercel.app/>
- **引擎**：Gridea Pro `1.4.0+` / Go `pongo2/v6`
- **依赖**：零外部 CDN，纯本地 Canvas 2D PBR 材质渲染与系统衬线/等宽中文字体栈

## 桌面零骨架交互映射

首页 `index.html` 为 `100vw × 100vh` 俯视胡桃木端面拼板与大理石备菜台，首屏无导航栏、无页脚、无矩形卡片列表、无文字说明遮罩：

| 台面器物 | 目标路由 | 交互细节 |
| --- | --- | --- |
| 亚麻面布上的手写食谱索引卡 | `/post/<slug>/` | 悬停微抬起并显示标题与耗时胶囊 |
| 叠放的年度陶釉食谱罐 | `/archives/` | 按年份分罐归档（`Year` / `Posts`） |
| 磁贴备忘夹 / 备菜便签 | `/memos/` | 短篇灵感、火候笔记与试味记录 |
| 陶釉香料碗 / 香草标签圆点 | `/tags/` | 风味标签索引与聚合 |
| 胡桃木食谱盒隔板标签 | `/categories/` | 前菜 / 主菜 / 烘焙 / 酱料等分类 |
| 旁侧储藏罐友链标签 | `/links/` | 友情链接（`siteName` / `siteLink` / `description` / `avatar`） |
| 蚀刻黄铜烤箱铭牌 | `/about/` | 关于页面与厨房主理人档案 |
| 摊开的茶渍试味手记本 | `/guestbook/` | 留言板（Waline v3 / Twikoo / Giscus） |
| 右下角哑光黄铜计时器圆点（或 `M` / `Space`） | 蓝图索引抽屉 | 展开中文食谱索引蓝图与快捷直达 |

## 模板清单（13 页 + 3 局部组件）

- 首页：`index.html`
- 内页：`blog.html`、`post.html`、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`404.html`、`pages/about.html`、`pages/guestbook.html`
- 组件：`partials/header.html`、`partials/footer.html`、`partials/comment.html`

## Gridea Pro 1.4.0 兼容性

- 所有静态资源均去除 `/assets/` 前缀，直接引用 `/css/kitchen.css`、`/js/kitchen-bench.js`、`/js/kitchen-app.js`、`/media/preview.png`。
- 顶层上下文仅使用 `site`、`config`、`theme_config`。
- `links` 使用 `siteName`、`siteLink`、`description`、`avatar`。
- `archives` 使用首字母大写的 `Year`、`Posts`。
- 100% 原生 Go Pongo2 v6 语法，支持空上下文安全渲染。

## 响应式与触控适配

- 支持 `390×844` 竖屏移动端重排，关键可点击器物保持 `>= 44px` 触控热区。
- 蓝图索引与内页表单在移动端自动切换为舒适单列抽屉，正文 `>= 15px`，零水平溢出。
