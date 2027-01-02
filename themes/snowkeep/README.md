# 雪笺（Snowkeep）

一款温润宣纸底色、朱砂点缀、双线报头与左侧吸顶元信息轨结构的 **Gridea Pro 1.4.0**（Go `pongo2/v6` / `jinja2` 引擎）中文独立博客主题。

- **作者**：程念（Vivian）
- **标识（Slug）**：`snowkeep`
- **模板引擎**：`jinja2`（Go `github.com/flosch/pongo2/v6`）
- **实现说明**：视觉轮廓、双线报头、暖纸明暗配色体系、字号间距节奏与左侧吸顶导轨布局**风格参考自目标站点 `blog.luckyits.com`（洁净室原创实现）**。因未检索到目标站点主题的开源代码许可证，本主题全部 HTML / CSS / JS 均从零原创编写，未复制原站文章、图片、个人签名或私有代码。

## 核心特色

- **宣纸与朱砂美学**：浅色采用暖宣纸底色（`#f8f5ee`）与朱砂印泥色（`#a3392b`）、松烟青（`#2f5a52`）及赭石（`#8a6420`）；暗色平滑过渡至墨炭暖灰（`#171614`）与陶红（`#e07f6b`），并内置轻量 SVG 纸纹肌理与角落微光晕。
- **纯本地中文排版栈**：零外部 CDN，默认使用系统人文无衬线、衬线（宋体/思源宋体/Charter）与楷体（站内题记与引用）组合，正文行高 `1.9`，禁用 `text-wrap: balance` 避免中文标题过早断行。
- **完整 13 个必需模板**：`index.html`、`blog.html`、`post.html`、`archives.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`memos.html`、`404.html`、`pages/about.html`、`pages/guestbook.html` 以及 `partials/header.html`、`partials/comment.html`。
- **桌面三栏阅读体验**：内页统一采用左侧吸顶导轨（`13rem`）+ 舒适正文栏（`40rem`），文章详情页自动增加右侧吸顶目录栏（`11rem`）。
- **无干扰交互细节**：
  - 原生 `<dialog>` 全站即时检索（默认隐藏，支持 `Cmd/Ctrl + K` 快捷键，界面不放置可见 `<kbd>` 角标）；
  - 顶部精致内联 SVG 搜索、明暗切换与移动端抽屉菜单图标；
  - `MutationObserver` 自动同步深色模式至评论组件。
- **深度主题化评论系统**：支持 **Waline v3**、**Twikoo**、**Giscus**（大小写不敏感匹配 `commentSetting.commentPlatform|lower`），严格嵌套在文章与留言板主容器内、与正文等宽对齐。

## 目录结构

```text
snowkeep/
├── config.json
├── README.md
├── LICENSE
├── assets/
│   ├── styles/main.css
│   ├── js/main.js
│   ├── data/showcase.json
│   └── media/preview.png
└── templates/
    ├── partials/
    │   ├── header.html
    │   └── comment.html
    ├── index.html
    ├── blog.html
    ├── post.html
    ├── archives.html
    ├── tags.html
    ├── tag.html
    ├── categories.html
    ├── category.html
    ├── links.html
    ├── memos.html
    ├── 404.html
    └── pages/
        ├── about.html
        └── guestbook.html
```

## 自定义扩展数据

`assets/data/showcase.json` 存放了可选的站内推荐与书单示例数据（无硬编码私人数据），你可以按需替换为自己的 JSON 内容。

## Gridea Pro 1.4.0 兼容性说明

- 全部静态资源均使用 Gridea Pro 运行时映射后的根相对路径（`/styles/main.css`、`/js/main.js`、`/media/...`），避免 `/assets/` 前缀导致的 404。
- 友链模板兼容 `siteName` / `siteLink` / `description` / `avatar` 字段。
- 归档模板兼容 `archives` 的大写字段 `Year` 与 `Posts`。
- 上下文变量严格遵循 `site`、`config`、`theme_config`。
