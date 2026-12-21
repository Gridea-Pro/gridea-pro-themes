# Hingle

![Hingle 预览](assets/media/preview.png)

简洁大气的个人博客主题：固定顶栏居中菜单、50em 窄栏、首页大标题 + 斜体寄语、标题下划线文章列表、右侧文章目录，含夜间模式。

## 来源与授权

- 原主题：Hingle（[halo-theme-hingle2.0](https://github.com/Pedro-null/halo-theme-hingle2.0)），Halo 版作者 PedroNull，MIT。
- 最初出处：Hexo 主题 [Hingle](https://github.com/Dreamer-Paul/Hingle) 与 Kico Style，作者 Dreamer-Paul（奇趣保罗），MIT。
- 由 Loria 移植到 Gridea Pro，继续以 MIT 发布，保留原版权鸣谢（见 `LICENSE`）。
- 原主题的 FontAwesome、KaTeX、highlight.js 与 404 图片未打包：图标改内联 SVG，公式与代码高亮交给 Gridea Pro 引擎，404 改纯文字大字。

## 页面与组件

- 页面：首页、博客列表、文章、归档、闪念（原「瞬间」）、标签/标签详情、分类/分类详情、友链、关于、404、相册（特殊页）。
- 组件：全局搜索（`/api/search.json`，顶栏按钮 / Ctrl+K / 斜杠，Esc 关闭）、分页（« 当前页 »）、上一篇/下一篇、闪念热力图（PC 53 周 / 移动月度条）、评论（Gridea Pro 标准评论服务，未配置不渲染）、夜间模式（顶栏灯泡，跟随系统/深/浅三态记忆）、文章目录（宽屏右侧常驻，窄屏底部抽屉）、回到顶部、代码复制、图片点击放大、菜单二级与外链。

## 特殊页：相册

原主题相册页保留为 `templates/pages/photos.html`（路径 `/photos/`），数据来自可配置的外部 JSON（主题设置「特殊页 → 相册数据源」），不硬编码任何人的源地址。支持两种结构：

分组数组：

```json
[
  { "name": "日常", "photos": [ { "url": "https://example.com/a.jpg", "title": "说明" } ] }
]
```

扁平数组（按 `group` 自动分组，无 `group` 归入「相册」）：

```json
[
  { "url": "https://example.com/a.jpg", "title": "说明", "group": "日常" }
]
```

把 JSON 文件放到任意可公开访问的静态托管（如对象存储、GitHub Pages），把地址填进设置即可，字段只有 `url`（必填）、`title`、`group`。未配置数据源时默认显示带「示例」标注的示例数据（可在设置中关闭，关闭后显示优雅空状态）；数据源加载失败时显示失败提示，不留空白。

## 配置

主题设置里可改：主色、默认配色模式、主题背景图、博客寄语、社交链接、搜索入口、文章目录、相关文章、作者寄语、闪念热力图、相册数据源/示例开关、版权所有者、ICP 备案号、页脚附加信息、关于页正文、自定义 CSS / Head / Body HTML。默认值即原主题长相，零配置可用。

## 与原主题的差异（含修复的原 bug）

1. 归档样式里全局 `ul` 规则污染全站列表 → 限定在归档区。
2. 顶栏菜单桌面绝对居中，菜单项多时与左右按钮重叠 → 左右留白并允许横向收缩滚动。
3. 文章 meta 单行溢出在非 WebKit 浏览器无处理 → 横向滚动并隐藏滚动条。
4. 夜间模式原只认 cookie、无系统偏好且首屏闪烁 → 跟随系统/深/浅三态 + localStorage 记忆 + 首屏防闪。
5. 文章目录 ≥800px 固定右侧时在 800–1100px 挤压正文 → ≥1100px 才常驻，窄屏改底部抽屉。
6. 友链卡无头像时破图、描述省略无提示 → 首字母占位 + `title` 全文。
7. 相册图片无懒加载与 alt 兜底 → `loading="lazy"` + `decoding="async"` + alt。
8. 浏览量、评论数无静态等价物，文章 meta 改为日期/分类/阅读时长；Halo 搜索插件改为 `/api/search.json` 全局搜索；瞬间映射为闪念并补热力图与标签筛选；新增博客列表、相关文章、RSS 与菜单二级/外链支持。
