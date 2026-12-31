# Cabinet（《珍奇柜》）

为 **Gridea Pro**（`jinja2` / Pongo2）打造的原创零骨架主题：一只俯视视角的三维胡桃木博物学家珍奇柜（Wunderkammer）。

- **作者**：陈知予 (Chloe) · [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **模板引擎**：`jinja2`（`config.json` 双字段声明）
- **核心渲染**：全本地 `Three.js 0.158.0 UMD`（`assets/js/vendor/three.min.js`，仅在首页加载，零外部 CDN）
- **许可协议**：MIT

## 柜中器物映射

| 三维器物 | 对应页面 | 说明 |
| --- | --- | --- |
| 中央敞开玻璃面绿呢标本抽屉 | `/post/` 及最新文章 | 内置带铜钉的羊皮纸文章卡，点击卡片直达对应文章 |
| 皮面黄铜扣野外科考日志 | `/archives/` | 缝线摊开式时间日志 |
| 软木塞玻璃药瓶组 | `/memos/` | 瓶内卷起的小纸笺随记 |
| 黄铜铜牌分类托盘 | `/tags/` | 刻字红铜标签盘 |
| 叠放胡桃木索引抽屉格 | `/categories/` | 嵌入式黄铜拉手分类柜 |
| 上层架黄铜与玻璃罩珍品 | `/links/` | 邻窗收藏家的玻璃罩陈列 |
| 黄铜放大镜与火漆印 | `/about/` | 馆藏铭牌与作者简介 |
| 乌木镶铜墨盒与蘸水笔 | `/guestbook/` | 访客登记盒与评论区 |

## 快捷键与降级

- 点击右下角微型蚀刻黄铜铭牌，或按下 `M` / `Space` 键，展开中文《珍奇柜清册》蓝图总览。
- `Cmd/Ctrl + K` 呼出站内搜索抽屉（界面不显示快捷键徽章）。
- 若浏览器不支持 WebGL，自动降级为高对比度静态插画珍奇柜导航图。

## 评论支持

内置 `templates/partials/comment.html`，支持 **Waline v3**、**Twikoo** 与 **Giscus**，并随日夜光影模式自动同步配色。

## 外部数据文件

`assets/data/curios.json` 存放珍奇柜清册的器物编号与说明数据，可按需替换。
