# 羊皮卷 · Vellum

![羊皮卷 · Vellum 主题预览](./assets/media/preview.png)

Antique book-leaf layout with generous inner margins, deckle-style hairline frame, and warm cream/sepia typography.

## 设计语言

- **布局结构**：古籍单页纸笺布局，双层细线装裱边框与充足内边距，文章首字下沉。
- **色彩体系**：暖奶油羊皮底（#f4eee2）、温润纸页（#fcf8ef）与赭石棕褐墨色（#8b5e34）。
- **字体排印**：Noto Serif CJK SC 衬线主标题与正文，辅以等宽书眉页码。
- **模板引擎**：Jinja2 (Pongo2)

## 包含页面与功能

### 标准页面
- 首页（`index.html`）— 文章列表、分页、推荐阅读与站内搜索入口
- 博客列表（`blog.html`）— 全量文章索引与分页
- 文章详情（`post.html`）— 阅读进度条、字数/阅读时长、目录、分类标签、上下篇、相关文章与评论区（完整接入 Giscus / Waline / Twikoo 客户端初始化与深色模式同步）
- 时间归档（`archives.html`）— 按年份分组的文章时间线
- 标签总览 / 单个标签（`tags.html` / `tag.html`）
- 分类总览 / 单个分类（`categories.html` / `category.html`）
- 友情链接（`links.html`）
- 闪念（`memos.html`）
- 404 页面（`404.html`）

### 独立页面与增强
- 关于页（`pages/about.html` → `/about/`）
- 留言簿（`pages/guestbook.html` → `/guestbook/`，已内置评论组件）
- 浅色 / 深色双配色切换（记住用户偏好并支持跟随系统，同步 Giscus 与 Waline 主题）
- 客户端站内搜索（`⌘K` / `Ctrl+K`，读取 `/api/search.json`）
- RSS 订阅链接（`feedEnabled` 开启时自动输出）
- 响应式移动端布局

## 作者与授权

- 作者：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- 授权：[MIT License](./LICENSE)
