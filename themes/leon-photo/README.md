# Leon Photo

![Leon Photo 预览](assets/media/preview.png)

摄影师个人站风格的 Gridea Pro 博客主题：顶栏 + 大图 Hero（衬线大标题、双按钮）→ `01 / PHOTOGRAPHY` 摄影作品 → `02 / JOURNAL` 最新随笔 → `03 / ABOUT`，编号分区、等宽小字标签、暖纸底色。

## 来源与授权

- 设计参照：[LEONPHOTO](https://www.leonwang.cc)（摄影师 Leon Wang 个人站，非 Halo、无公开源码仓）。
- 原站未见 LICENSE 声明；设计归原作者。本主题只复刻设计语言，未使用原站文字、照片、个人链接与统计代码。
- 由 **Loria** 移植到 Gridea Pro（Jinja2 / Pongo2），移植代码以 MIT 发布，见 [LICENSE](LICENSE)。字体使用系统字体栈，未打包任何字体文件。

## 页面与组件

- 页面：首页 `index`、随笔列表 `blog`、文章 `post`（目录/相关文章/上一篇·下一篇/评论）、归档 `archives`、闪念 `memos`（53 周热力图，移动端月度条形）、标签 `tags`/`tag`、分类 `categories`/`category`、友链 `links`、关于 `pages/about`、404。
- 特殊页：摄影作品 `pages/photos`（`/photos/`）、摄影专题 `pages/series`（`/series/`），见下。
- 组件：全局搜索（`/api/search.json`，Ctrl+K / `/` 唤起，Esc 关闭）、分页（含数字页码）、菜单 `children` 二级菜单与 `openType` 外链、RSS、Dark/Light 三态切换（跟随系统/浅/深，记忆选择，首屏前定主题无闪烁；深色为按原配色推导补齐，原站未见切换入口）。
- 评论：接入 Gridea Pro 标准评论服务（`commentSetting`，支持 Waline/Valine/Gitalk/Disqus/Giscus），未配置时不渲染空框，不硬编码任何服务地址。

## 特殊页外部数据源

在主题设置里填写 JSON 地址即可（也可是站内静态 JSON，如 `/photos.json`）：

- **摄影页** `photosDataUrl`：数组，或 `{ "items": [...] }` / `{ "photos": [...] }`。每项字段：`title`、`image`（或 `cover`/`url`）、`location`、`date`、`description`。
- **专题页** `seriesDataUrl`：数组，或 `{ "items": [...] }` / `{ "series": [...] }`。每项字段：`title`、`cover`（或 `image`）、`category`、`location`、`date`、`count`（张数）、`description`、`url`（专题链接，缺省 `/photos/`）。

示例：

```json
[
  { "title": "城市漫步", "category": "街头", "location": "深圳", "date": "2026.01.01",
    "count": 12, "cover": "https://example.com/cover.jpg",
    "description": "一次城市漫步的记录。", "url": "/photos/" }
]
```

未配置数据源且「特殊页示例数据」开启（默认）时显示带标注的示例数据；关闭后显示优雅空状态。数据源加载失败时同样回落示例（若开启）或空状态。

## 配置

主题设置可改：默认配色、Hero 眉题/大标题/副标题/封面图/元信息、关于页正文、摄影与专题数据源、示例数据开关、搜索/目录/相关文章/热力图开关、社交链接、自定义 CSS 与 Head/Body 注入。默认值即原站长相，零配置可用。

## 与原站的差异 / 修复

- 原站摄影数据来自其后端；Gridea 版改为可配置外部 JSON + 示例开关，不硬编码原作者数据源。
- 补齐原站没有的 Gridea 页面与功能：归档、闪念热力图、标签、分类、友链、全局搜索、评论、深浅切换、404（均按原设计语言推导）。
- 首页摄影区以最新文章卡片呈现专题形态（编号/标题/地点日期位/简介/查看专题），完整摄影与专题在特殊页。
- 移动端导航横向滚动、Hero 与卡片单列，避免窄屏溢出；图片 `loading="lazy"`，动画只动 transform/opacity 并尊重 `prefers-reduced-motion`。
