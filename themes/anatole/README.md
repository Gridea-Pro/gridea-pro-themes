# Anatole

![Anatole 预览](assets/media/preview.png)

极简双栏个人博客主题：左侧固定栏居中陈列头像、站名、简介与社交链接，右侧顶栏导航 + 文章流。30px 留白、浅灰分隔线、胶囊按钮，强调色为 Anatole 蓝 `#4786D6`。

## 来源与授权

- **原作**：Caicai 的 Farbox 主题 [Anatole](https://github.com/hi-caicai/farbox-theme-Anatole)
- **Halo 版**：[halo-dev/halo-theme-anatole](https://github.com/halo-dev/halo-theme-anatole)（Halo 官方维护；**原仓库未声明 LICENSE**）
- **移植**：由 Loria 移植到 Gridea Pro（Jinja2 / Pongo2），视觉复刻 Halo 版，并补齐 Gridea Pro 的全部页面与功能
- **授权**：主题目录按 gridea-pro-themes 惯例附 MIT `LICENSE`，保留原作者与 Halo 版的来源鸣谢；移植者不冒充原作者

## 页面与功能

| 页面 | 说明 |
|---|---|
| 首页 `index` / 博客列表 `blog` | 文章流（标题、摘要、封面、meta）+ 胶囊分页 |
| 文章 `post` | 页面标题块 + meta、目录（TOC，可关）、上一篇/下一篇、推荐阅读、评论 |
| 归档 `archives` | 按年分组、右对齐日期 |
| 闪念 `memos` | 瞬间式列表（头像 + 内容 + 日期）+ 53 周热力图（移动端月度条形） |
| 标签 `tags` / `tag`、分类 `categories` / `category` | 标签云 + 两列网格 / 分类卡片，详情为文章流 |
| 友链 `links` | 卡片网格（圆头像 + 站名 + 描述），无头像自动首字占位 |
| 关于 `pages/about` | 正文由主题设置「关于页正文」配置 |
| 404 | 按原设计语言补齐 |

- **深浅模式**：原主题无暗色，移植版按其中性灰阶派生暗色；跟随系统 + 手动切换（auto / light / dark）+ 记忆选择，首屏前定主题无闪烁
- **全局搜索**：顶栏原搜索圆钮位置，基于 `/api/search.json`，`Ctrl+K` / `/` 唤起，`Esc` 关闭，焦点管理完整
- **评论**：接入 Gridea Pro 标准评论服务（Waline / Valine / Gitalk / Disqus / Giscus），未配置时不渲染空框；不硬编码任何服务地址
- **菜单**：支持二级菜单（`children` 下拉）与外链新开（`openType`），当前栏目高亮
- **响应式**：≤960px 侧栏变为顶部横幅（原主题断点与形态），内容正常文档流

## 主题设置（customConfig）

| 设置 | 默认 | 说明 |
|---|---|---|
| 侧边栏宽度 | `40%` | 20% / 30% / 40% / 50%，原主题同款选项 |
| 侧边栏背景图 | 空 | 留空为纯色 |
| 圆形头像 | 开 | 关则方形头像 |
| 社交链接 | 空 | 图标 + 名称 + 链接，可增删；RSS 图标始终显示 |
| 显示搜索 / 文章目录 / 闪念热力图 | 开 | 功能开关 |
| 页脚标语 / 关于页正文 | 空 | 关于页正文支持 HTML |
| 自定义 CSS / Head HTML / Body 末尾 HTML | 空 | 高级注入 |

站点头像、站名、简介取 Gridea Pro 站点设置，开箱即原主题长相。

## 与原主题的差异

- 补齐：深浅模式、博客列表页、404、全局搜索实现、闪念热力图、文章目录与推荐阅读
- Halo 插件数据（瞬间/相册/点赞/浏览量）无静态等价物：瞬间以 Gridea 闪念替代，相册、点赞、浏览量放弃，meta 改为日期 / 字数阅读时长 / 分类 / 标签
- 评论由 Halo 评论插件改为 Gridea Pro 标准评论服务

## 修复的原主题 bug

1. 页脚 `<a>` 嵌套 `<a>`（非法 HTML）→ 改为普通段落结构
2. 侧栏宽度内联样式无兜底，配置为空时输出 `width: ;` 布局塌陷 → CSS 变量 + 默认 40%
3. 移动端内容区 `position:absolute; margin-top:420px` 易与侧栏重叠 → 改正常文档流 + 顶栏 sticky
4. meta 文字 `#bbb` 对比度不足（约 1.9:1）→ 提深为可读浅灰，hover 保留 Anatole 蓝
5. 摘要无条件拼接 `...` → 不再硬拼
6. 评论 `colorScheme` 写死 `light` → 跟随深浅模式
7. 导航当前项只精确匹配、子页面不高亮 → 路径前缀匹配
8. 文章标题 `line-height:1` 多行过紧 → 1.35
9. 侧栏背景 `background-attachment:fixed` 移动端失效/抖动 → cover 居中

## 开发与验证

- 引擎：Jinja2（Pongo2），`config.json` 声明 `engine: "jinja2"`
- 提交前已在本机实际渲染验证：真实渲染器（`--gridea-pro`）跑 rich fixture 与空站点各一遍，抽查输出无降级视图、无残留模板标签，并截图自查 PC / 移动、亮 / 暗四态
