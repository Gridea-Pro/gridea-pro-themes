# 亚麻 · Linen

![亚麻 · Linen 主题预览](./assets/media/preview.png)

温润的亚麻编织纹理，居中留白页眉与克制的虚线分隔，淡梅紫点缀亚麻底色，适合安静缓慢的随笔阅读。

## 设计语言

- **布局结构**：居中宽裕页眉配圆形首字印记，全站以细密虚线分隔居中单栏文章列表，营造手工织纸般的呼吸感。
- **色彩体系**：浅色亚麻米白 `#f6f2eb` 与淡梅紫 `#7e5266`；深色为烟紫炭黑 `#181416` 与柔雾藕粉 `#c99ab0`。
- **字体排印**：衬线标题配宽松行高（1.92）无衬线正文，低对比度日期与字距拉开的导读。
- **模板引擎**：Jinja2 (Pongo2)

## 包含页面与功能

### 标准页面
- 首页（`index.html`）— 文章列表、分页、推荐阅读与站内搜索入口
- 博客列表（`blog.html`）— 全量文章索引与分页
- 文章详情（`post.html`）— 阅读进度条、字数/阅读时长、目录、分类标签、上下篇、相关文章与评论区
- 时间归档（`archives.html`）— 按年份分组的文章时间线
- 标签总览 / 单个标签（`tags.html` / `tag.html`）
- 分类总览 / 单个分类（`categories.html` / `category.html`）
- 友情链接（`links.html`）
- 闪念（`memos.html`）
- 404 页面（`404.html`）

### 独立页面与增强
- 关于页（`pages/about.html` → `/about/`）
- 留言簿（`pages/guestbook.html` → `/guestbook/`）
- 浅色 / 深色双配色切换（记住用户偏好并支持跟随系统）
- 客户端站内搜索（`⌘K` / `Ctrl+K`，读取 `/api/search.json`）
- RSS 订阅链接（`feedEnabled` 开启时自动输出）
- 响应式移动端布局

## 作者与授权

- 作者：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- 授权：[MIT License](./LICENSE)
