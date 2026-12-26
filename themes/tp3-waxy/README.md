# Waxy（Gridea Pro 源码级移植版）

本主题为开源 Typecho 主题 **[Waxy](https://github.com/dingzd1995/typecho-theme-waxy)** 的忠实源码级 **Gridea Pro**（`jinja2` / Pongo2）移植版本。

## 原作者与开源协议

- **原仓库**：https://github.com/dingzd1995/typecho-theme-waxy
- **原作者**：dingzd (Dingzd)
- **开源协议**：`MIT`（完整原文见 `LICENSE`）
- **移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)

## 源码还原亮点

- **真实参考源文件**：`css/waxy-main.css, header.php, index.php, post.php`
- **还原 CSS 变量与视觉 Token**：--waxy-primary: #f4645f, --waxy-primary-light: #FF837E, --waxy-bg: #ebebeb, --waxy-surface: #ffffff, --waxy-text: #454545, --waxy-heading: #303030, --waxy-border: #dcdcdc
- **完整 13 页模板**：`index`、`blog`、`post`、`archives`、`tags`、`tag`、`categories`、`category`、`links`、`memos`、`404`、`pages/about`、`pages/guestbook`
- **三套原生评论深度换肤**：内置 `templates/partials/comment.html`（大小写无关匹配 `commentSetting.commentPlatform|lower`），完整覆盖 **Waline v3**（`--waline-*` / `.wl-*`）、**Twikoo**（`#twikoo` / `.tk-*`）与 **Giscus**（`client.js` + `MutationObserver` 暗色同步）
- **清爽顶栏图标**：参考 `https://are.ink` 的极简内联 SVG 搜索、日夜切换与移动端三横菜单按钮，无可见 `⌘K`/`Ctrl+K` 徽章（保留快捷键监听与 `aria-label`/`title`）


[License verification and attribution](NOTICE.md) · [Original package license and notices](PORT-LICENSE.txt).
