# Aurora

![Aurora 预览](assets/media/preview.png)

极光渐变（青 → 紫 → 粉）的未来感个人博客主题：全幅横幅 + 白字站名顶栏、置顶大卡、标签页签、双列文章卡 + 侧栏、居中时间线归档/闪念、渐变友链牌与追番特殊页。

## 来源与授权

- 原主题：[Roozenlz/halo-theme-aurora](https://github.com/Roozenlz/halo-theme-aurora)（作者 Roozen，Halo 2.x 主题），MIT。
- 最初出处：[auroral-ui/hexo-theme-aurora](https://github.com/auroral-ui/hexo-theme-aurora)（Hexo 主题，auroral-ui / Benny Guo），MIT；Halo 版即移植自它。
- 本主题由 **Loria** 移植到 Gridea Pro（Jinja2 / Pongo2），继续以 **MIT** 发布，`LICENSE` 保留原作者版权声明。未打包原主题的字体、图片或构建产物；原作者的域名、统计与评论地址等硬编码已全部清除。

## 功能

- 页面齐全：首页 / 博客列表 / 文章 / 归档 / 闪念（含 53 周热力图，移动端月度条）/ 标签 / 分类 / 友链 / 关于 / 404。
- 特殊页：追番 `/bangumis/`（见下）。
- Dark / Light：跟随系统 / 浅色 / 深色三态切换，记住访客选择，首屏无闪烁。
- 全局搜索：基于 `/api/search.json`，顶栏按钮、`Ctrl+K`（macOS `⌘K`）或 `/` 唤起，`Esc` 关闭，焦点管理完整。
- 评论：接入 Gridea Pro 标准评论设置（Waline / Valine / Gitalk / Disqus / Giscus），在 Gridea Pro 后台配置即可，主题不硬编码任何服务地址；未配置时不显示评论区。
- 文章目录 + 阅读进度、上一篇/下一篇、推荐阅读、分页、图片灯箱、代码复制、回到顶部、随机友链、本地点赞记忆、Web Share 分享。
- 响应式（PC / 移动）、`prefers-reduced-motion`、焦点可见。

## 配置说明（主题设置）

| 配置项 | 说明 |
|---|---|
| 顶部横幅图 | 全幅横幅背景；留空显示极光渐变横幅 |
| 站名副标题 | 站名下方英文大写小字；留空用站点描述 |
| 头像 | 留空用站点头像；顶栏与侧栏共用 |
| 社交链接 | 图标/名称/链接数组，显示在侧栏资料卡与页脚；RSS 始终显示 |
| 默认配色 | 跟随系统 / 浅色 / 深色；访客手动切换后以访客选择为准 |
| 归档标题 / 友链标题 / 友链介绍词 | 对应页面文案 |
| 关于页正文 | 支持 HTML；留空显示默认文案 |
| 显示搜索 / 文章目录 / 闪念热力图 | 功能开关 |
| 追番外部数据源 / 追番示例数据 / 追番介绍词 | 见下 |
| 页脚文案 / ICP 备案号 / 自定义 CSS | 页脚与高级项 |

零配置即可使用：默认即原主题长相（极光渐变横幅 + 跟随系统配色 + 追番示例数据）。

## 追番特殊页（/bangumis/）外部源接法

原 Halo 主题的追番页依赖 Halo 番剧插件数据；Gridea Pro 无此数据源，本主题改为**外部 JSON 源**：

1. 准备一个可公开访问的 JSON 文件（自己的静态托管、Gist raw、对象存储等均可），结构为数组（或 `{ "items": [...] }`）：

```json
[
  {
    "title": "番剧名",
    "cover": "https://example.com/cover.jpg",
    "status": "watching",
    "progress": 8,
    "total": 12,
    "note": "一句话短评",
    "url": "https://example.com/detail"
  }
]
```

字段：`title` 必填；`status` 取 `wish`（想看）/ `watching`（在看）/ `done`（看过），也接受中文「想看/在看/看过」；`cover`（或 `image`）、`progress`/`total`（进度条）、`note`（或 `description`）、`url` 均可选。无封面时显示极光渐变占位。

2. 在主题设置「追番外部数据源」填入该 JSON 的 URL。页面提供全部/在看/想看/看过筛选。
3. 不填外部源时：开启「追番示例数据」（默认开）显示示例条目；关掉则显示空状态。外部源加载失败时页面给出明确提示，不留空白。

## 与原主题的差异

- 数据层换为 Gridea Pro 引擎变量（菜单/标签/分类/友链/闪念/评论）；点赞为访客本地记忆，无后端计数；分享走 Web Share / 复制链接。
- 追番改为外部 JSON 源（见上），不硬编码原作者数据源。
- 新增：全局搜索、闪念热力图、分类页、关于页、404；暗色补齐跟随系统 + 记忆三态。
- 修复：移动端顶栏头像与操作按钮重叠；闪念热力图对齐与时间线年份节点错位；社交链接模板过滤器写法导致的渲染失败；追番示例开关默认值未生效。
- 视觉按原主题复刻（横幅、置顶大卡、标签页签、双列卡 + 侧栏、居中时间线、渐变友链牌），写法现代化：CSS 变量、原生 `<dialog>`、只动 transform/opacity 的动效。

## 结构

```
aurora/
├── config.json            # 主题声明与 customConfig
├── LICENSE                # MIT（保留原版权）
├── README.md
├── assets/
│   ├── media/preview.png  # 1200×800 预览
│   ├── scripts/main.js    # 配色/菜单/搜索/热力图/目录/灯箱/追番
│   └── styles/main.css
└── templates/
    ├── base.html          # 骨架（横幅/顶栏/页脚/搜索/灯箱）
    ├── index.html  blog.html  post.html  archives.html  memos.html
    ├── tags.html  tag.html  categories.html  category.html
    ├── links.html  404.html
    ├── pages/about.html   pages/bangumis.html（追番特殊页）
    └── partials/          # head/header/footer/aside/post-card/pagination/
                           # heatmap/comments/search-modal/social
```
