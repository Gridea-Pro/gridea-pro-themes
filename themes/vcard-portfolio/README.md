# vCard Portfolio — Gridea Pro 主题

> 暗房琥珀风格的个人主页与软件作品集：首屏名片、站点导览、作品展陈、技术栈、AI 用量热力图、开发历程、联系方式，加上完整的博客页面。

**vCard Portfolio** 移植自 Halo 主题 [Atelier 数字工坊（halo-theme-atelier）](https://github.com/a850395344/halo-theme-atelier) v2.0.0（作者 Dream，MIT），完全转译为 Gridea Pro 的 Jinja2 (Pongo2) 主题。原主题的样式 `main.css` 原样沿用，首页各区块的结构和类名与原主题一致；Halo 才有的功能换成 Gridea Pro 的等价能力，原主题没有的博客页面按原有风格补齐。

![vCard Portfolio 预览](assets/media/preview.jpg)

## 特性

- **作品集首页**：首屏名片（头像、问候语、身份、简介、社交链接、个人标签、实时时钟）+ 站点导览（分类切换）+ 软件作品（精选大卡、关键词搜索、按状态和类型筛选、技术栈筛选、详情弹窗、图文介绍、更新日志、备用下载与提取码）+ 技术栈 + AI 用量热力图 + 开发历程时间线 + 最新文章 + 联系方式（复制邮箱、微信、QQ，二维码放大）；没有内容的区块自动隐藏
- **五套配色预设 + 明暗模式**：暗夜深邃、极简留白、深空星云、薄荷清透、暖暮琥珀，访客可在顶栏切换并记住选择；首帧前写入，无闪屏
- **完整博客页面**：文章列表、文章详情（目录、上一篇 / 下一篇、相关文章、评论）、归档、标签、分类、闪念、友情链接、关于、404
- **全局搜索**：顶栏搜索按钮或 ⌘K / Ctrl K 唤起，数据来自 Gridea Pro 自动生成的 `/api/search.json`，标题、标签、正文都能搜，命中词高亮，方向键选择
- **七种评论**：直接读取 Gridea Pro「评论设置」，支持 Valine、Waline、Twikoo、Gitalk、Giscus、Disqus（填写 API Key 时使用 DisqusJS）、Cusdis；评论区滚动到附近时才加载；切换明暗模式时，Waline、Giscus、Disqus、Cusdis 同步配色
- **闪念热力图**：沿用首页 AI 用量热力图的读数条和色阶，点击日期或标签筛选闪念
- **响应式**：桌面端顶栏导航与二级菜单，移动端抽屉菜单；文章目录在宽屏固定在正文右侧，窄屏折叠在正文前

## 页面

| 页面 | 模板 | 说明 |
|------|------|------|
| 首页 | `index.html` | 第 1 页是作品集主页；第 2 页起是文章列表，上一页回到文章列表第 1 页 |
| 文章列表 | `blog.html` | 全部文章 + 篇数 + 分页（访问 `/post/`，路径随「文章路径」设置变化） |
| 文章详情 | `post.html` | 返回链接、日期 / 更新日期 / 分类 / 阅读时长、标题、封面、目录、正文、标签、上一篇 / 下一篇、相关文章、评论 |
| 归档 | `archives.html` | 按年份分组的文章列表 + 分页 |
| 闪念 | `memos.html` | 统计读数 + 一年热力图 + 标签筛选 + 闪念卡片 |
| 标签列表 | `tags.html` | 全部标签及篇数 |
| 标签详情 | `tag.html` | 当前标签下的文章 + 分页 |
| 分类列表 | `categories.html` | 分类卡片（封面、名称、说明、篇数） |
| 分类详情 | `category.html` | 分类名、说明、文章 + 分页 |
| 友情链接 | `links.html` | 沿用站点导览的条目样式 |
| 关于 | `pages/about.html` | 个人资料、简介、个人标签、社交链接、邮箱、评论（访问 `/about/`） |
| 404 | `404.html` | 沿用原主题的错误页样式，带返回首页和搜索按钮 |

## 组件

| 组件 | 文件 | 说明 |
|------|------|------|
| 外壳 | `base.html` | 背景层、顶栏、页脚、回到顶部、搜索弹窗 |
| 顶栏 | `partials/navbar.html` | 读取 Gridea Pro「菜单」，支持二级菜单；指向首页区块的菜单（如 `/#section-projects`）随滚动高亮；配色预设、明暗切换、搜索按钮 |
| 页脚 | `partials/footer.html` | 站点简介、首页区块链接、版权、ICP 与公安备案、Gridea Pro 的页脚信息 |
| 首页区块 | `partials/home/*.html` | hero、sites、projects、skills、ai-usage、timeline、posts、contact |
| 作品卡片 | `partials/project-card.html` `project-actions.html` | 与原主题一致的卡片和详情弹窗数据 |
| 图标 | `partials/site-icon.html` | 13 个线性图标：原主题的 12 个，加新增的链接图标 |
| 文章卡片 | `partials/post-card.html` `post-list.html` | 有封面时显示图文卡片；置顶文章带「置顶」标记 |
| 分页 | `partials/pagination.html` | 上一页 / 当前页 / 下一页 |
| 上一篇 / 下一篇 | `partials/post-nav.html` | |
| 相关文章 | `partials/related-posts.html` | Gridea Pro 按内容相似度算出的相关文章 |
| 目录 | `partials/toc.html` | 滚动时高亮当前章节 |
| 搜索 | `partials/search.html` + `blog.js` | 见上 |
| 闪念热力图 | `partials/memo-heatmap.html` + `blog.js` | 最近一年，每天 1 到 4 条及以上对应 4 级色阶 |
| 评论 | `partials/comments.html` + `comments.js` | 见上 |
| 页面标题 / 空状态 / 返回链接 | `partials/page-head.html` `empty-state.html` `back-link.html` | |

## 使用

1. 在 Gridea Pro「主题」中选择 **vCard Portfolio**，在「主题设置」里填写个人资料和各区块内容。
2. 在「菜单」中添加导航。首页区块可以用锚点链接，例如：

   | 名称 | 链接 |
   |------|------|
   | 首页 | `/` |
   | 作品 | `/#section-projects` |
   | 导览 | `/#section-sites` |
   | 文章 | `/post/` |
   | 闪念 | `/memos/` |
   | 归档 | `/archives/` |
   | 关于 | `/about/` |

   区块锚点：`#section-sites`、`#section-projects`、`#section-skills`、`#section-ai-usage`、`#section-timeline`、`#section-posts`、`#section-contact`。
3. 如需评论，在「评论设置」中开启并填写对应服务的参数。

### 主题设置

| 分组 | 内容 |
|------|------|
| 个人资料 | 头像、品牌标志、显示名称、身份、所在地、起始年份、问候语、标题、副标题、个人简介、个人标签 |
| 社交链接 | 名称、链接、图标 |
| 站点导览 | 区块开关、标题、站点分类、站点、配图 |
| 软件作品 | 区块开关、标题、作品（类型、来源、状态、版本、技术栈、各类地址、精选、隐藏）、作品图文 |
| 技术栈 | 区块开关、标题、领域与技能项 |
| AI 用量 | 区块开关、标题、说明、数据地址或内嵌数据、默认时间跨度和统计维度、隐藏估算投入、演示数据 |
| 开发历程 | 区块开关、标题、历程简介、里程碑 |
| 联系方式 | 区块开关、标题、在线状态、联系说明、服务范围、邮箱、微信号、QQ、两组二维码 |
| 博客 | 首页文章数、首页文章区块标题 |
| 外观 | 配色预设、默认明暗模式、全站壁纸、壁纸模糊程度、首屏和页脚配图、卡片毛玻璃效果、点击波纹效果 |
| 页脚 | ICP 备案号、公安备案号、页脚附注 |

AI 用量的数据格式与原主题相同：`{"days":[{"date":"2026-01-01","tokens":120000,"requests":36,"cost":0.42,"top_model":"Claude"}],"models":[{"name":"Claude","tokens":120000}]}`；所选时间范围内有 `top_model` 时按它统计模型占比，没有时使用 `models`，两者都可省略。数据地址需要允许跨域读取；内嵌数据里不要放任何密钥。

## 与原主题的差异

- 原主题的 Halo 后台「主页管理」工作台（`ui-plugin`）、项目独立页模板（`page_project.html`）和 Halo 插件评论不在 Gridea Pro 里使用：首页内容改由 Gridea Pro「主题设置」维护，作品详情使用首页弹窗（也可以给作品填写「详情页地址」指向任意页面），评论改为 Gridea Pro 标准评论服务。
- 子页面（文章、归档等）原主题没有顶栏，移植后所有页面共用同一个顶栏和页脚。
- 页面的 SEO 标签由 Gridea Pro 生成，主题不再重复输出。
- 顺带修复的问题：品牌名双击、空状态按钮指向 Halo 后台地址（静态站无效）；文章正文的列表不显示项目符号、表格和引用没有样式；作品技术栈用中文逗号分隔时不能拆分；作品图文为空时弹窗仍显示空白区块；单行设置项里的 `\n` 原样显示；上一篇 / 下一篇和配色圆点使用行内样式；只开启 AI 用量或只有文章时首屏按钮区为空。

## 致谢与授权

- 原主题：[Atelier 数字工坊（halo-theme-atelier）](https://github.com/a850395344/halo-theme-atelier)，作者 Dream，MIT 许可。
- 本移植同样以 MIT 许可发布，见 [LICENSE](LICENSE)。
