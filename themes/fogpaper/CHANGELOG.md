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
