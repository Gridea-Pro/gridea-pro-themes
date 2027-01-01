# breadboard ·《电路台》

面向程序员、硬件创客与电子工程师的 **Gridea Pro (`jinja2` / Pongo2)** 行业旗舰零骨架主题（#3 of 30）。

- **作者**：陈知予 (Chloe) · [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **模板引擎**：`jinja2`（Go `pongo2/v6` 原生语法，已通过全部 13 页与 partials 解析及渲染校验）
- **外部依赖**：**零外部 CDN**。Three.js r158 UMD 已本地内置于 `assets/js/vendor/three.min.js`，且仅在首页 `index.html` 按需加载。

## 核心设计

1. **零骨架 3D 首页 (`index.html`)**
   - 首屏无导航栏、无页脚、无矩形文章卡片、无常驻文字提示。
   - 程序化 Canvas PBR 纹理生成：哑光黑/深翡翠阻焊 PCB 板面、ENIG 镀金铜走线与过孔、丝印焊盘标号、拉丝铝散热鳍片、贴片电容/IC 封装、半透明发光状态 LED、防静电板岩工作垫、黄铜测试探针。
   - **物体 → 路由映射**：
     - 铜总线上发光 IC 芯片 / LED 节点 (`U1`–`U10`) → 文章 `/post/<slug>/`
     - 直立电解电容修订组 (`REV.2026 / 2025 / 2024`) → 归档 `/archives/`
     - 面包板跳线排针便签块 (`JP1`–`JP4`) → 随记 `/memos/`
     - 色环电阻阵列 (`R1`–`R6`) → 标签 `/tags/`
     - 拨码开关阵列 (`SW1`) → 分类 `/categories/`
     - 边缘金手指连接器 (`J1`) → 友链 `/links/`
     - 丝印板卡铭牌 (`ZHIYU-PCB v1.0`) → 关于 `/about/`
     - 角落串口 UART 焊盘 (`UART1`) → 留言板 `/guestbook/`
   - 点击右下角微型琥珀色 LED 灯点（或按 `M` / `Space`）即可唤出中文原理图蓝图索引层；若设备不支持 WebGL，自动降级为高清静态原理图视图。

2. **统一内页工程美学（12 个内页）**
   - 全部内页共享哑光阻焊基板、金铜走线装饰、防静电垫背景与等宽+中文混排排版。
   - 仅保留极简角落功能徽标与行内 SVG 图标（搜索、深浅模式切换、原理图菜单），无可见快捷键角标。
   - `post.html` 配备左侧**垂直总线 / 行号滚动标尺**，随阅读实时推进信号脉冲。
   - 完整支持 **Waline v3 / Twikoo / Giscus** 评论系统，深浅色模式通过 `MutationObserver` 自动同步。

## 目录结构与自定义数据

- `assets/data/specs.json`：板卡硬件参数与修订履历外置数据，关于页可按需替换。
- `assets/js/vendor/three.min.js`：本地 Three.js r158 UMD（仅 `index.html` 加载）。
- `assets/css/main.css`：全站深浅双模式变量与工程丝印排版样式。
- `assets/css/comment.css`：Waline v3 / Twikoo / Giscus 深度定制样式。

## 打包与安装

将主题目录放入 Gridea Pro 主题目录，在后台选择 **`breadboard`** 即可使用。所有资源路径均为 Gridea Pro `1.4.0` 标准路径（`/css/...`、`/js/...`、`/data/...`、`/media/...`）。
