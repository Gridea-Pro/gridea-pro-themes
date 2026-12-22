# Material

![Material 预览](assets/media/preview.png)

Material Design 卡片风个人博客主题（Paradox 方案）：左侧抽屉导航、首页 daily-pic + something-else 双卡与粉色搜索 FAB、右侧 Amos 小工具栏（问候卡 / 站点统计 / 标签云）、大封面文章卡、圆钮分页。

## 来源与授权

- Halo 版：[chengzhongxue/halo-theme-material](https://github.com/chengzhongxue/halo-theme-material)（作者困困鱼，v1.1.2；仓库未附 LICENSE 文件，README 徽章声明 GPL v3.0）
- 最初出处：Hexo 主题 [iblh/hexo-theme-material](https://github.com/iblh/hexo-theme-material)（GPL-3.0，灵感来源 Amos）
- 本移植由 **Loria** 完成，继续以 **GPL-3.0** 发布（见 `LICENSE`），保留原版权鸣谢。
- 原主题打包的图片 / 图标 / 字体授权不明，未随主题分发：图标为自绘 inline SVG；daily-pic、抽屉背景图、首页 Logo 改为可配置图片，留空显示主题色渐变 / 内置图形；字体为 Roboto + 系统中文字体栈。

## 页面与组件

- 页面：首页、博客列表、文章、归档、瞬间（闪念）、标签 / 标签详情、分类 / 分类详情、友链、关于、404
- 特殊页（原主题插件页，保留为自定义页面 + 外部 JSON 数据源）：
  - `/photos/` 图库、`/douban/` 豆瓣、`/equipments/` 装备
  - 在主题设置「特殊页」填写外部 JSON 地址即可接入；未配置时显示带「示例」标注的示例数据（可关），关掉后显示优雅空状态。不硬编码任何人的外部源地址 / 账号。
- 组件：全局搜索（`/api/search.json`，首页 FAB / 抽屉入口 / Ctrl+K / 斜杠）、分页、上一篇 / 下一篇、相关文章、文章目录、闪念热力图（PC 53 周 / 移动月度条形）+ 标签筛选、评论（接入 Gridea Pro 标准评论服务，未配置不渲染）、深色模式（原主题无，按 #31353A 推导补齐：跟随系统 / 浅色 / 深色，记忆选择）、二级菜单、RSS。

## 特殊页数据源结构

接口返回 JSON 数组（或 `{ "items": [...] }`），字段如下：

```jsonc
// /photos/ 图库
[{ "title": "阳台的清晨", "image": "https://example.com/a.jpg", "date": "2026-01-01" }]

// /douban/ 豆瓣（type: book | movie | music，rating 0-5）
[{ "title": "书名", "cover": "https://example.com/c.jpg", "type": "book",
   "rating": 5, "note": "短评", "date": "2026-01-01", "link": "https://example.com" }]

// /equipments/ 装备
[{ "name": "设备名", "image": "https://example.com/d.jpg", "category": "桌面",
   "description": "一句话介绍", "link": "https://example.com" }]
```

把 JSON 放在任意可公开访问的地址（自己的静态站、对象存储、Gist raw 等），把 URL 填进主题设置即可。跨域时需数据源允许 CORS。

## 配置

主题设置分组：基础（作者名 / 抽屉背景图 / 关于页正文）、首页（Logo 图 / 每日一图 / 链接 / 标语）、样式（主题色 / 链接色 / 默认外观）、功能（搜索 / 热力图）、文章页（目录 / 相关文章）、特殊页（三个数据源 + 示例开关）、页脚、高级（自定义 CSS / Head / Body 末尾 HTML）。默认值即原主题长相，零配置可用。

## 与原主题的差异 / 修复的 bug

- 补齐：归档、分类 / 分类详情（原主题缺）、瞬间页（原 TODO 未做，含热力图）、暗色模式、全局搜索改走 Gridea `/api/search.json`（原依赖 Halo 搜索插件）、评论改走 Gridea 标准评论服务。
- 修复原 bug：`.mdl-button` 的 `font-family` 声明写坏（裸字体列表、无属性名，整条失效）；重复 viewport 且 `user-scalable=no`（无障碍问题，移植版去掉）；随机缩略图脚本指向不存在的 `/img/random/material-*.png`（移植版无封面不渲染媒体区）；移动端 daily-pic 卡白边（移植版透明卡底）。
- 未移植：zdog 可拖动 logo（改静态 Material 图形，可换 Logo 图）、AOS / SmoothScroll / jQuery / MDL 运行时（改原生 JS + CSS，视觉不变）、分享菜单（something-else 卡右下改为标签 + 外观切换）、最新评论小工具（无静态等价物，右侧栏保留问候卡 / 站点统计 / 标签云）。
- 清除原作者硬编码：作者名、社交链接、备案、统计与评论地址均已配置化或移除。

## 验证

- `validate_syntax.py` 0 错误；本机真实渲染器（`--gridea-pro`）青禾 fixture rich + 空站点各 15/15 页 PASS，无 fallback-banner、无残留模板标签。
- PC / 移动 × 浅 / 深四态截图自查无溢出。
