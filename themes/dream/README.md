# Dream 梦之城 (`dream`)

Gridea Pro（`jinja2` / Pongo2）个人博客主题。

- **上游仓库**：[https://github.com/nineya/halo-theme-dream2.0](https://github.com/nineya/halo-theme-dream2.0)
- **上游作者**：[nineya](https://blog.nineya.com)
- **开源许可**：MIT（完整原文见仓库内 `LICENSE`）
- **移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **布局原型**：三栏通透卡片门户（左个人栏 + 中轮播与文章流 + 右小组件栏）

## 说明

移植自 nineya/halo-theme-dream2.0（MIT）。保留清朗天青色（#50bfff）与通透半透明圆角白卡的三栏门户结构，夜览模式切换为柔和蓝灰（#282c34），精调中文阅读排版与评论框深浅配色。

## 特性

- 完整 13 个 Gridea Pro 模板（含 `about`、`guestbook`、`memos`、`links`）与 `header.html` / `comment.html`
- 中文阅读友好字体栈（`Noto Serif SC`/`Songti SC` + `Noto Sans SC`/`PingFang SC`）与舒适行高
- 细线内联 SVG 搜索、昼夜切换与移动端菜单图标（保留 `Cmd/Ctrl+K` 键盘监听与 `aria-label`，无可见快捷键徽章）
- 原生接入 Waline v3、Twikoo、Giscus 评论组件（`MutationObserver` 深浅色自动同步）

## 外部化数据文件

以下特殊页面示例数据已抽离为独立 JSON，按需替换即可：

- `assets/data/moments.json`
- `assets/data/photos.json`
