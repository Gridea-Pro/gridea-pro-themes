# 暗房 Darkroom — Gridea Pro 零骨架旗舰主题

作者：**陈知予 (Chloe)** · [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)<br>
模板引擎：`jinja2`（Pongo2 兼容） · 许可协议：`MIT`

## 设计理念

**《暗房》（`darkroom`）**是一套以红光安全灯模拟摄影暗房为物理隐喻的零骨架 Gridea Pro 主题：

- **首页 `index.html` 零网站骨架**：无导航栏、无页脚、无矩形文章卡片、无可见菜单文字、无首次加载说明弹窗。整幅 `100vw × 100vh` 视口由实时 **WebGL GLSL 片段着色器**（`assets/js/darkroom-shader.js`，内置 Canvas 2D 回退）渲染红琥珀安全灯晕、光泽显影液槽波纹与银盐颗粒。
- **物理器物即导航**：
  - 晾片绳上以金属夹悬挂的湿润相纸 = **文章**（悬停进入显影微光，标题与日期缓缓浮现）
  - 红色夜光暗房定时器表盘 = **归档**（`/archives/`）
  - 边架琥珀色玻璃药水瓶 = **标签**（`/tags/`）
  - 左侧垂直放大机光柱 = **关于**（`/about/`）
  - 右侧接触印样灯箱台 = **友链**（`/links/`）
  - 底部中央敞开式显影水洗槽 = **留言板**（`/guestbook/`）
  - 左下角微小红光指示灯（或按住 `Space`）= **暗房平面图 / 使用手册叠层**
- **12 张内页全沉浸**：延续接触印样灯箱、银盐纤维相纸、35mm 齿孔底片条、药水瓶标签架、胶卷暗盒抽屉、放大机校准卡与水洗槽留言区的统一物理世界。

## 文件结构

- `config.json`：主题配置与自定义参数（双字段 `"engine": "jinja2"`、`"templateEngine": "jinja2"`）
- `assets/js/darkroom-shader.js`：WebGL GLSL 安全灯与显影液波纹着色器 + Canvas 2D 回退
- `assets/data/darkroom-calibration.json`：可自由替换的暗房校准卡参数 JSON
- `templates/`：全部 13 个必需模板 + `partials/header.html`、`partials/comment.html`
- `assets/media/preview.png`：1200×800 实渲染主题预览图（发布包不含示例封面）

## 评论支持

内置 `Waline v3`、`Twikoo` 与 `Giscus` 原生客户端初始化及深浅双色模式 `MutationObserver` 自动同步，使用 `commentSetting.commentPlatform|lower` 大小写无关匹配。
