# Typecho Sagiri（Gridea Pro 主题）

> 移植自 shiyiya 可爱清新 Typecho 主题 Sagiri — 樱粉与晴空双色点缀、居中圆形头像页眉、轻盈半透卡片与柔美圆角。

## 主题致谢与来源

- **原 Typecho 主题**：[Sagiri](https://github.com/shiyiya/typecho-theme-sagiri)（GitHub ★ 276）
- **原作者**：shiyi (shiyiya)
- **原协议**：GPL-3.0（上游 README 对 HTML/CSS/JS/PHP 的明确声明；见 NOTICE.md）
- **原主题简介**：As lovely as sagiri. 风格轻盈软萌的 Typecho 二次元文艺博客主题，以柔和粉色系与居中头像卡片为标志。
- **Gridea Pro 移植与优化**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)

## 移植亮点

- **完整 13 页模板**：`index`、`blog`、`post`、`archives`、`tags`、`tag`、`categories`、`category`、`links`、`memos`、`404` 以及独立页面 `pages/about` 与 `pages/guestbook`。
- **深度定制评论样式**：内置 `templates/partials/comment.html`（大小写不敏感匹配 `commentSetting.commentPlatform`），完整支持 **Waline v3**（`@waline/client@v3` ESM + `--waline-*` / `.wl-*` 主题变量）、**Twikoo**（`twikoo@1` + `#twikoo` / `.tk-*` 样式）与 **Giscus**（`MutationObserver` 深浅色实时同步）。
- **清爽页眉图标与站内搜索**：内联 SVG 搜索、日夜切换与移动端三线菜单图标；无显式快捷键角标，支持 `Ctrl/⌘ + K` 与 `Esc` 快捷呼出 `/api/search.json` 全站检索。
- **双模式色彩系统**：原生支持浅色 / 深色模式切换并持久化到 `localStorage`，针对阅读对比度、行高、留白与移动端布局做了系统性提升。

## 安装与使用

1. 将 `typecho-sagiri` 目录放入 Gridea Pro 站点的 `themes/` 目录。
2. 在 Gridea Pro 主题设置中切换为 **Sagiri**（模板引擎：`jinja2` / Pongo2）。
3. 在评论设置中选择 `Waline`、`Twikoo` 或 `Giscus` 并填入对应参数，即可在文章页与留言板自动启用。

## 开源协议

本移植版保留原作者版权声明与原主题协议（**GPL-3.0**），详见同目录下的 `LICENSE`。


[授权核验与范围](NOTICE.md) · [原包署名及许可声明](PORT-LICENSE.txt)
