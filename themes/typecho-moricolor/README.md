# Moricolor (`typecho-moricolor`)

> Gridea Pro (`jinja2` / Pongo2) 主题移植版 · Typecho Batch 2

## 原作信息与致谢

- **原 Typecho 主题**：Moricolor — 森之色
- **原作者**：txperl
- **原仓库**：<https://github.com/txperl/Moricolor-for-Typecho>
- **原协议**：原始源码 README 限制商业使用；独立 Gridea Pro 实现 MIT（见 NOTICE.md）
- **Gridea Pro 移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)

## 保留特色与体验优化

- **保留特色**：“森之色”青苔雾白配色、左侧垂直日期边栏排版、温润衬线标题与轻边框卡片。
- **UX 与工程修复**：修复窄屏日期栏对齐错位、完善暗色模式墨绿可读性与无障碍图标语义。
- **完整 13 页模板**：`index.html`、`blog.html`、`post.html`、`archives.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`memos.html`、`404.html`、独立 `pages/about.html` 与 `pages/guestbook.html`。
- **深度定制评论区**：在 `post.html` 与 `pages/guestbook.html` 集成 `templates/partials/comment.html`，使用大小写不敏感的 `commentSetting.commentPlatform|lower` 支持：
  - **Waline v3**（`@waline/client@v3` ESM + 全量 `--waline-*` 变量与 `.wl-*` 样式覆写）
  - **Twikoo**（`twikoo@1/dist/twikoo.all.min.js` + `#twikoo` / `.tk-*` 样式覆写）
  - **Giscus**（`https://giscus.app/client.js` + `MutationObserver` 明暗同步，匹配内置主题 `noborder_light` / `noborder_dark`）
- **顶部交互图标**：参考 `https://are.ink` 使用纯内联 SVG 搜索、日夜切换与三线菜单图标（无可见 `⌘K` / `Ctrl+K` 徽章，保留快捷键监听与无障碍 `aria-label`/`title`）。

## 启用方式

将本目录放入 Gridea Pro 主题目录，在客户端「主题」中选择 **Moricolor**，按需配置主色调、头像、简介、友链与评论参数即可。


[授权核验与范围](NOTICE.md) · [原包署名及许可声明](PORT-LICENSE.txt)
