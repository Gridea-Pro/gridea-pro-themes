# MaterialYour 材质 (`materialyour`)

Gridea Pro（`jinja2` / Pongo2）个人博客主题。

- **上游仓库**：[https://github.com/daifiyum/halo-theme-MaterialYour](https://github.com/daifiyum/halo-theme-MaterialYour)
- **上游作者**：[daiyum / dnxrzl](https://github.com/daifiyum)
- **开源许可**：MIT（完整原文见仓库内 `LICENSE`）
- **移植作者**：[陈知予 (Chloe)](https://chloe-card.vercel.app/)
- **布局原型**：Material 顶栏 + 左侧抽屉导航 + 浮层卡片双栏流

## 说明

移植自 daifiyum/halo-theme-MaterialYour（MIT）。延续 Material 浮层阴影卡片、柔和雾灰底色（hsl(219, 23%, 97%)）、左侧固定抽屉与圆角药丸分类，暗色采用 #212121/#373737 层次。

## 特性

- 完整 13 个 Gridea Pro 模板（含 `about`、`guestbook`、`memos`、`links`）与 `header.html` / `comment.html`
- 中文阅读友好字体栈（`Noto Serif SC`/`Songti SC` + `Noto Sans SC`/`PingFang SC`）与舒适行高
- 细线内联 SVG 搜索、昼夜切换与移动端菜单图标（保留 `Cmd/Ctrl+K` 键盘监听与 `aria-label`，无可见快捷键徽章）
- 原生接入 Waline v3、Twikoo、Giscus 评论组件（`MutationObserver` 深浅色自动同步）

## 外部化数据文件

以下特殊页面示例数据已抽离为独立 JSON，按需替换即可：

- `assets/data/photos.json`
- `assets/data/docs.json`
