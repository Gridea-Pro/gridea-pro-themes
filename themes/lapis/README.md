# Lapis

![Lapis 主题预览](assets/media/preview.png)

蓝色调的清爽单栏博客主题：居中大标题页眉、蓝色胶囊菜单、悬停浮起的文章卡片、蓝底白字的二级标题、衬线正文排版。

## 来源与授权

- 原主题：[halo-theme-lapis](https://github.com/Aziteee/halo-theme-lapis)，作者 Azite，GPL-3.0
- 最初出处：[YiNNx/typora-theme-lapis](https://github.com/YiNNx/typora-theme-lapis)（Typora 主题 Lapis）
- 由 Loria 移植到 Gridea Pro（Jinja2 / Pongo2），继续以 **GPL-3.0** 发布，见 [LICENSE](LICENSE)
- 原仓库打包的 Cantarell 字体文件授权链不清，未打包；改用系统字体栈 `"Cantarell", Lora, "Source Han Serif SC", "Noto Serif SC", serif`，本机装有 Cantarell/Lora 时自动使用

## 页面与组件

首页（Recent Posts 卡片列表）/ 博客列表 / 文章（目录、分类与标签、相关文章、上一篇/下一篇、评论）/ 归档（年份蓝底标题）/ 闪念 Moments（时间胶囊 + 发布热力图，移动端月度条形）/ 标签 / 分类 / 友链（网格卡片、圆形或圆角头像、加载失败首字母占位）/ 关于 / 404。全局搜索（`/api/search.json`，Ctrl+K 或 `/` 唤起，Esc 关闭）、分页（Previous/Next Page）、深浅模式（跟随系统 + 手动切换 + 记忆，首屏无闪烁）、菜单二级子菜单与外链新开、RSS。评论接入 Gridea Pro 标准评论服务（Waline/Valine/Gitalk/Disqus/Giscus），未配置时不渲染空框，不硬编码任何服务地址。原主题无特殊页（友链/瞬间为标准页），故无 `templates/pages/` 特殊页。

## 配置

原主题设置项映射：`enableResizeImage`（图片自动调整宽 80%/小屏 100% 居中，默认关）、`beian`（备案号）、`gonganText` / `gonganLink`（公安备案）、`roundAvatar`（友链圆形 Logo，默认开）。另有主色（浅色模式）、默认配色、显示搜索/目录/相关文章、闪念热力图、社交链接、关于页正文、自定义 CSS/Head/Body。默认值即原主题长相，零配置可用。

## 与原主题的差异（修复的 bug）

1. 暗色原只有 `prefers-color-scheme`、无手动切换 → 补跟随系统/浅/深三态切换与记忆
2. 原无搜索 → 补全局搜索弹层
3. 菜单激活用 pathname 全等、子路径不激活 → 改最长前缀匹配（首页除外）
4. 文章摘要无条件拼 `...`、无摘要也显示省略号 → 有摘要才显示摘要行
5. `h2 > strong` 被强制浅色、暗色下与蓝底冲突 → 改继承白色
6. `body{width:100vw}` + `overflow-x:hidden` 掩盖溢出 → 改正常流单栏居中
7. 瞬间评论依赖 Halo 插件 → 用 Gridea 标准评论组件（文章/关于页），闪念不挂单条评论
8. 文章不展示分类/标签（原 TODO）→ 文章页补齐分类与标签
9. 友链卡片 `cursor-default` 不像可点 → 改 `cursor:pointer`，整卡可点
10. Cantarell 字体文件授权不清 → 不打包，系统字体栈（见上）

另补：博客列表、分类列表/详情、关于、404 等原主题缺失或 Halo 侧页面，按原设计语言补齐。
