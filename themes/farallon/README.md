# Farallon

![Farallon 预览](assets/media/preview.png)

简单优雅的单列个人博客主题：1000px 白色纸面居中、顶部蓝青渐变光晕、悬浮毛玻璃胶囊菜单、图文横排文章项、678px 窄栏阅读。

## 来源与授权

- 最初出处：[bigfa 的 WordPress 主题 Farallon](https://github.com/bigfa/Farallon)
- Halo 版：[困困鱼（chengzhongxue）的 halo-theme-farallon](https://github.com/chengzhongxue/halo-theme-farallon)（仓库无 LICENSE 文件，`theme.yaml` 声明 GPL-3.0）
- 本主题由 **Loria** 移植到 Gridea Pro，继续以 **GPL-3.0** 发布，见 [LICENSE](LICENSE)。作者是移植者身份，不冒充原作者。

## 功能

- 页面齐全：首页 / 文章列表 / 文章详情 / 归档 / 闪念（热力图）/ 标签 / 标签详情 / 分类 / 分类详情 / 友链 / 关于 / 404
- 深浅模式三态：跟随系统 / 浅色 / 深色（右侧固定胶囊切换，首屏前定主题无闪烁，记忆选择）
- 全局搜索：基于 `/api/search.json`，右上角按钮或 `Ctrl+K` / `/` 唤起，`Esc` 关闭
- 文章目录、相关文章、上一篇 / 下一篇、复制链接、代码复制
- 评论统一 UI：接入 Gridea Pro 标准评论设置（Waline / Valine / Gitalk / Disqus / Giscus），未配置时不渲染空框
- 菜单二级子菜单与外链新开、RSS、分页、置顶徽标、缺省缩略图
- 响应式：胶囊菜单在窄屏变顶部横滚条，封面缩为 75px 方图，热力图移动端变月度条形

## 配置

主题设置里可调（默认值即原主题长相，零配置可用）：

| 配置 | 说明 |
|---|---|
| 首页介绍 / 首页顶部自定义 HTML | 原主题 topbar 区域 |
| 禁用渐变效果 | 原主题 `clean_mode` |
| 隐藏首页缩略图 / 缺省缩略图 | 原主题 `hide_home_cover` / `default_thumbnail` |
| 列表显示分类 | 文章项 meta 分类 |
| 显示搜索 / 文章目录 / 相关文章 / 复制链接 / 返回顶部 / 闪念热力图 | 功能开关 |
| 社交链接 | 页脚左侧，RSS 始终显示 |
| 版权起始年份 / ICP / 公网安备 | 页脚信息 |
| 关于页正文 | 支持 HTML |
| 自定义 CSS / Head HTML / Body 末尾 HTML | 高级注入 |

## 与原主题的差异

移植时保留 100% 视觉语言（配色、间距、卡片形态、渐变光晕、暗色橙主色），写法现代化，并修复原主题的 bug：

1. **分类逗号错位**：原模板 `iter.index>0 && iter.count<size` 使首个分类后无逗号、末尾可能多逗号 → 正确分隔。
2. **页脚版权写死 2024** → 动态年份 + 可配置起始年。
3. **归档搜索渐变拼写错误** `gredient(...)` 使渐变失效 → 修正为 `linear-gradient`（搜索改为弹层）。
4. **`word-break: break-all`** 让英文单词任意断行 → `overflow-wrap: anywhere` 正常断词。
5. **非文章页读 `post.metadata`** 的初始化脚本风险 → 不带入，脚本全部判空。
6. **暗色模式**原为配置开关 + body class、首屏闪烁 → 三态（系统/浅/深）+ `color-scheme` + 首屏脚本防闪烁。
7. **搜索图标裸 svg onclick** 键盘不可达 → 真按钮 + `aria-label` + 原生 `dialog` 焦点管理。
8. **图片无尺寸/lazy** 造成布局抖动 → `aspect-ratio` + `loading="lazy"`。
9. 评论容器类名拼写错误 `post--ingle__comments` → 正确命名。

平台差异（非 bug）：豆瓣 / 图库 / 点赞 / 浏览量依赖 Halo 插件与后端，静态站无等价物，未移植；闪念页用 Gridea 闪念 + 热力图承接「瞬间」形态；阅读时长替代浏览量显示；Open Sans 字体文件不打包，改系统字体栈（保留 Open Sans 优先序，本机装有则自动使用）。
