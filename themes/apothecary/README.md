# apothecary（《闻香柜》）

专为调香师、药剂师与精油从业者打造的零骨架 **Three.js 3D** 旗舰 Gridea Pro (`jinja2` / Pongo2 v6) 主题。

## 特色

- **首页零骨架 (`index.html`)**：无导航栏、无页脚、无矩形文章卡片、无常驻菜单文字、无首次加载说明弹窗。整个 `100vw × 100vh` 视口即是一座静谧的胡桃木阶梯闻香柜，搭载本地打包的 `Three.js` UMD（零外部 CDN），含程序化 Canvas PBR 纹理（胡桃木纹、琥珀/钴蓝/祖母绿玻璃滴管瓶、拉丝黄铜天平与滴管、象牙闻香纸）。
- **物件即导航**：
  - 琥珀/钴蓝/祖母绿滴管瓶与扇形闻香纸（`闻香纸`） -> 文章 (`/post/<slug>/`)，悬停轻推闻香纸并浮现纸质标题签
  - 下层带黄铜拉手的胡桃木药抽屉 -> 归档 (`/archives/`)
  - 前景托盘软木塞试香小瓶 -> 随记 (`/memos/`)
  - 香调金字塔蜡封挂签（前调 / 中调 / 后调） -> 标签 (`/tags/`) 与分类 (`/categories/`)
  - 左侧瓷质研钵与邻柜调合瓶 -> 友链 (`/links/`)
  - 雕刻黄铜配方铭牌 -> 关于 (`/about/`)
  - 翻开的皮革调香笔记与黄铜钢笔 -> 留言板 (`/guestbook/`)
  - 右下角微弱琥珀滴点（或按 `M` / `Space`） -> 展开中文「配方蓝图」全局索引浮层
- **WebGL 优雅降级**：若浏览器不支持 WebGL，自动切换为高清静态闻香柜场景与可点击热点。
- **12 个统一内页**：全部浸入胡桃木 / 琥珀玻璃 / 象牙闻香纸 / 黄铜材质世界，仅保留极克制的四角工具图标（搜索、昼夜切换、蓝图索引）。文章页配备纵向「挥发时间标尺」（前调 -> 中调 -> 后调），随阅读滚动实时推进。
- **深度定制评论系统**：`post.html` 与 `pages/guestbook.html` 内置 Waline v3、Twikoo、Giscus 完整客户端初始化与昼夜自动同步。

## Gridea Pro 1.4.0 兼容性

- 所有静态资源均已去除 `/assets/` 前缀，统一使用 `/css/...`、`/js/...`、`/media/...`、`/data/...`。
- 严格遵循 Go `github.com/flosch/pongo2/v6` 原生语法（无 Jinja2 三元表达式、`is defined`、`{% set %}`、`loop.*`）。
- 顶层上下文仅引用 `site`、`config`、`theme_config`。
- `links` 字段使用 `siteName`、`siteLink`、`description`、`avatar`。
- `archives` 字段使用首字母大写 `Year` 与 `Posts`。

## 目录结构

```text
apothecary/
├── config.json
├── LICENSE
├── README.md
├── assets/
│   ├── css/apothecary.css
│   ├── data/scent-notes.json
│   ├── js/
│   │   ├── apothecary-app.js
│   │   ├── apothecary-scene.js
│   │   └── vendor/three.min.js
│   └── media/preview.png
└── templates/
    ├── index.html
    ├── blog.html
    ├── post.html
    ├── archives.html
    ├── memos.html
    ├── tags.html
    ├── tag.html
    ├── categories.html
    ├── category.html
    ├── links.html
    ├── 404.html
    ├── pages/
    │   ├── about.html
    │   └── guestbook.html
    └── partials/
        ├── header.html
        ├── footer.html
        ├── blueprint.html
        └── comment.html
```

## 作者

**陈知予 (Chloe)** — [chloe-card.vercel.app](https://chloe-card.vercel.app/)
