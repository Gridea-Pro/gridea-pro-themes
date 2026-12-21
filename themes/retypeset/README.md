# Retypeset

![Retypeset 预览](assets/media/preview.png)

一款专注排版的博客主题，以纸质书般的阅读体验，重新唤醒排版之美。桌面端是右侧固定栏（站名、导航、页脚）配左侧窄栏正文，导航当前项与链接 hover 带黄色荧光笔高亮，文章列表以装饰短线分隔，标题与日期用衬线字体。

## 来源与授权

- 最初出处：[radishzzz/astro-theme-retypeset](https://github.com/radishzzz/astro-theme-retypeset)（Astro 原创，灵感来自 moeyua 的 Typography，中文排版参考 heti）
- Halo 版：[picsky/halo-theme-retypeset](https://github.com/picsky/halo-theme-retypeset)（重新编排）
- 本主题由 Loria 移植到 Gridea Pro（Jinja2 / Pongo2 引擎）
- 授权：MIT（见 `LICENSE`，保留原作者与 Halo 移植者版权声明）

## 功能

- 浅色 / 深色模式：跟随系统 + 手动三态切换（跟随系统 / 浅色 / 深色），首屏前定主题无闪烁；默认配色可在主题设置里选
- 字体样式可切：正文无衬线（默认）/ 衬线；标题、导航、日期始终衬线
- 侧边栏位置可切：桌面端固定栏在右（默认）或左，文章目录随之换边
- 全局搜索：基于 `/api/search.json`，按钮或 Ctrl+K / 斜杠唤起，Esc 关闭
- 文章目录：移动端手风琴盒，≥1536px 宽屏固定在正文对侧
- 图片点击放大、代码块复制按钮、回到顶部
- 完整页面：首页、博客列表、文章、归档、闪念（53 周热力图，移动端月度条形）、标签、分类、友链、关于、404
- 评论：接入 Gridea Pro 标准评论服务（Waline / Valine / Gitalk / Disqus / Giscus），未配置时不渲染
- 响应式：移动端单栏堆叠，工具按钮移至右上角

原主题无特殊页面（作品/相册/追番等），其「瞬间」对应 Gridea 的闪念页，已完整保留。

## 配置

主题设置（`customConfig`）：默认配色、字体样式、侧边栏位置、显示搜索、文章目录、相关文章、闪念热力图、社交链接（页脚，名称 + 链接）、ICP 备案号、关于页正文（支持 HTML）、自定义 CSS / Head HTML / Body 末尾 HTML。默认值即原主题默认长相，零配置可用。

导航使用 Gridea Pro 的菜单设置（含二级菜单与外链新开）；未设置菜单时显示默认导航（文章 / 闪念 / 标签 / 分类 / 友链 / 关于）。

## 与原主题的差异

- 字体：原主题打包了 Snell、STIX 与初夏明朝体字体文件；本移植不打包字体文件，改用系统衬线栈（Songti SC / Noto Serif CJK / Georgia 等）近似，零额外请求
- 搜索：原 Halo 版依赖搜索插件（无插件则无搜索按钮）；本移植内置 `/api/search.json` 搜索常驻（可在设置关闭）
- 移动端导航：原主题在文章页移动端隐藏导航；本移植保留，避免移动读者无导航可用
- 页面补齐：博客列表、归档、友链、关于、404、闪念热力图、上下篇、相关文章为原主题没有、按原设计语言补齐的页面/组件
- 不做原 Halo 版的客户端 SPA 路由与 View Transitions 页面过渡，保留静态站的原生跳转
- 修复：移动端站名/副标题 75% 宽度长标题易挤压（改为允许换行）；瞬间日期颜色对比度不足（secondary/35 → /55）；无标题文章目录空盒（仅有目录时渲染）；荧光笔高亮在有背景祖先时可能被盖（isolation 隔离）
