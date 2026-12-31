# 宸熙星语 StarLang (`starlang`)

Gridea Pro（`jinja2` / Pongo2）个人博客主题。

- **上游仓库**：[https://github.com/chenxixingyu/chen-xi-star-language-halo](https://github.com/chenxixingyu/chen-xi-star-language-halo)
- **上游作者**：[宸熙星语](https://chenxixingyu.com)
- **开源许可**：GPL-3.0（完整原文见仓库内 `LICENSE`）
- **移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **布局原型**：暗色优先星光科技 Bento 杂志 + 非对称精选双栏 + 文档/作品集

## 说明

移植自 chenxixingyu/chen-xi-star-language-halo（GPL-3.0）。延续暗色优先（#090c16）星光科技氛围与紫青双色微光（#8b7cf6 / #45c8c0），同时提供高对比度浅色日间模式（#f6f7fc）。

## 特性

- 完整 13 个 Gridea Pro 模板（含 `about`、`guestbook`、`memos`、`links`）与 `header.html` / `comment.html`
- 中文阅读友好字体栈（`Noto Serif SC`/`Songti SC` + `Noto Sans SC`/`PingFang SC`）与舒适行高
- 细线内联 SVG 搜索、昼夜切换与移动端菜单图标（保留 `Cmd/Ctrl+K` 键盘监听与 `aria-label`，无可见快捷键徽章）
- 原生接入 Waline v3、Twikoo、Giscus 评论组件（`MutationObserver` 深浅色自动同步）

## 外部化数据文件

以下特殊页面示例数据已抽离为独立 JSON，按需替换即可：

- `assets/data/docs.json`
- `assets/data/changelog.json`
- `assets/data/portfolio.json`
