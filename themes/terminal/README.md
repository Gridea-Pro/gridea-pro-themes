# Terminal

![Terminal 预览](assets/media/preview.png)

一款简洁、复古的 Terminal 风格个人博客主题：深色 logo 块 + 竖条纹页头、方形描边功能按钮（搜索 / 配色 / 外观 / 像素）、红框打字公告、accent 蓝虚线标题的文章列表、全站等宽字体。含原主题 12 套配色方案（day / night / niello / matrix / ink / paper / hopbush / pistachio / blue / vanilla / studio / blood）。

- **原主题**：[halo-theme-terminal](https://github.com/Erzbir/halo-theme-terminal)（Terminal-EZ），作者 Erzbir，MIT
- **最初出处**：Hugo 主题 [Terminal](https://github.com/panr/hugo-theme-terminal)，作者 panr，MIT（原 README 鸣谢）
- **移植**：由 Loria 移植到 Gridea Pro（Jinja2 / Pongo2），继续以 MIT 发布，保留原版权声明（见 `LICENSE`）
- **引擎**：`jinja2`

## 页面与组件

首页（红框公告 + 文章列表）、博客列表、文章（封面 / 红框目录 / 上一篇下一篇 / 相关文章 / 评论）、归档、瞬间（闪念 + 热力图 + 标签筛选）、标签 / 标签详情、分类 / 分类详情、链接（表格式友链行）、关于、404、作品特殊页。全局搜索基于 `/api/search.json`（Ctrl+K 或 `/` 唤起，Esc 关闭）；外观浅色 / 深色 / 跟随系统三态 + 配色方案下拉 + 像素风格开关，均记忆访客选择；评论接入 Gridea Pro 标准评论服务（Waline / Valine / Gitalk / Disqus / Giscus），未配置时不渲染空框。

## 特殊页：作品 Portfolio（`templates/pages/portfolio.html` → `/portfolio/`）

原主题的作品页依赖 Halo 后端项目数据，移植保留为自定义页面 + 可配置外部数据源：

- 在主题设置「特殊页 → 作品数据源」填一个外部 JSON 地址（需允许跨域 GET）。返回数组，或 `{"items": [...]}`。
- 每项字段：`title`（必填）、`summary`、`cover`（封面图 URL）、`url`（详情链接）、`repoUrl`、`demoUrl`、`platform`、`type`、`featured`（布尔）、`tags`（字符串数组）、`techStacks`（字符串数组），除 `title` 外都可选，缺失优雅隐藏。

```json
[
  {"title": "我的项目", "summary": "一句话介绍", "cover": "https://example.com/cover.png",
   "url": "/post/my-project/", "repoUrl": "https://github.com/you/repo",
   "demoUrl": "https://example.com", "platform": "GitHub", "type": "Open Source",
   "featured": true, "tags": ["demo"], "techStacks": ["Go", "TypeScript"]}
]
```

- 未配置数据源时默认显示带「示例」标注的示例数据（「作品示例数据」开关可关，关后显示空状态 `No projects found.`，与原主题一致）；不硬编码任何人的外部源。

## 配置

主题设置分组：页头（Logo 文字）、样式（默认外观）、首页（公告框开关 / 标题 / 内容 / 社交链接）、功能（搜索入口、闪念热力图）、文章页（目录、相关文章、作者寄语）、特殊页（作品数据源 / 示例开关）、页脚（版权所有者、ICP、附加信息）、基础（关于页正文）、高级（自定义 CSS / Head / Body HTML）。默认值即原主题默认长相（day 配色），零配置可用。

## 与原主题的差异

- **字体未打包**：原主题打包 JetBrains Mono / Hack / Fira Code / Fusion Pixel 像素字体（数 MB），移植版不随主题分发字体文件，改系统等宽字体栈（本机装有 JetBrains Mono 等会优先命中）；像素风格开关保留，但像素字体需自备——可在「自定义 CSS」里 `@font-face` 引入后以 `Fusion Pixel 12px Prop zh_hans` 命名即可生效。
- **公告框默认填充**：原主题未配置公告标题/内容时整块不显示；移植版默认以「Hello 站名!」+ 站点描述填充，可在设置里改文案或关掉。
- **搜索默认显示**：原主题搜索按钮依赖 Halo 搜索插件才出现；移植版基于 `/api/search.json` 默认显示，可关。
- **friends 页未移植**：原主题「朋友圈」文章流依赖 Halo 插件数据，无静态等价物；友链页（links）完整保留。
- **PJAX 未移植**：静态站整页加载已足够快，不引入 PJAX 的兼容风险。
- **补齐项**：博客列表、分类列表/详情、闪念热力图与标签筛选、相关文章、代码复制按钮、图片灯箱、回到顶部，为 Gridea Pro 侧补齐，均沿用原设计语言（等宽 / 方角 / 虚线 / accent 蓝）。
- **修复**：移动端导航网格加最小列宽防挤压溢出；配色菜单支持 Esc / 点击外部关闭与 `aria-expanded`；图片边框色随配色方案变量走，暗色下不再过亮。
