# 晴室 Hearthnote

![晴室 Hearthnote 预览](./assets/media/preview.png)

为 **Gridea Pro 1.4.0+**（Go `pongo2/v6`）打造的温润暖纸、书房与客厅气质的旗舰级静态博客主题。

- **作者**：程念（Vivian）
- **模板引擎**：`jinja2`（Go `pongo2/v6`）
- **外部依赖**：零外部字体 CDN、零 CSS 框架，纯本地中文字体栈与内联 SVG 细线图标

## 核心设计与审计修复项

1. **排版与 WCAG AA 对比度（P0）**
   - 彻底禁用 `text-wrap: balance` 与 `text-wrap: pretty`，中文长标题自然断行排满。
   - 浅色暖纸（`#fbf8f2`）与深色胡桃木书房（`#181613`）双模色板，正文、次要文字与强调色全部达到 **WCAG AA ≥ 4.5:1**（浅色次要文字 `#63594c` 约 `6.2:1`，强调色 `#335c47` 约 `7.1:1`）。
2. **图片 CLS 防抖与加载优化（P0）**
   - 全站 13 个模板的所有 `<img>` 均输出显式 `width` / `height` 与 CSS `aspect-ratio`。
   - 文章首屏封面使用 `fetchpriority="high" decoding="async"`；列表缩略图、正文插图与友链头像使用 `loading="lazy" decoding="async"`。
3. **长文与系列栏目体验（P0）**
   - 所有文章（含《每日升级》《羊毛日报》等长文及日常随笔）统一内置：
     - 顶部 **TL;DR 摘要槽位**（读取文章摘要 `post.abstract`）
     - **构建期静态目录 TOC**（桌面端左侧吸顶、移动端可折叠 `<details>`）
     - 文末 **同分类最近 3 篇相关阅读**
     - 更新日期标注与提示/风险块样式（`.hn-callout` / `.hn-callout-warn`）
   - 内置温暖「客厅」评论区样式（支持 **Waline v3**、**Twikoo**、**Giscus**），`MutationObserver` 自动同步深浅色主题。
4. **静态 SEO / GEO 底座（P1/P2）**
   - 完整 `<head>`：`lang="zh-CN"`、`canonical`、`meta description`、Open Graph、Twitter Card、RSS `<link rel="alternate">`。
   - 原生 JSON-LD：首页 `WebSite`、关于页 `ProfilePage + Person`、文章页 `BlogPosting` 与**三级 `BreadcrumbList`（首页 → 分类 → 文章）**。
   - `404.html` 标注 `noindex` 且不输出误导性 `canonical`。
   - 站内搜索 `<dialog>` 默认隐藏，页头仅保留干净 SVG 搜索图标，无可见 `<kbd>` / `⌘K` 角标。

## 期刊 / 系列内容生命周期管理（纯静态构建期）

针对《羊毛日报》《每日升级》等时效性系列，主题提供克制、温润纸感（无刺眼霓虹胶囊）的纯静态生命周期管理，**未配置时完全隐身，普通随笔保持干净**：

### 1. 五档状态
- `active`（进行中 / 有效）
- `expiring`（即将截止）
- `expired`（已过期 / 存档）
- `superseded`（已替代 / 见新期）
- `evergreen`（常青参考）

### 2. 呈现位置
- **文章页顶部横幅**（`partials/lifecycle-banner.html`）：展示状态标签、发布日期（`date`）、最后核验日期（`verifiedAt` / `updatedAt`）、截止/失效日期（`expiresAt`）、所属系列与期号（`seriesName` / `issueNumber`），以及跳转最新一期链接（`latestLink`）。
- **列表页轻提示**（`partials/lifecycle-badge.html`）：在 `index.html`、`blog.html`、`category.html` 的元信息栏显示安静的状态小字；`expired` / `superseded` 行自动略降饱和度，不遮挡标题。
- **同系列上下期导航**：配置 `seriesName` 或 `latestLink` 时，文末显现 `.hn-series-back`「返回本系列最新一期」，上下篇导航文案自动切换为「← 上一期 / 下一期 →」。

### 3. Frontmatter 字段与零后端标签兜底
- **推荐字段**（若站点管线注入自定义 frontmatter）：
  - `status` 或 `lifecycleStatus`：`active` / `expiring` / `expired` / `superseded` / `evergreen`
  - `verifiedAt`：`YYYY-MM-DD`（最后核验日期）
  - `expiresAt`：`YYYY-MM-DD`（截止/失效日期）
  - `seriesName`：系列名称（如 `羊毛日报`）
  - `issueNumber`：期号（如 `12`）
  - `latestLink`：本系列最新一期链接
- **Gridea Pro 1.4.0 标签兜底**（无需改后台 schema，直接给文章打标签即可触发）：
  - 已过期 / 存档：`已过期`、`过期`、`已归档`、`expired`、`archived`
  - 即将截止：`即将截止`、`expiring`
  - 已替代 / 见新期：`已替代`、`见新期`、`superseded`
  - 进行中 / 有效：`进行中`、`有效`、`active`
  - 常青参考：`常青`、`evergreen`

## 安装与目录说明

1. 将 `hearthnote` 解压至 Gridea Pro 主题目录，在后台选择 **晴室 Hearthnote**。
2. 按需在「主题配置」中填写首页标题、作者简介、`socialX` / `socialGithub`（自动写入 JSON-LD `sameAs`）及评论平台参数。
3. 若部署在 **Cloudflare Pages** 等静态托管平台，可将 `extras/` 下的参考文件复制到站点输出根目录：
   - `extras/robots.txt`（已显式放行 `GPTBot`、`ClaudeBot`、`PerplexityBot`、`Google-Extended`、`Applebot-Extended`）
   - `extras/llms.txt`（GEO 站点索引模板，含单篇 Markdown 镜像说明）
   - `extras/_headers`（静态强缓存与安全头）
   - `extras/_redirects`（中文分类 slug 迁移至英文 `301` 示例）
   - `extras/search-index-schema.md`（轻量化静态搜索索引建议）

## 协议

MIT License © 2027 程念（Vivian）
