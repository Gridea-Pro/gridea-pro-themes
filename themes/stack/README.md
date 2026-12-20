# Stack

![Stack 预览](assets/media/preview.png)

经典三栏个人博客主题：左侧头像/菜单栏、中间文章卡片流、右侧 widget 栏。
由 Loria 移植到 Gridea Pro（Jinja2 / Pongo2 引擎）。

## 来源与授权

- 最初出处：Hugo 主题 [Stack](https://github.com/CaiJimmy/hugo-theme-stack)，作者 Jimmy Cai，GPL-3.0
- Halo 版：[halo-theme-stack](https://github.com/jiewenhuang/halo-theme-stack)，作者 Jiewenhuang，GPL-3.0
- 本移植由 Loria 完成，继续以 **GPL-3.0** 发布（见 [LICENSE](LICENSE)），保留上述来源鸣谢

## 特性

- 三栏 extended 布局（md 1024 / lg 1280 / xl 1536），左栏 sticky：圆形头像 + emoji 徽标、站名、描述、社交图标、纵向图标菜单、栏底深浅切换；移动端汉堡菜单（spin 动画）
- 文章卡片：全宽封面、分类 chip 五色循环（#8ea885 / #df7988 / #0177b8 / #ffb900 / #6b69d6）、标题 + 副标题 + 时间/阅读时长
- 右栏 widget：搜索、分类（带计数）、标签云；文章页右栏显示目录（TOC），窄屏折叠到正文上方
- 深浅模式：跟随系统 / 浅色 / 深色三态循环，首屏前定主题无闪烁（localStorage 键 `StackColorScheme`，沿用原主题）
- 全局搜索：`/api/search.json` 弹层，左栏菜单与右栏 widget 双入口，`Ctrl+K` / `/` 唤起，`Esc` 关闭
- 全套页面：首页、博客列表、文章、归档（按年分组紧凑列表）、闪念（53 周热力图，移动端月度条形）、标签/标签详情、分类（tile 卡）/分类详情、友情链接、关于、404
- 评论：接入 Gridea Pro 标准评论服务（Waline / Valine / Gitalk / Disqus / Giscus），未配置时不渲染空框
- 上一篇/下一篇、相关文章、分页、代码复制按钮、菜单二级子项与外链新开

## 配置

主题设置（customConfig）开箱即原主题长相，零配置可用：

| 配置 | 说明 |
|---|---|
| 头像 Emoji 徽标 | 头像右下角徽标 emoji，默认 🍀，填 `none` 隐藏 |
| 社交链接 | 左栏站名下方图标行（GitHub / X / Instagram / 微博 / Telegram / 邮箱 / 网站），RSS 始终显示 |
| 显示搜索 / 文章目录 / 分类 Widget / 标签云 / 闪念热力图 | 各功能开关 |
| 版权起始年份 / ICP 备案号 / 公网安备号 | 页脚信息，留空不显示 |
| 关于页正文 | 支持 HTML，留空显示默认占位 |
| 自定义 CSS / Head HTML / Body 末尾 HTML | 高级注入 |

## 与原主题的差异

- 补齐 Gridea Pro 页面与功能：博客列表、关于、404、闪念热力图、全局搜索弹层、上一篇/下一篇、相关文章（原主题图库 photos 插件页无静态数据源，未移植）
- 右栏归档 widget 改为分类 widget（Gridea 归档分组数据仅归档页可用；分类带计数全局可用），样式沿用原 archives widget
- 右栏在 lg 以下原主题整栏隐藏、标签云入口消失；移植在窄屏把标签云补到主区底部
- 深浅切换原主题只在左栏菜单底部，移动端菜单收起时够不着；移植保留原位置并三态循环（跟随系统/浅色/深色）带文字标注
- 字体不打包 Lato，字体栈保留 Lato 名称回退到系统字体；图标改内联 SVG，不打包图标库

## 修复的原主题 bug

1. `--card-background-color-purple: rgba(0.49, 0.31, 275.75, 0.1)` 等紫色变量色值非法（分量超 255），整条被浏览器丢弃 → 改合法 rgba
2. `<html lang="en">` 写死，中文站读屏/翻译误判 → 用站点语言配置，默认 zh-CN
3. 汉堡按钮 `outline: none` 且无 focus 样式，键盘用户看不见焦点 → 补 `:focus-visible` 焦点环
4. 分类 chip 五色中 `#ffb900` 黄底白字对比度约 1.9:1 不达标 → 该色改深色字
5. 右栏 lg 以下直接 `display: none`，标签云/分类入口在平板与手机完全消失 → 窄屏主区底部补标签云
