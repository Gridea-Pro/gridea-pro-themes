# Oranges

![Oranges 预览](assets/media/preview.png)

极简主义个人博客主题：居中圆头像与站名、粗体导航橙色下划线高亮、日期 + 标题单行文章列表、右下工具栏（回顶 / 搜索 / 深浅切换），暗色为 Nord 灰蓝。等宽字体打头的字体栈是它标志性的克制感。

## 来源与授权

- 最初出处：[hexo-theme-oranges](https://github.com/zchengsite/hexo-theme-oranges)（zchengsite，MIT）
- Halo 版：[halo-theme-oranges](https://github.com/WuWenL0/halo-theme-oranges)（WuWenL0，原仓库未声明 LICENSE）
- 本主题由 **Loria** 移植到 Gridea Pro，以 MIT 发布（见 `LICENSE`），保留来源鸣谢，不冒充原作者。

## 功能

- 页面齐全：首页 / 博客列表 / 文章 / 归档 / 闪念（含 53 周热力图，移动端月度条形）/ 标签 / 标签详情 / 分类 / 分类详情 / 友链 / 关于 / 404
- 全局搜索：基于 `/api/search.json` 的毛玻璃弹层，Ctrl+K 或 `/` 唤起，Esc 关闭
- 深浅模式：跟随系统 / 浅色 / 深色三态循环，记忆选择，首屏前定主题无闪烁
- 文章页：右侧目录（窄屏折叠）、相关文章、上一篇 / 下一篇、复制链接、代码复制
- 评论：接入 Gridea Pro 标准评论服务（Waline / Valine / Gitalk / Disqus / Giscus），未配置时不渲染
- 二级菜单与外链新开、RSS、页脚社交链接与备案号

## 配置

主题设置里可调：显示头像、主题色（默认 `#ed7d32`）、搜索 / 目录 / 相关文章 / 复制链接 / 返回顶部 / 闪念热力图开关、社交链接、版权起始年份、ICP 备案号、关于页正文、自定义 CSS / Head / Body 注入。默认值即原主题长相，零配置可用。

## 与原主题的差异（含修复的原 bug）

1. 原 `header.html` 残留 Hexo EJS 占位 `<%= config.keywords %>` 等 meta 并原样输出 → 删除，SEO 交引擎注入。
2. 页脚模块与设置组拼写 `fotter` → 正确命名 `footer`。
3. `<html lang="en">` 写死 → 用站点语言配置；头像补 alt 与 aria-label。
4. 深浅切换原为 `javascript:void(0)` 裸图标、无跟随系统 → 真按钮三态循环 + 首屏脚本防闪烁。
5. 搜索原依赖 Halo 插件 → 内置 `/api/search.json` 搜索与键盘唤起。
6. 移动端目录靠 `!important` 且按钮背景写死白色（暗色下白块）→ 响应式折叠、颜色走变量。
7. 页脚贴底原靠写死 `calc(100vh - 290px)` 与滚动条 margin hack → flex 布局 + `scrollbar-gutter`。
8. 搜索摘要 `word-break: break-all` 英文任意断行 → `overflow-wrap: anywhere`。
9. 外链 iconfont / Google Fonts CDN → 内联 SVG + 系统字体栈，零外部请求（评论服务除外）。
10. 补齐原主题没有的页面：博客列表、闪念、关于、404，按原设计语言推导；MathJax / 分享 / 浏览量依赖插件与后端，未移植。
