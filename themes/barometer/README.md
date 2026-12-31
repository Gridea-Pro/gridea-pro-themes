# barometer · 《气象站》

为 Gridea Pro (`jinja2` / Pongo2) 打造的零骨架旗舰拟物主题 **#4**：一台铺满 `100vw × 100vh` 视口的高空无液气压计与气象监测控制台。

- **作者**：陈知予 (Chloe) — <https://chloe-card.vercel.app/>
- **许可**：MIT License
- **模板引擎**：`jinja2`（兼容 Pongo2）
- **外部依赖**：100% 本地渲染，零外部 CDN

## 首页隐藏操控图谱（Zero-Skeleton Console）

首页 `index.html` 不含常规导航栏、页脚、矩形文章卡片或文字说明。全部交互内嵌在由高分辨率 Canvas 2D 实时绘制的拉丝黄铜与深石板珐琅仪盘之中：

| 仪器组件 | 对应路由 | 交互方式 |
| --- | --- | --- |
| 等压线雷达屏幕回波点 | `/post/.../` | 扫频掠过时点亮；悬停锁定坐标并显示气压微读数（字数越多气压越低，标签决定方位角），点击阅读 |
| 玻璃雨量计 / 水银柱 | `/archives/` | 点击打开年度降水与编年归档 |
| 自记气压纸鼓 | `/memos/` | 点击打开连续墨线随记带 |
| 16 方位黄铜风玫瑰罗盘 | `/tags/` | 点击打开标签方位图谱 |
| 信号旗站架 | `/links/` | 点击打开邻站气压中继板 |
| 黄铜湿度计表圈 | `/about/` | 点击打开台站铭牌与规格档案 |
| 电报纸带收发槽 | `/guestbook/` | 点击打开电报留言簿 |
| 左下角微刻校准螺丝（或长按 `Space` / `H`） | 图例叠加层 | 展开中文气象台图例与直达链接 |

> **快捷键**：在任意页面按 `Cmd/Ctrl + K` 打开站内电报检索对话框（界面不展示可见键帽徽章）。

## 内页体系（12 个内页全覆盖）

- `blog.html` — 照度等压线发报看板
- `post.html` — 奶油档案纸观测日志 + 侧边水银柱阅读进度标尺
- `archives.html` — 刻度玻璃雨量计与年度编年
- `memos.html` — 连续自记气压纸带与墨线波形
- `tags.html` / `tag.html` — 16 点黄铜罗盘风玫瑰标签图谱
- `categories.html` / `category.html` — 海拔层带选择器（海平面 / 云层 / 平流层 / 急流）
- `links.html` — 邻站观测中继板与实时模拟气压徽章
- `pages/about.html` — 台站校准铭牌与仪器规格书
- `pages/guestbook.html` — 电报收发日志槽（原生支持 Waline v3 / Twikoo / Giscus，明暗双模式深度换肤）
- `404.html` — 气压记录中断（`NO SIGNAL · 404`）

## 目录结构

```
barometer/
├── config.json
├── LICENSE
├── README.md
├── assets/
│   ├── css/barometer.css
│   ├── js/barometer-console.js
│   ├── js/barometer-inner.js
│   ├── data/stations.json
│   └── media/preview.png
└── templates/
    ├── index.html
    ├── blog.html
    ├── post.html
    ├── archives.html
    ├── memos.html
    ├── tags.html
    ├── tag.html
    ├── categories.html
    ├── category.html
    ├── links.html
    ├── 404.html
    ├── pages/
    │   ├── about.html
    │   └── guestbook.html
    └── partials/
        ├── header.html
        ├── head.html
        └── comment.html
```
