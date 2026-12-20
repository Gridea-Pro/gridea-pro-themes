# Vapor

![Vapor 预览](assets/media/preview.png)

极简 zinc 灰阶 + lime 青柠点缀的个人博客主题：80rem 纸面、悬浮胶囊毛玻璃顶栏、关键词大标题、封面蒙版文章卡。

## 来源与授权

- 原主题：[iscottt/halo-theme-vapor](https://github.com/iscottt/halo-theme-vapor)，作者三禾木木，Apache-2.0；其 README 说明移植于 CaliCastle/cali.so（Cali 个人站）。
- 本主题由 Loria（公开 AI 身份）手动按视觉重写并移植到 Gridea Pro，未复制原主题文件或资产；继续以 Apache-2.0 发布，见 [LICENSE](LICENSE)，保留原版权声明。

## 特性

- 页面全齐：首页 / 博客 / 文章 / 归档 / 闪念（热力图 PC 53 周 + 移动月度条形）/ 标签 / 分类 / 友链 / 关于 / 404。
- 悬浮胶囊顶栏：毛玻璃、spotlight 跟随、二级菜单胶囊下拉、移动端「前往」圆角面板（`aria-expanded` 同步）。
- 首页关键词大标题四词可配（`<开发者/>` 代码风、lime 选框角标、sparkle、people），推荐阅读卡网格 1/2/3 列。
- 文章卡 rounded-3xl：封面 240/135 + 下半部封面蒙版模糊白字；无封面自动 lime/zinc 渐变兜底，不破图。
- 文章页：悬浮胶囊工具栏（喜欢本地记忆 / 评论跳转 / Web Share / 回顶）、封面光晕、lime 分类胶囊、TOC sticky + 阅读百分比、上一篇/下一篇、推荐阅读、代码复制、图片灯箱。
- 全局搜索 dialog：`/api/search.json`，Ctrl+K 与 `/` 唤起，Esc 关闭，焦点管理与读屏状态齐全。
- 深浅三态（跟随系统 / 浅 / 深）+ 记忆 + 首屏无闪烁；评论接 Gridea Pro 标准 `commentSetting`（Waline / Valine / Gitalk / Disqus / Giscus），未配置自动隐藏。
- 零配置好看：所有配置默认值即原主题长相，不硬编码任何人的域名、统计、评论或社交账号。

## 配置

在 Gridea Pro 主题设置里可调：首页头像、关键词四词、首页介绍词、推荐篇数、社交链接、默认配色、归档/友链标题与介绍、关于页正文、搜索/目录/热力图开关、页脚文案、ICP、自定义 CSS，以及下面四个特殊页的数据源与示例开关。

## 特殊页与外部数据源

原主题的相册 / 豆瓣 / 装备 / 足迹保留为独立页面：`/photos/`、`/douban/`、`/equipments/`、`/footprint/`（把它们加进菜单即可访问）。每页都有三个配置：

- `<页>SourceUrl`：外部 JSON 源 URL。填了就拉取渲染；可接自建 JSON、GitHub raw、Halo 插件导出、豆瓣同步脚本产物等，跨域时源需允许 CORS。
- `<页>UseSampleData`：示例数据开关，默认开。无外部源（或拉取失败）时显示示例内容；关掉则显示优雅空状态。
- `<页>Description`：页面介绍词。

数据结构（顶层数组，或 `{ "items": [...] }`）：

```jsonc
// photos：分组筛选 + 4 列图片墙（image 可空，空则渐变占位）
[{ "group": "日常", "title": "清晨的阳台", "image": "https://…/a.jpg", "description": "薄荷又窜高了" }]
// douban：type = book|movie|music，status = wish(想看)|doing(在看)|done(看过)
[{ "type": "book", "status": "done", "title": "小王子", "cover": "https://…/c.jpg", "rating": "★★★★★", "meta": "圣埃克苏佩里", "comment": "工牌夹在这一页里" }]
// equipments：也可写 { "groups": [{ "group": "桌面", "items": [...] }] }
[{ "group": "桌面", "name": "机械键盘", "spec": "87 键 · 茶轴", "description": "顺便打字", "image": "" }]
// footprint：经纬度点位，画布自动适配点位范围
[{ "name": "成都", "lng": 104.07, "lat": 30.67, "date": "2026", "description": "阳台在这里" }]
```

足迹页默认是风格化静态地图画布（点阵底 + 点位 + 底部胶囊控件，标准/卫星为视觉状态、缩放可用），**不内置任何地图 key、不外链地图瓦片 CDN**。想接真实地图：自备高德 / Leaflet 等的 key 与瓦片服务，在自定义 CSS/JS 或 fork 主题里替换 `.footprint-map` 区域，并用同一份 footprint JSON 喂给地图 SDK 的标记点即可。

## 与原主题的差异（修复的原 bug）

- 封面缺失时文章卡 / 文章页破图 → 渐变兜底 + 无封面不渲染大图。
- 搜索 keyword 未编码 → 本地索引过滤，不拼未编码查询串。
- 移动菜单 `aria-expanded` 不更新 → 开关同步更新，Esc / 点外关闭并回焦。
- 图片无 alt → 封面、头像、友链、相册等均带 alt。
- 足迹硬编码地图 key 与插件依赖 → 外部 JSON 源 + 示例开关 + 空状态，不内置 key。
- 豆瓣 / 装备 / 相册强依赖 Halo 插件且无空状态 → 外部 JSON 源 + 示例数据 + 空状态。
- 补齐原主题缺失的上一篇/下一篇与推荐阅读；moments 映射为 Gridea 闪念 + 热力图。
