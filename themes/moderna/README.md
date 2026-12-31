# Moderna 现代刊 (`moderna`)

Gridea Pro（`jinja2` / Pongo2）个人博客主题。

- **上游仓库**：[https://github.com/liuchangfitcloud/theme-moderna](https://github.com/liuchangfitcloud/theme-moderna)
- **上游作者**：[shrChang.Liu](https://github.com/liuchangfitcloud)
- **开源许可**：MIT（完整原文见仓库内 `LICENSE`）
- **移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **布局原型**：深海青全幅英雄区 + 三栏特色条 + 右侧栏杂志博客

## 说明

移植自 liuchangfitcloud/theme-moderna（MIT）。保留标志性深海青（#1e4356）与钢青蓝（#68a4c4）配色、英雄头图与三栏主题聚焦卡片，并将博客主页整理为清爽的杂志双栏。

## 特性

- 完整 13 个 Gridea Pro 模板（含 `about`、`guestbook`、`memos`、`links`）与 `header.html` / `comment.html`
- 中文阅读友好字体栈（`Noto Serif SC`/`Songti SC` + `Noto Sans SC`/`PingFang SC`）与舒适行高
- 细线内联 SVG 搜索、昼夜切换与移动端菜单图标（保留 `Cmd/Ctrl+K` 键盘监听与 `aria-label`，无可见快捷键徽章）
- 原生接入 Waline v3、Twikoo、Giscus 评论组件（`MutationObserver` 深浅色自动同步）

## 外部化数据文件

以下特殊页面示例数据已抽离为独立 JSON，按需替换即可：

- `assets/data/docs.json`
- `assets/data/projects.json`
