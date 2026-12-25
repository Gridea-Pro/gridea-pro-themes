# Quiet Letter · 静笺

![静笺：使用虚构数据本地渲染的首页](assets/media/preview.png)

一张暖纸、一条细线、一段不被打扰的阅读时间。静笺以单栏书信卡片为出发点，适合个人博客、读书笔记、散文与长文研究。所有配色与布局来自统一的纸面视觉规范，不依赖在线字体或界面框架。Mac/iOS 优先使用本机苹方、宋体；Linux 无这些专有系统字体时使用 Noto Sans/Serif CJK SC。不会擅自分发 Apple 字体。

A warm-paper, letter-like blog theme: quiet typography, a narrow reading measure, and complete navigation. Built for Gridea Pro's Jinja2/Pongo2 renderer.

## 功能 / Features

- 11 种原生页面：首页、全部文章、文章详情、归档、标签列表及详情、分类列表及详情、友链、闪念、404。
- 4 种独立页面：关于、阅读室、搜索、订阅。阅读室可维护精选文章、外部阅读资料；关于页可设置独立介绍和站点头像。
- 桌面目录融入同一纸面内的右侧留白，正文保持原阅读宽度，窄屏退回原生可折叠目录；移动端相邻文章纵向排列，归档日期不折行；相关内容无重复日期。
- 明暗随系统、手动切换与本地偏好；搜索与色彩使用简约 SVG 图标、44px 操作区域；使用系统中英文字体，细线、字号、间距、无障碍焦点统一。
- 弹窗搜索及独立搜索页；使用站点生成的 `/api/search.json`，不向第三方发送搜索词。
- 使用引擎实际的分页、分类、标签、文章字数统计及自定义路径。隐藏文章和草稿不在公开检索结果中。
- 文章摘要、封面图、阅读时长、相关文章按内容存在时显示，不伪造点击或阅读统计。
- 原生站点语言为英文时展示英文界面，否则使用中文；内容与语言 URL 由站主维护。本主题不自动翻译文章，也不生成未经校验的 hreflang。
- SEO、结构化数据、sitemap、robots、llms.txt、PWA、站点图标由 Gridea Pro 自身配置和生成，以避免主题重复注入。订阅指向真实引擎生成的 `/feed.xml`。

## 安装 / Install

使用 Gridea Pro 的主题选择器或将本目录复制到站点主题文件夹，选择静笺并重新预览/发布。推荐 Gridea Pro v1.4.0（本次真实渲染版本）。独立页面默认路径为 `/about/`、`/reading-room/`、`/search/`、`/subscribe/`；可按需要在软件菜单中加入对应链接。自定义文章、标签、分类等路径由引擎设置，若自定义菜单已有旧链接，修改路径后应同步改菜单。

## 配置 / Settings

| 配置 | 作用 |
| --- | --- |
| 首页眉题、副标题 | 不填则使用主题默认眉题与站点描述 |
| 关于页简介、头像 | 纯文本、保留换行，可选择显示站点头像 |
| 页脚轻语 | 不填则省略，保留主题及平台归属 |
| 默认色彩 | 跟随系统 / 暖纸浅色 / 炭纸深色 |
| 文章目录、摘要、相关文章 | 分别启用或停用；缺失内容时不留空框 |
| 阅读室清单 | 标题、链接、说明；支持同站路径及 HTTP(S) |
| 友链说明、友链评论 | 自定义申请说明，评论需配置并启用支持的服务 |
| Waline 联系字段必填 | 可要求昵称、邮箱及主页；后端必须同步设置校验与隐私政策 |

### 评论 / Comments

支持 **Waline（本地分发前端）**、**Giscus（按需加载）**。在 Gridea Pro 设置中填写有效服务参数；评论默认不主动连接外部服务，访客点击「加载评论」才加载。Waline 使用 HTTPS 服务地址，禁用不必要的搜索、图片上传、表情及额外渲染模块。邮箱、头像、审核、邮件提醒、反垃圾的最终规则由站长自己的服务实施。其他评论平台暂不支持，不静默调用第三方脚本。Giscus 外部 iframe 样式受其自身主题限制。主题不包含任何站长凭据。

本主题没有默认第三方字体、统计、CDN 脚本；如果在 Gridea Pro 中启用 KaTeX 等引擎特性，仍可能出现引擎自身配置的资源链接。默认图标使用软件所设置的 favicon；预览模拟数据中明确配置了图标。

## 设计与验证 / Design and validation

- 与用户提供的纸面设计规范一致：640px 阅读卡片（宽屏且有目录时扩为 862px，正文仍为 534px）、3px 圆角、1px 发丝线、暖纸/炭纸双配色；小字号文字使用额外的可读性颜色。
- 不使用复制自真实博客的文章、头像或私密信息。预览与所有测试内容均为虚构。
- 测试方法、实际渲染与浏览器验收结果见 [tests/QA.md](tests/QA.md)；可运行同目录脚本复现。

## 许可 / License

Theme copyright © 2026 Alano ([@alano-dot](https://github.com/alano-dot)), MIT. Bundled Waline frontend comes from the existing Fogpaper theme's vendored Waline assets in the Gridea Pro themes repository (upstream commit `2aea96800cfaea10cb5d044e8ba548f2ebabcd37`); its original license is retained in `assets/media/quiet-letter-waline/LICENSE`. Test artwork is generated from simple geometric shapes.
