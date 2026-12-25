# Facile (`typecho-facile`)

> Gridea Pro (`jinja2` / Pongo2) 主题移植版 · Typecho Batch 2

## 原作信息与致谢

- **原 Typecho 主题**：Facile
- **原作者**：changbin1997
- **原仓库**：<https://github.com/changbin1997/Facile>
- **原协议**：MIT
- **Gridea Pro 移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)

## 保留特色与体验优化

- **保留特色**：经典主栏+右侧信息栏双列结构、文章元数据行、分类与标签聚合卡片。
- **UX 与工程修复**：优化移动端侧边栏堆叠顺序、统一搜索与主题切换无障碍语义、修复暗色代码高亮对比。
- **完整 13 页模板**：`index.html`、`blog.html`、`post.html`、`archives.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`memos.html`、`404.html`、独立 `pages/about.html` 与 `pages/guestbook.html`。
- **深度定制评论区**：在 `post.html` 与 `pages/guestbook.html` 集成 `templates/partials/comment.html`，使用大小写不敏感的 `commentSetting.commentPlatform|lower` 支持：
  - **Waline v3**（`@waline/client@v3` ESM + 全量 `--waline-*` 变量与 `.wl-*` 样式覆写）
  - **Twikoo**（`twikoo@1/dist/twikoo.all.min.js` + `#twikoo` / `.tk-*` 样式覆写）
  - **Giscus**（`https://giscus.app/client.js` + `MutationObserver` 明暗同步，匹配内置主题 `light` / `dark`）
- **顶部交互图标**：参考 `https://are.ink` 使用纯内联 SVG 搜索、日夜切换与三线菜单图标（无可见 `⌘K` / `Ctrl+K` 徽章，保留快捷键监听与无障碍 `aria-label`/`title`）。

## 启用方式

将本目录放入 Gridea Pro 主题目录，在客户端「主题」中选择 **Facile**，按需配置主色调、头像、简介、友链与评论参数即可。


[授权核验与范围](NOTICE.md) · [原包署名及许可声明](PORT-LICENSE.txt)
