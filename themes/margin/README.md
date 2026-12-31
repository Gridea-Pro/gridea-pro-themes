# 余白 · Margin (`margin`)

Gridea Pro（`jinja2` / Pongo2）个人博客主题。

- **上游仓库**：[https://github.com/lzcer/halo-theme-margin](https://github.com/lzcer/halo-theme-margin)
- **上游作者**：[lzcer](https://github.com/lzcer)
- **开源许可**：AGPL-3.0（完整原文见仓库内 `LICENSE`）
- **移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **布局原型**：居中单栏极简纸页阅读流 + 分类切换标签 + 多风格纸面

## 说明

移植自 lzcer/halo-theme-margin（AGPL-3.0）。忠实保留留白、纸页（#f8f5ee / #566447）、淡雅与像素四种阅读风格切换，零阴影细线排版，专注安静的中文长文阅读。

## 特性

- 完整 13 个 Gridea Pro 模板（含 `about`、`guestbook`、`memos`、`links`）与 `header.html` / `comment.html`
- 中文阅读友好字体栈（`Noto Serif SC`/`Songti SC` + `Noto Sans SC`/`PingFang SC`）与舒适行高
- 细线内联 SVG 搜索、昼夜切换与移动端菜单图标（保留 `Cmd/Ctrl+K` 键盘监听与 `aria-label`，无可见快捷键徽章）
- 原生接入 Waline v3、Twikoo、Giscus 评论组件（`MutationObserver` 深浅色自动同步）

## 外部化数据文件

以下特殊页面示例数据已抽离为独立 JSON，按需替换即可：

- `assets/data/docs.json`
