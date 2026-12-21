# flavor

> A dark editorial theme inspired by modern newsletter platforms. Features cinematic hero sections, compact post cards, and Spectral serif typography.

![preview](./assets/media/preview.png)

## 信息

| 字段 | 值 |
|---|---|
| 目录名 | `flavor-theme` |
| 版本 | `1.1.0` |
| 作者 | Eliauk |
| 模板引擎 | `jinja2` |

## 自定义参数

在应用「主题 → 自定义」里可以配置以下选项：

### 侧边栏设置

| 参数 | 说明 | 默认值 |
|---|---|---|
| 侧边栏简介 | - | `` |

### 功能开关

| 参数 | 说明 | 默认值 |
|---|---|---|
| 显示搜索 | - | `true` |
| 显示侧边栏 | - | `true` |
| 显示订阅框 | - | `false` |
| 显示 Clawd 小螃蟹 | 在当前屏幕里的某条横线上随机出现、游走、消失 | `true` |
| 闪念热力图 | 在闪念页顶部显示过去一年的发布频次热力图 | `true` |

### 基础设置

| 参数 | 说明 | 默认值 |
|---|---|---|
| 站点 Logo | 推荐尺寸 40x40，正方形 | `` |
| 站点文字 Logo | 推荐高度 36px，横向文字标识 | `` |
| 页脚信息 | 支持 HTML | `` |

### 外观设置

| 参数 | 说明 | 默认值 |
|---|---|---|
| 默认主题 | 访客首次访问时默认显示的主题；之后由访客自行切换并记住其选择 | `dark` |
| 主题强调色 | 默认亮黄色 | `#FFFF00` |
| 热力图主色 | 闪念热力图最深色块，其余等级按比例向背景混合 | `#39d353` |

### 社交链接

| 参数 | 说明 | 默认值 |
|---|---|---|
| GitHub | - | `` |
| Twitter/X | - | `` |
| 微博 | - | `` |

### 首页设置

| 参数 | 说明 | 默认值 |
|---|---|---|
| 显示 Hero 区域 | - | `true` |
| Hero 标题 | - | `` |
| Hero 副标题 | - | `` |
| Hero 背景图 | - | `` |
| Hero 背景图说明 | 一句话描述背景图画面，作为图片替代文字（alt），供搜索引擎和读屏软件理解 | `` |
| Hero 链接 | 点击 Hero 跳转的文章链接 | `` |
| 热门文章数量 | - | `12` |

### 高级设置

| 参数 | 说明 | 默认值 |
|---|---|---|
| 自定义 CSS | 追加到主样式后面 | `` |
| 自定义 JavaScript | 追加到页面底部 | `` |


## 页面与功能

- 首页：Hero 大图、热门文章四宫格、最新文章列表、侧栏简介与标签
- 文章页：题图、阅读时长、推荐阅读（由 Gridea Pro 按内容相似度计算）、上一篇 / 下一篇、评论
- 列表页：全部文章、归档、标签、分类（带封面的分类目录与分类头图）
- 闪念页：可选的过去一年热力图
- 友链页：友链卡片，下方可开评论用于交换友链
- 搜索：⌘K / Ctrl+K 打开，标题、标签、正文加权匹配并高亮
- 评论：Valine、Waline、Twikoo、Gitalk、Giscus、Disqus、Cusdis；Waline 做了专门的样式适配（输入框、点赞回复图标、订阅本文评论、取消回复按钮）
- Clawd 小螃蟹：来自 [clawd-crab](https://github.com/Tespera/clawd-crab)，可在「功能开关」里关闭

## 使用

1. 在 Gridea Pro 应用内「主题」页选择本主题
2. 在「自定义」里按需调整参数
3. 预览、发布

## 授权

本主题未单独声明 `LICENSE` 文件，按仓库约定视为 **MIT**。

Clawd 小螃蟹的代码以 MIT 开源，但除「看书」「举牌」两套原创动作外，像素素材版权归 Anthropic，商用前请自行确认。

---

*由 [gridea-pro-themes](https://github.com/Gridea-Pro/gridea-pro-themes) 仓库初始化脚本生成。作者可自行修改此 README。*

## 关于页与 RSS

- **关于页**：新建一篇文章，URL（文件名）填全小写 `about`（标题可以叫「关于」），建议打开「不在列表显示」；菜单里「关于」的链接应为 `/post/about`。注意 URL 大小写：填成 `About` 时本地预览（Windows 不分大小写）看似正常，同步到 GitHub Pages（路径大小写敏感）后会 404。
- **RSS**：订阅地址是 `/feed.xml`（旧版 Gridea 的 `atom.xml` 不再生成）。需在「主题 → 个性化」里打开「生成 RSS」开关并保存，重新发布后 output 根目录会出现 `feed.xml`；开关关闭时页脚不显示 RSS 图标。
