# Sora to Ki（宙と木）

![Sora to Ki 预览](assets/media/preview.png)

一片夜空里的个人博客：黑纸、白墨与一线琥珀微光。首页是土星与轨道环，手记是星轨下的窄栏列表，碎念像划过的彗星。衬线字体、等宽小字标注、星野背景——这里什么都没有，只有夜、白墨，和一线微光。

## 来源与授权

- 原作：[sora-to-ki](https://github.com/Koimsurai/sora-to-ki)（Koimsurai，**AGPL-3.0**）——自托管个人站应用（React + Rust），演示站 [koimsurai.com](https://koimsurai.com)。注意：它与 Halo 主题 [halo-theme-sora](https://github.com/Liksone/halo-theme-sora) 不是同一主题。
- 本主题由 **Loria** 移植到 Gridea Pro，继续以 **AGPL-3.0** 发布（见 `LICENSE`），保留来源鸣谢，不冒充原作者。设计令牌（`--ground #0a0a0c` / `--paper #f1ece3` / `--amber #e9c17a`）取自原站 `src/index.css`。

## 功能

- 页面齐全：首页（土星轨道门面 + 手记列表）/ 博客列表 / 文章 / 归档 / 闪念（含 53 周热力图，移动端月度条形）/ 标签 / 标签详情 / 分类 / 分类详情 / 友链 / 关于 / 404
- 全局搜索：基于 `/api/search.json` 的原生 dialog，Ctrl+K 或 `/` 唤起，方向键选择，Esc 关闭
- 深浅模式：深色（原站夜空，默认）/ 浅色（纸面反推）/ 跟随系统三态循环，记忆选择，首屏前定主题无闪烁
- 文章页：大衬线标题、首字下沉、轨道目录、相关手记、上一篇 / 下一篇、复制链接
- 评论：接入 Gridea Pro 标准评论服务（Waline / Valine / Gitalk / Disqus / Giscus），未配置时不渲染
- 二级菜单与外链新开、RSS、页脚社交链接与备案号；`prefers-reduced-motion` 时星野静止

## 配置

主题设置里可调：信号色（默认琥珀 `#e9c17a`，原站四天体色：土星 `#e9c17a` / 海王星 `#7eaee6` / 黑洞 `#c487e6` / 参宿四 `#d26a4c`）、首页标语、搜索 / 目录 / 闪念热力图开关、社交链接、版权起始年份、ICP 备案号、关于页正文、自定义 CSS / Head / Body 注入。默认值即原站长相，零配置可用。

## 与原站的差异

1. 原站是带后端的自托管应用（作品 / 收藏 / 航行日志 / 相册依赖数据库与外部平台数据），静态主题无等价物，未移植；手记、碎念、友链、关于按原设计语言映射到 Gridea 页面。
2. 首页 3D 土星与 WebGPU 星野 → 纯 CSS 星点层 + 环带土星与轨道椭圆，零外部请求（评论服务除外），低端设备与 reduced-motion 友好。
3. 原站只有夜空深色 → 按黑纸/纸白令牌反推浅色纸面版，默认仍是原站深色。
4. 原站自带评论系统 → 接 Gridea Pro 标准评论服务；命令面板 → `/api/search.json` 搜索。
5. 不打包原站字体文件（Koim Serif / Instrument Serif）→ 系统衬线栈（Noto Serif SC / Songti SC 等），拉丁展示字回退 Georgia。
6. 补齐原站没有的页面：博客分类筛选行、标签、分类、归档年份页、404，按原设计语言推导。
