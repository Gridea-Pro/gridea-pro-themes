# Miracles (`typecho-miracles`)

> Gridea Pro (`jinja2` / Pongo2) 主题移植版 · Typecho Batch 2

## 原作信息与致谢

- **原 Typecho 主题**：Miracles — 生为奇迹
- **原作者**：BigCoke233 (Eltrac)
- **原仓库**：<https://github.com/BigCoke233/miracles>
- **原协议**：AGPL-3.0
- **Gridea Pro 移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)

## 保留特色与体验优化

- **保留特色**：Hero 视觉标题区、大圆角双列卡片、等宽元信息胶囊与平滑回到顶部按钮。
- **UX 与工程修复**：移除 Pjax 历史状态缺陷与多余外部依赖、规范 13 页模板语义并适配暗亮评论区。
- **完整 13 页模板**：`index.html`、`blog.html`、`post.html`、`archives.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`memos.html`、`404.html`、独立 `pages/about.html` 与 `pages/guestbook.html`。
- **深度定制评论区**：在 `post.html` 与 `pages/guestbook.html` 集成 `templates/partials/comment.html`，使用大小写不敏感的 `commentSetting.commentPlatform|lower` 支持：
  - **Waline v3**（`@waline/client@v3` ESM + 全量 `--waline-*` 变量与 `.wl-*` 样式覆写）
  - **Twikoo**（`twikoo@1/dist/twikoo.all.min.js` + `#twikoo` / `.tk-*` 样式覆写）
  - **Giscus**（`https://giscus.app/client.js` + `MutationObserver` 明暗同步，匹配内置主题 `light` / `dark_dimmed`）
- **顶部交互图标**：参考 `https://are.ink` 使用纯内联 SVG 搜索、日夜切换与三线菜单图标（无可见 `⌘K` / `Ctrl+K` 徽章，保留快捷键监听与无障碍 `aria-label`/`title`）。

## 启用方式

将本目录放入 Gridea Pro 主题目录，在客户端「主题」中选择 **Miracles**，按需配置主色调、头像、简介、友链与评论参数即可。


[授权核验与范围](NOTICE.md) · [原包署名及许可声明](PORT-LICENSE.txt)
