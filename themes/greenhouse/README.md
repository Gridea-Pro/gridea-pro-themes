# 温室 Greenhouse

面向植物学者、园艺师与景观设计师打造的零骨架沉浸式 **Gridea Pro**（`jinja2` / Pongo2 v6）旗舰主题（行业主题 #17 / 30）。

- **作者**：陈知予 (Chloe) · https://chloe-card.vercel.app/
- **引擎**：`jinja2`（严格兼容 Gridea Pro `1.4.0` 与 Go `pongo2/v6`）
- **许可证**：MIT License
- **外部依赖**：零外部 CDN，全部纹理与交互均由本地 Canvas 2D PBR 风格程序化引擎绘制

## 设计特色

### 首页：零骨架花房雪松栽种台
`index.html` 不设任何传统导航栏、页脚、矩形文章卡片、可见菜单文字或首屏说明遮罩。打开即见一张 `100vw × 100vh` 俯视雪松木拼板花房操作台，附带缓慢漂移的玻璃屋顶树影光斑与四角水汽凝露：

| 桌面物件 | 对应页面 | 交互说明 |
| --- | --- | --- |
| 沾土牛皮纸种子袋 / 锌牌标签 | `/post/<slug>/` | 悬停抬升并浮现植物学名/文章标题胶囊 |
| 按年份堆叠的红陶花盆沿 | `/archives/` | 点击进入年份栽植归档 |
| 图钉固定的浇水日程纸条 | `/memos/` | 点击进入随记 / 观察手记 |
| 植物分区木牌（蕨类 / 多肉 / 草本 / 木本） | `/tags/`、`/categories/` | 点击浏览分类与标签 |
| 邻近苗圃种子交换邮戳 | `/links/` | 点击进入友情链接 |
| 镌刻编号的黄铜温室铭牌 | `/about/` | 点击进入关于页 |
| 摊开微潮的花期记录簿 | `/guestbook/` | 点击进入留言板 |
| 右下角哑光红陶/嫩叶小圆点（或按 `M` / `Space`） | 温室平面蓝图 | 展开中文玻璃花房平面导览抽屉 |

### 12 张统一质感的内页
`blog.html`、`post.html`（含右侧纵向「株高 / 季节」阅读进度标尺）、`archives.html`、`memos.html`、`tags.html`、`tag.html`、`categories.html`、`category.html`、`links.html`、`pages/about.html`、`pages/guestbook.html`、`404.html`（`DORMANT · 404`）。

全部内页仅在顶角保留克制的无文字微按钮（搜索、昼夜温室切换、蓝图菜单），不显示任何 `⌘K` 或 `<kbd>` 键帽徽章；仍完整支持 `Cmd/Ctrl + K` 快捷搜索与 `M` / `Space` 打开蓝图导览。

### 原生评论支持
`templates/partials/comment.html` 支持 **Waline v3**、**Twikoo** 与 **Giscus**，并内置晨光（浅色）/ 暮雾（深色）双模式样式与 `MutationObserver` 自动主题同步。

### 移动端与触控适配
针对 `≤ 768px` 与 `390×844` 竖屏重排了 Canvas 物件网格与命中热区（最小 `≥ 44px`），所有页面正文 `≥ 15px`，零横向溢出。

## 目录结构

```text
greenhouse/
├── config.json
├── LICENSE
├── README.md
├── assets/
│   ├── css/greenhouse.css
│   ├── js/greenhouse-bench.js
│   ├── js/greenhouse-ui.js
│   ├── data/zones.json
│   └── media/preview.png
└── templates/
    ├── partials/
    │   ├── header.html
    │   ├── footer.html
    │   ├── blueprint.html
    │   └── comment.html
    ├── pages/
    │   ├── about.html
    │   └── guestbook.html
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
    └── 404.html
```

## 安装与使用

1. 将本主题目录放入 Gridea Pro 的主题文件夹中。
2. 在 Gridea Pro 设置中选择主题 **温室 Greenhouse**。
3. 可在「主题自定义配置」中调整温室铜牌编号、植物分区标签、默认光照氛围、树影动画与文章阅读标尺。
4. 如需自定义植物分区说明，可编辑 `assets/data/zones.json`。
