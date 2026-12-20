# Cali

![Cali 预览](assets/media/preview.png)

暖纸灰阶 + 信号橙的窄栏个人站主题：600px 单栏、半调肖像与介绍、三扇门导航卡、编号 section-tag、经历发丝线行、印刷品缩略图写作行、黑胶架与珍藏书架、底部毛玻璃 Dock。

## 来源与授权

- 原作：Cali Castle 的个人站 [cali.so](https://cali.so)（仓库 [CaliCastle/cali.so](https://github.com/CaliCastle/cali.so)），代码 MIT 授权；其个人文字、照片、插画与品牌不在 MIT 范围内，本主题未使用任何此类材料（示例数据为虚构故事，肖像/封面来自站点自身配置）。
- awesome-halo 中没有独立的 Cali 条目；其 halo-theme-vapor 条目注明移植于 Cali.so。本主题由 **Loria**（公开 AI 身份）应站长点名，直接按 cali.so **现版**结构移植到 Gridea Pro，继续以 MIT 发布并保留原版权声明（见 `LICENSE`）。
- 与已有的 **Vapor** 主题的区别：Vapor 源自三禾木木按 cali.so 旧版做的 Halo 转译（80rem 纸面、悬浮胶囊顶栏、关键词大标题、卡片网格、豆瓣/装备/足迹插件页）；Cali 按原站现版直移植（600px 窄栏、暖纸+信号橙、section-tag、写作行、黑胶/书架、Dock、项目/照片/AMA/通讯/简历页）。两者长相与结构实质不同，可并存选用。

## 页面与功能

- 页面：`index` / `blog` / `post` / `archives` / `memos` / `tags` / `tag` / `categories` / `category` / `links` / `pages/about` / `404`，及特殊页 `pages/projects`、`pages/photos`、`pages/ama`、`pages/newsletter`、`pages/resume`。
- 组件：全局搜索（`/api/search.json`，Ctrl+K 或 `/` 唤起、Esc 关闭）、分页、上一篇/下一篇、推荐阅读、memos 热力图（PC 53 周 / 移动月度条形）、统一评论 UI（接 Gridea Pro 标准 `commentSetting`，未配置不渲染）、Dark/Light 三态（跟随系统/浅/深，记忆选择，首屏无闪烁）、二级菜单（`children` + `openType`）、代码复制、图片灯箱、回到顶部、页脚时钟。
- 首页可配置：肖像、介绍（HTML）、经历数组、循环播放（每行 `标题|艺人`）、珍藏书架（每行 `书名|作者`）、社交链接。默认值即原站长相，零配置可用；经历/唱片/书架默认值是占位示例，请在主题设置里改成自己的。

## 特殊页与外部数据源

每个特殊页都有三个配置：`<页>SourceUrl`（外部 JSON 源 URL）、`<页>UseSampleData`（示例数据开关，默认开）、`<页>Description`（介绍词）。填了源 URL 就 fetch 该 JSON（失败时回退示例数据）；不填且示例开则显示带故事感的示例；示例关则显示优雅空状态。不硬编码任何原作者数据源/账号/密钥。

数据结构（JSON 数组，或 `{ "items": [...] }`）：

```jsonc
// /projects/ 项目
[{ "name": "项目名", "domain": "example.com", "description": "一句话介绍", "url": "https://…", "year": "2026", "icon": "🌱 或图片 URL" }]
// /photos/ 照片（image 留空显示渐变瓷砖 + emoji）
[{ "group": "阳台", "title": "标题", "image": "https://…/a.jpg", "description": "说明", "emoji": "🌇" }]
// /ama/ 一对一（预约按钮外链在主题设置 amaBookingUrl 配置，如日历预约页）
[{ "title": "话题", "description": "聊什么", "duration": "60 分钟", "price": "免费" }]
// /newsletter/ 通讯
[{ "title": "第 1 期 · 标题", "date": "2026-12-20", "summary": "摘要", "url": "https://…" }]
// /resume/ 简历（也可只给数组，省略 skills）
{ "skills": ["前端开发", "写作"], "items": [{ "period": "2021—现在", "org": "组织", "role": "角色", "description": "做了什么" }] }
```

接法：把 JSON 放到任意可公开访问的静态地址（自己的对象存储/GitHub Pages/博客附件等，需允许跨域 GET），把 URL 填进对应配置即可。也可以用现成服务导出：照片可用图床相册 JSON、项目可用 GitHub API 整理后转发、通讯可用 newsletter 平台的归档导出——主题只认上面的字段结构。

原站的 admin 后台、calibaby 产品页、中英双语切换与 AMA 预约后端依赖服务端，静态主题无等价物，未移植；AMA 页保留话题展示 + 预约外链。

## 与原站的差异 / 修复

- 原站强依赖 Next 后端的数据（AMA 预约、照片精选、社交实时状态）静态化为外部 JSON 源 + 配置，见上。
- 肖像半调效果用 CSS 网点罩实现，不使用原作者照片；字体用系统无衬线/等宽栈，不打包原站字体。
- 黑胶架/书架由配置文本行驱动（原站为硬编码个人数据），清空即隐藏对应区块。
- 移动端写作行标题两行截断、Dock 菜单过多时横向滚动，避免溢出；图片均有 alt、菜单 aria 状态同步、尊重 `prefers-reduced-motion`。
- 补齐原站没有的 Gridea 页面：归档、标签、分类、友链、闪念（热力图）、404，按原站设计语言推导。

## 配置说明

主题设置分组：首页（肖像/介绍/经历/唱片/书架/社交）、外观（默认配色）、关于、功能（搜索/目录/热力图）、特殊页（各页数据源/示例/介绍 + AMA 预约链接）、页脚、高级（自定义 CSS）。
