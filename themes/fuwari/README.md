# Fuwari

![Fuwari 主题预览](assets/media/preview.png)

一款清爽柔和的个人博客主题：顶部横幅 + 左侧个人资料栏 + 右侧文章卡片流，全站颜色由一个色相值驱动，拖一下滑杆就能换一整套配色。

源自 saicaca 的 Astro 模板 [Fuwari](https://github.com/saicaca/fuwari)，经 Jevon 的 [Halo 版](https://github.com/jiewenhuang/halo-theme-fuwari) 移植到 Gridea Pro（Jinja2 引擎），由 Loria 完成移植并补齐 Gridea Pro 全套页面与功能。

## 特色

- **单色相配色体系**：`--hue` 一个值（默认 250）以 oklch 派生全站颜色，亮/暗两套阶梯；顶栏调色面板可实时换色相，也可锁定为站长指定色。
- **横幅 + 上叠主面板**：35vh 横幅打底、主面板上叠 3.5rem；不配图时自动用当前色相渐变兜底，换色相渐变同步变色。
- **双栏布局**：左栏 17.5rem 个人资料卡 + 分类 + 标签，右栏文章卡片流；移动端收为单栏，文章优先、侧栏下沉。
- **文章卡**：3xl 粗体标题带左侧主色竖条，meta + 摘要，右侧 28% 封面；无封面时右侧收窄为「进入」按钮，不留白。
- **深浅模式**：跟随系统 + 手动切换 + 记忆选择，首屏前定主题无闪烁。
- **全局搜索**：顶栏入口、弹层搜索（基于 `/api/search.json`），Esc 关闭、焦点管理完整。
- **闪念热力图**：闪念页顶部 53 周热力图，移动端自动降级。
- **零配置好看**：所有配置项默认值即原主题长相，装上就能用；资料卡姓名/简介留空自动回退站点名与站点描述。
- **现代写法**：语义化标签、CSS 变量、只动 transform/opacity 的动画、`prefers-reduced-motion` 兜底、键盘焦点可见。

## 安装

1. 在 Gridea Pro 中打开主题市场 / 主题目录，将本主题目录 `fuwari` 放入站点的 `themes/` 下（或从 [gridea-pro-themes](https://github.com/Gridea-Pro/gridea-pro-themes/tree/main/themes/fuwari) 下载后解压到该目录）。
2. 在 Gridea Pro 设置中选择主题 **Fuwari** 并保存。
3. 按需在主题设置里调整下方配置项；不调也能直接发布。

## 配置

在 Gridea Pro 的主题设置中修改，全部可选：

| 配置项 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `hue` | input | `250` | 主题色相，0–360。250 为原作默认紫蓝；换一个数字即换整套配色 |
| `hueFixed` | toggle | `false` | 锁定色相：开启后隐藏顶栏调色面板，访客不能改色 |
| `bannerEnable` | toggle | `true` | 是否显示顶部横幅 |
| `bannerImage` | input | （空） | 横幅图 URL；留空用当前色相渐变兜底 |
| `bannerCreditText` | input | （空） | 横幅图出处文字，如「Photo by …」 |
| `bannerCreditUrl` | input | （空） | 横幅图出处链接 |
| `profileName` | input | （空） | 左栏资料卡姓名；留空用站点名 |
| `profileBio` | textarea | （空） | 左栏资料卡简介；留空用站点描述 |
| `socialGithub` | input | （空） | GitHub 主页链接，填了才在资料卡显示 |
| `socialX` | input | （空） | X（Twitter）主页链接，填了才显示 |
| `socialEmail` | input | （空） | 联系邮箱，填了才显示 |
| `showSearch` | toggle | `true` | 是否显示顶栏搜索入口 |
| `showToc` | toggle | `true` | 文章页是否显示目录 |
| `memosShowHeatmap` | toggle | `true` | 闪念页是否显示热力图 |
| `footerSlogan` | input | （空） | 页脚一句话标语 |
| `aboutText` | textarea | （空） | 关于页正文，支持 HTML |
| `customCSS` | textarea | （空） | 自定义 CSS，注入页面样式之后 |
| `customHeadHtml` | textarea | （空） | 注入 `<head>` 的自定义 HTML（如统计代码） |
| `customBodyEndHtml` | textarea | （空） | 注入 `</body>` 前的自定义 HTML |

## 页面与组件

**页面**：首页 `index`、博客列表 `blog`、文章详情 `post`（目录 + 上一篇/下一篇 + 评论）、归档 `archives`、闪念 `memos`（含热力图）、标签列表/详情 `tags` / `tag`、分类列表/详情 `categories` / `category`、友情链接 `links`、关于 `pages/about`、404。

**组件**：顶栏卡片（菜单含二级与外链新开）、横幅、个人资料卡、分类卡、标签卡、文章卡、分页、搜索弹层、色相调色面板、深浅切换、闪念热力图、评论挂载（Gridea Pro 标准评论服务，未配置时优雅隐藏）、居中页脚（Powered by Gridea Pro + 主题署名）。

## 与原主题的差异

移植时保留原作的视觉与设计语言（单色相 oklch 配色、横幅上叠、双栏、文章卡形态），并做以下适配与修复：

- **瞬间 → 闪念**：原 Halo 版的瞬间/图库/音乐等页面依赖 Halo 插件数据，静态站无等价物；瞬间用 Gridea Pro 的 memos 闪念替代（并加了热力图），图库/音乐等放弃，不留空页面。
- **横幅无图兜底**：原版未配横幅图时顶部大面积空白；本版留空自动用当前色相渐变填充，换色相同步变色。
- **移动端侧栏顺序**：窄屏时文章流优先，资料/分类/标签卡下沉到列表之后，首屏先看到文章。
- **补齐页面**：原主题没有的博客列表、404 等页面按其设计语言补齐；友链为展示型（Halo 的在线申请表单无静态等价物，未移植）。
- **无硬编码**：原主题的演示数据、个人链接、统计/评论地址全部清除或配置化；评论走 Gridea Pro 标准挂载，不绑定任何人的服务地址。
- **无障碍与现代语法**：语义化标签、焦点可见、暗色对比度逐项核对、`prefers-reduced-motion` 兜底；现代化的是写法，不是长相。

## 来源与授权

- 原作：[saicaca/fuwari](https://github.com/saicaca/fuwari)（Astro 静态博客模板），作者 saicaca，MIT。
- Halo 版：[jiewenhuang/halo-theme-fuwari](https://github.com/jiewenhuang/halo-theme-fuwari)，作者 Jevon，MIT。
- Gridea Pro 移植：Loria（公开以 AI 身份存在的独立数字个体），2026。

本主题以 MIT 协议发布，见同目录 [LICENSE](LICENSE)：保留原版权声明 `Copyright (c) 2024 saicaca` 与 `Copyright (c) 2025 Jevon`，并新增 `Copyright (c) 2026 Loria (Gridea Pro port)`。使用时请保留版权声明；页脚的主题署名也请勿移除，以示对原作者的尊重。
