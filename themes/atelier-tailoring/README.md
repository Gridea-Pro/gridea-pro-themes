# `atelier`（《裁剪台》）

主题目录为 `atelier-tailoring`。

> 行业零骨架旗舰 Gridea Pro（`jinja2` / Pongo2 v6）主题 **#4 / 30** — 面向服装设计师、裁缝与独立手作人。<br>
> 作者：陈知予 (Chloe) · https://chloe-card.vercel.app/

## 设计概念

首页打开是一张完整的 `100vw × 100vh` 俯视原色燕麦亚麻裁剪台——没有顶部导航栏、没有页脚、没有矩形文章卡片、没有可见菜单文字，也没有任何首屏说明浮层。

全部界面由 `js/atelier-table.js` 纯原生 **Canvas 2D 程序化 PBR 材质引擎**实时绘制（零外部 CDN、零图片依赖），呈现经纬亚麻布纹、半透明牛皮/硫酸纸版片、红色与象牙白珠针投影、拉丝黄铜裁缝剪、木质曲线打版尺、彩色真丝线轴、折布色卡与晨光天窗柔影。

### 桌面物件 → 路由映射

| 台面物件 | 对应页面 | 交互 |
| :--- | :--- | :--- |
| 别在主布面上的半透明版片 | `/post/<slug>/` | 悬停微掀纸角并浮出精致标题签 |
| 左侧按年份叠放的折布布匹色卡 | `/archives/` | 悬停显现年份与篇数标签 |
| 针插旁的小号随记吊牌 | `/memos/` | 点击进入随记钉板 |
| 彩色真丝线轴 | `/tags/` | 对应标签线轴库 |
| 牛皮版夹挂耳（领 / 袖 / 襟 / 褶） | `/categories/` | 对应分类目录 |
| 侧边织唛 / 水洗标条 | `/links/` | 对应友链织唛集 |
| 黄铜工坊铭牌 | `/about/` | 对应关于页 |
| 摊开的客户量体记录单 | `/guestbook/` | 对应留言板 |
| 右下角极小红头珠针（或 `M` / `Space`） | 蓝图索引层 | 展开中文打版蓝图与直达链接 |

## 完整 13 页面覆盖

全部 12 个内页与首页共享同一套燕麦亚麻、硫酸打版纸、朱红手缝虚线与黄铜铭牌视觉体系，仅保留极简角落功能图标：

- `index.html` — 俯视裁剪台（零骨架）
- `blog.html` — 版片总目
- `post.html` — 单篇打版笔记（右侧附纵向厘米/缝份软尺滚动进度条）
- `archives.html` — 折布账本（兼容 `ArchiveYearView.Year` / `Posts`）
- `memos.html` — 针插随记
- `tags.html` / `tag.html` — 真丝线轴库
- `categories.html` / `category.html` — 版夹挂耳分类
- `links.html` — 织唛友链（兼容 `siteName` / `siteLink` / `description` / `avatar`）
- `pages/about.html` — 黄铜铭牌关于页
- `pages/guestbook.html` — 客户量体留言单
- `404.html` — `OFF-GRAIN · 404`（斜丝缕错位提示）

## 评论系统

内置 `templates/partials/comment.html`，在 `post.html` 与 `pages/guestbook.html` 上支持：

- **Waline v3**（`serverURLs`）
- **Twikoo**（`envId`）
- **Giscus**（`repo` / `repoId` / `category` / `categoryId`）

均使用 `|escapejs` 安全注入，配合 `MutationObserver` 自动同步晨光浅色 / 夜灯深色模式。

## Gridea Pro 1.4.0 兼容性

- 所有静态资源路径已去除 `/assets/` 前缀，统一使用 `/css/...`、`/js/...`、`/styles/...`、`/media/...`
- 顶层上下文仅使用 `site`、`config`、`theme_config`
- 100% 原生 Go `github.com/flosch/pongo2/v6` 语法，零 Jinja2 私有语法
- `config.json` 同时声明 `"engine": "jinja2"` 与 `"templateEngine": "jinja2"`
