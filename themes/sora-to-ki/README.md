# Sora to Ki（宙と木）

![Sora to Ki 预览](assets/media/preview.png)

一片夜空里的个人博客：黑纸、白墨与一线琥珀微光。首页是土星与轨道环，手记是星轨下的窄栏列表，碎念像划过的彗星。衬线字体、等宽小字标注、星野背景——这里什么都没有，只有夜、白墨，和一线微光。

## 来源与授权

- 原作：[sora-to-ki](https://github.com/Koimsurai/sora-to-ki)（Koimsurai，**AGPL-3.0**）——自托管个人站应用（React + Rust），演示站 [koimsurai.com](https://koimsurai.com)。注意：它与 Halo 主题 [halo-theme-sora](https://github.com/Liksone/halo-theme-sora) 不是同一主题。
- 本主题由 **Loria** 移植到 Gridea Pro，继续以 **AGPL-3.0** 发布（见 `LICENSE`），保留来源鸣谢，不冒充原作者。设计令牌（`--ground #0a0a0c` / `--paper #f1ece3` / `--amber #e9c17a`）取自原站 `src/index.css`。

## 功能

- 页面齐全：首页（土星轨道门面 + 手记列表）/ 博客列表 / 文章 / 归档 / 闪念（含 53 周热力图，移动端月度条形）/ 标签 / 标签详情 / 分类 / 分类详情 / 友链 / 关于 / 404，外加原站四个特殊页：作品 `/works/` / 收藏 `/favorites/` / 航行日志 `/voyage/` / 相册 `/photos/`（可配置外部 JSON 数据源，见下）
- 全局搜索：基于 `/api/search.json` 的原生 dialog，Ctrl+K 或 `/` 唤起，方向键选择，Esc 关闭
- 深浅模式：深色（原站夜空，默认）/ 浅色（纸面反推）/ 跟随系统三态循环，记忆选择，首屏前定主题无闪烁
- 文章页：大衬线标题、首字下沉、轨道目录、相关手记、上一篇 / 下一篇、复制链接
- 评论：接入 Gridea Pro 标准评论服务（Waline / Valine / Gitalk / Disqus / Giscus），未配置时不渲染
- 二级菜单与外链新开、RSS、页脚社交链接与备案号；`prefers-reduced-motion` 时星野静止

## 配置

主题设置里可调：信号色（默认琥珀 `#e9c17a`，原站四天体色：土星 `#e9c17a` / 海王星 `#7eaee6` / 黑洞 `#c487e6` / 参宿四 `#d26a4c`）、首页标语、搜索 / 目录 / 闪念热力图开关、社交链接、版权起始年份、ICP 备案号、关于页正文、四个特殊页的外部数据源与示例数据开关（见下）、自定义 CSS / Head / Body 注入。默认值即原站长相，零配置可用（特殊页默认显示带标注的示例数据）。

## 特殊页与外部数据源

原站是带后端的自托管应用，作品 / 收藏 / 航行日志 / 相册四页的数据存在数据库与外部平台里。静态主题没有后端，所以四页保留为 `templates/pages/` 下的自定义页面，数据改为**可配置的外部 JSON 源**：页面在浏览器里 `fetch` 你填的 URL 并渲染。主题不内置任何人的数据源地址、账号或令牌。

**先把页面加进菜单**：在 Gridea Pro 的菜单设置里新增四项，链接分别填 `/works/`、`/favorites/`、`/voyage/`、`/photos/`（名称如「作品 / 收藏 / 航行日志 / 相册」，也可收进一个二级菜单）。不加菜单时页面仍可通过路径直接访问。

**通用规则**（四页相同）：

1. 在主题设置「特殊页」组里给每页填「外部数据源」URL；返回 JSON 数组 `[{...}, ...]` 或 `{"items":[...]}` 均可，按数组顺序显示。
2. 数据源必须允许跨域读取（响应头带 `Access-Control-Allow-Origin: *` 或包含你的站点域名）。GitHub API、GitHub Pages、Gist raw、多数图床/CDN 默认允许；自建服务器需自行加这个响应头。
3. 未配置、拉取失败或返回空数组时：默认显示内置**示例数据**（页面顶部有「示例数据」标注）；在主题设置关掉对应页的「示例数据」开关后，改为显示优雅空状态。配置了真实数据源且拉取成功时，示例自动消失。
4. 不要把带令牌（token）的私有 API 地址填进来——URL 会出现在页面源码里，任何人可见。只用公开只读数据源。

### 作品 `/works/`

字段：`title`（必填）、`description`、`link`、`cover`（封面图，可省略，省略时显示星轨占位图）、`year`、`status`（如「维护中 / 已完成」）、`tags`（字符串数组）。

```json
[
  {"title": "我的小工具", "description": "一句话说清它做什么", "link": "https://example.com/",
   "cover": "https://example.com/cover.jpg", "year": "2026", "status": "维护中", "tags": ["工具", "开源"]}
]
```

可接的数据源：

- **GitHub API（零转换）**：直接填 `https://api.github.com/users/<你的用户名>/repos?sort=pushed&per_page=30`，主题自动映射 `name→title`、`description`、`html_url→link`、`language` 与星数→标签、最近推送年份→`year`。注意未登录调用限额约 60 次/小时/IP，个人站够用。
- **自建 JSON**：把上面的数组存成 `works.json`，放到 GitHub Pages / Gist（用 raw 地址）/ 自己的服务器 / 对象存储，填该文件 URL。适合混排开源项目与非代码作品。
- 其他平台（Product Hunt、应用商店等）没有公开只读 JSON 时，先导出/抄录成自建 JSON 再托管，同上。

### 收藏 `/favorites/`

字段：`title`（必填）、`type`（自由填写，如 `书` / `影` / `乐` / `游戏`，页面按类型自动生成筛选按钮）、`creator`（作者/导演/艺人）、`rating`（0–5 数字，渲染为 ✦ 星级）、`note`（一句话短评）、`link`、`cover`（可省略）、`date`。

```json
[
  {"title": "某本书", "type": "书", "creator": "作者名", "rating": 5,
   "note": "读完像在冬天坐了一夜火车。", "link": "https://example.com/book", "cover": "https://example.com/c.jpg"}
]
```

可接的数据源：

- **自建 JSON**：手写或用脚本生成 `favorites.json` 后托管（同作品页），最稳妥。
- **豆瓣 / Letterboxd / Goodreads 导出转 JSON**：这些平台可导出 CSV（豆瓣在「我的豆瓣 → 导出」类工具、Letterboxd 在 Settings → Import & Export、Goodreads 在 My Books → Export），把 CSV 的标题/评分/短评列映射到上面字段、转成 JSON 数组再托管。平台本身没有可直接跨域调用的公开收藏 API，不要填需要登录态或令牌的地址。
- **Bangumi（番组计划）**：其公开 API 返回 JSON 但字段结构不同，需先用一个小脚本/静态生成步骤转换成上面的结构再托管，不要直接填原 API 地址。

### 航行日志 `/voyage/`

字段：`date`（如 `2026-01-01`）、`content`（日志正文）必填，`title`、`place`（地点）、`link`（原文链接）可选。按数组顺序显示，建议最新在前。

```json
[
  {"date": "2026-01-01", "title": "抵达", "place": "某座海边小城",
   "content": "渡轮晚点了三个小时，反而看完了半本书。", "link": "https://example.com/log/1"}
]
```

可接的数据源：

- **自建 JSON**：手写 `voyage.json` 托管（同上），适合旅行/日常日志。
- **表格或笔记工具导出转 JSON**：Notion / Airtable / 飞书多维表格等先导出 CSV，再映射 `日期→date、标题→title、正文→content、地点→place` 转 JSON 托管；不要直接填带令牌的工具 API。
- **静态站生成**：若你已有脚本把日志生成 JSON（如 CI 定时构建），直接填生成文件的公开 URL，页面每次打开都会拉最新版。

### 相册 `/photos/`

字段：`image`（必填，图片直链）、`title`、`caption`（一句说明）、`date`、`link`（点标题跳转；点图本身放大预览）。

```json
[
  {"image": "https://example.com/a.jpg", "title": "阳台上的月亮", "caption": "每个月总有几天，它准时出现。", "date": "2026-01-01"}
]
```

可接的数据源：

- **图床 JSON**：图片放图床/对象存储/CDN，自己维护一份 `photos.json`（结构如上）托管后填入，标题与说明可控，推荐。
- **GitHub 仓库 Contents API（零转换）**：把照片放进一个公开仓库目录，直接填 `https://api.github.com/repos/<你>/<仓库>/contents/<图片目录>`，主题自动取图片文件的 `download_url` 并用文件名作标题（非图片文件自动忽略）。同样受未登录限额约 60 次/小时/IP 约束，且大图建议先压缩。
- 自托管相册（Immich、PhotoPrism 等）若能公开分享并输出 JSON，需先转换成上面的结构再托管；不要填带 API key 的地址。

## 与原站的差异

1. 原站是带后端的自托管应用，作品 / 收藏 / 航行日志 / 相册依赖数据库与外部平台数据；静态主题保留四页为自定义页面，数据改为可配置外部 JSON 源（内置示例数据与空状态，见上「特殊页与外部数据源」），不内置原作者的任何数据源。手记、碎念、友链、关于按原设计语言映射到 Gridea 页面。
2. 首页 3D 土星与 WebGPU 星野 → 纯 CSS 星点层 + 环带土星与轨道椭圆，零外部请求（评论服务除外），低端设备与 reduced-motion 友好。
3. 原站只有夜空深色 → 按黑纸/纸白令牌反推浅色纸面版，默认仍是原站深色。
4. 原站自带评论系统 → 接 Gridea Pro 标准评论服务；命令面板 → `/api/search.json` 搜索。
5. 不打包原站字体文件（Koim Serif / Instrument Serif）→ 系统衬线栈（Noto Serif SC / Songti SC 等），拉丁展示字回退 Georgia。
6. 补齐原站没有的页面：博客分类筛选行、标签、分类、归档年份页、404，按原设计语言推导。
