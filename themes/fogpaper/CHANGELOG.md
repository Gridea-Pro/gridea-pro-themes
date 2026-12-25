# Fogpaper 1.2.0

- 深色模式改为中性石墨灰、柔和灰白正文与冷蓝链接；移动正文小标题和桌面系统字体回退更协调。
- 窄屏上篇/下篇独立整行、方向对齐；归档日期不折行，移动列表日期/栏目/置顶合并，长栏目正常换行。
- 摘要与正文之间一条细虚线，相关文章列表移除冗余日期。
- Waline 保留点击后加载和原生功能，身份输入改细线、克制轮廓按钮、统一讨论间距及回复关闭按钮触区。未改变服务、邮件、审核或隐私行为。
- 新增默认关闭的触屏 standalone PWA 下拉刷新可选项；对输入、弹窗、滚动容器、已打开/正在加载的评论保守跳过，无额外服务或身份配置。
- 站点专属研究栏目、双语镜像生成/评论后台、统计和原生启动图不由通用主题硬编码；继续由实际站点配置和发布流程负责。

# Fogpaper 1.1.6

- 宽屏文章维持原有居中 720px 阅读列，目录移至右侧细线粘性栏；窄屏仍为正文内原生可折叠目录。
- 移除摘要上方重复分割线、保留题头分割线。

# Fogpaper 1.1.5

- 修复 Pongo2 中 Giscus 可用配置仍显示不可用提示的问题；按已校验的评论平台分支加载共享组件。

# Fogpaper 1.1.4

- 移动端导航均布，保留原版视觉及窄屏自然换行。

# Fogpaper 1.1.3

- 安全维护：Waline 固定并随主题本地托管 v3.18.0，限制 HTTPS 服务地址，保留脚手架原始许可并补充主题署名。

# Fogpaper 1.1.2

- 恢复 1.0.1 的视觉基准与原版模板，只保留弹窗搜索和定向评论样式优化。页脚改为居中布局。

# Fogpaper 1.1.1

- 全站搜索改为可随时唤起的原生弹窗：输入即时检索、键盘操作、焦点恢复、移动端适配。独立搜索地址保留为直接链接与兼容回退。

# Changelog

## 1.0.1

- Improved responsive navigation, minimum interactive control sizes, and Escape-key submenu closing.
- Improved keyboard access to overflowing code, tables and long formula blocks, and capped the expandable TOC on small screens.
- Added optional native Gridea Pro Waline and Giscus settings integration with click-to-load comments, no external requests by default, and a retryable loader failure state.
- Removed the personal-site-specific comments placeholder, kept generic default cover copy, and added required `templateEngine` metadata for official gallery submission.
- Preserved original light visual design, licenses, static local search and SEO engine integration.

## 1.1.0 — coherent design system

- Semantic surfaces, spacing, typography, controls, contrast and motion tokens.
- Shared navigation/control/row and empty-state treatments; balanced long titles, compact tag board, mobile navigation and search snippet context.
- Consistent visual behavior in light/dark and reduced motion. Original Fogpaper identity retained.
