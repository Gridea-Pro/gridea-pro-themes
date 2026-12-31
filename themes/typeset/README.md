# Typeset · 《活字盘》

一款为 [Gridea Pro](https://gridea.pro/) 打造的零网站骨架（Zero-Skeleton）原创旗舰主题。以俯视视角呈现一台复古铅活字排版架与凸版打样台：无导航栏、无页脚、无矩形文章卡片、无首屏文字菜单或说明弹窗。

- **作者**：陈知予 (Chloe) · [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **模板引擎**：`jinja2` / Pongo2（`config.json` 双字段声明）
- **外部依赖**：0 CDN，100% 本地资产与系统 CJK 字体栈
- **协议**：MIT

## 活字盘物件映射（首页 `100vw × 100vh`）

| 活字盘物件 | 对应路由 | 交互细节 |
| --- | --- | --- |
| 中央校样铅字盘中的铅合金活字块 | `/post/...` | 长宽随篇幅微调；悬停轻微抬升反光 |
| 铸铁上墨滚筒（Brayer） | 交互式工具 | 拖动滚筒扫过活字盘，给字面滚墨并压印清晰打样条 |
| 黄铜排版尺与年份铅条 | `/archives/` | 历年归档 |
| 左下角盖章打样便笺堆 | `/memos/` | 随记 / 闪念 |
| 左上角铜铅标点字盒 | `/tags/` | 标签分类盘 |
| 左侧木质空铅（Furniture）块 | `/categories/` | 分类抽屉 |
| 右侧邻坊牌记木戳架 | `/links/` | 友链印坊 |
| 铸铁私印与朱泥印台 | `/about/` | 关于与铭牌 |
| 滚筒旁展开的棉纸校样页 | `/guestbook/` | 留言板 |
| 盘沿黄铜铭牌（校样总目） | `/post/` | 全部文章校样目录 |
| 左下角微小铅字手势点 / 按住 `Space` | 蓝图覆层 | 展开中文活字盘结构蓝图与直达链接 |

## 12 个内页世界观

所有内页均延续胡桃木字盘、铅合金铭线、油性黑墨与厚磅棉纸的凸版打样视觉，配备极简角落铅点返回标、蓝图切换、搜索弹窗（无可见 `⌘K`/`<kbd>` 徽章，保留快捷键监听）及昼夜切换。

- `blog.html`：活字校样盘总目，凹印编号与分类木块筛选
- `post.html`：厚磅棉纸单页校样，`680px–720px` 舒展中文排版 + 页边竖向派卡（Pica）阅读标尺
- `archives.html`：排版尺年份铅条编年日志
- `memos.html`：盖章打样便笺堆叠流
- `tags.html` / `tag.html`：分格木质字盒索引
- `categories.html` / `category.html`：黄铜标签抽屉面板
- `links.html`：邻坊印记拓片画廊
- `pages/about.html`：铸铁印记与压印铭牌
- `pages/guestbook.html`：校样簿留言区（原生适配 Waline v3 / Twikoo / Giscus）
- `404.html`：缺字空格（`MISSING SORT · 404`）

## 评论配置

内置 `templates/partials/comment.html`，在 `post.html` 与 `pages/guestbook.html` 自动加载，支持 **Waline v3**、**Twikoo** 与 **Giscus**，并随昼夜模式实时同步（`MutationObserver`）。仅在未填写 `serverURLs` 或 `envId` 时显示轻柔提示。
