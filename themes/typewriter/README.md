# 打字机 · Typewriter

> 行业零骨架旗舰 Gridea Pro (`jinja2` / Go `pongo2/v6`) 主题 **#28 / 30**<br>
> 设计与制作：[陈知予 (Chloe)](https://chloe-card.vercel.app/) · MIT License

面向记者、专栏作家与独立写作者打造的 `100vw × 100vh` 俯视编辑部橡木书桌主题。首页零导航栏、零页脚、零矩形文章卡片、零默认文字菜单、零外链 CDN，全部导航由真实的桌面实物映射完成。

## 首页桌面实物 → 路由映射

- **叠放稿纸与别针电讯单** → 最新文章（`/post/<slug>/`，悬停时纸页前滑并浮现标题铅签）
- **装订年度旧报剪报册** → 归档（`/archives/`）
- **黄色电讯机纸条便签** → 随记（`/memos/`）
- **校对台彩色索引耳标（报道 / 专栏 / 评论 / 速记）** → 分类与标签（`/categories/`、`/tags/`）
- **侧边驻站记者名片存根** → 友链（`/links/`）
- **压纹黄铜刊头铭牌** → 关于（`/about/`）
- **读者来函木盘** → 留言板（`/guestbook/`）
- **右下角哑光红丝带圆点（或按 `M` / `Space`）** → 打开中文编辑部蓝图索引浮层

## 全部 13 个模板

1. `index.html` — 零骨架俯视编辑部书桌（纯本地 Canvas 2D PBR 风格材质引擎）
2. `blog.html` — 稿件台账列表
3. `post.html` — 棉纸稿页阅读器（左侧垂直行距/字数滚动标尺 + 评论区）
4. `archives.html` — 按年份装订的旧报剪报册（使用 `Year` / `Posts`）
5. `memos.html` — 电讯机黄色纸条流
6. `tags.html` — 校对印戳标签总览
7. `tag.html` — 单标签稿件档案
8. `categories.html` — 编辑部栏目索引（报道 / 专栏 / 评论 / 速记）
9. `category.html` — 单栏目稿件档案
10. `links.html` — 驻站记者证件卡存根（使用 `siteName` / `siteLink` / `description` / `avatar`）
11. `pages/about.html` — 黄铜刊头铭牌与编辑室志
12. `pages/guestbook.html` — 读者来函信盘（Waline v3 / Twikoo / Giscus 双色主题适配）
13. `404.html` — `SPIKED COPY · 404` 红笔退稿单

## 运行与兼容性

- 严格遵守 Gridea Pro `1.4.0` 运行时规则：无 `/assets/` 资源前缀，仅使用 `site` / `config` / `theme_config` 上下文。
- 原生 Go `github.com/flosch/pongo2/v6` 语法通过完整数据与空数据双重校验。
- 零外部 CDN 字体或脚本；默认使用本地 CJK 衬线/等宽/无衬线字体栈。
- 完整适配 `390×844` 竖屏移动端：书桌画布自动切换竖版构图，触控热区 `≥ 44px`，正文 `≥ 15px`，全站 13 页零横向溢出。
