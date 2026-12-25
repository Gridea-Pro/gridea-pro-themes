# 雾语 Wuyu

![雾语 Wuyu 主题预览](./assets/media/preview.png)

北欧晨雾留白主题：悬浮胶囊导航、无边框柔光卡片与舒缓的呼吸间距。

## 设计语言

- **布局结构**：悬浮胶囊导航 + 居中引子 + 无边框圆角柔光卡片流
- **色彩体系**：晨雾浅灰 #f2f4f7 / 灰靛蓝 #4d5d75；深色暮湾 #13171e / 浅紫灰 #95a8c9
- **字体排印**：舒朗宋体标题 + 大圆角阴影层级 + 轻量无衬线正文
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
