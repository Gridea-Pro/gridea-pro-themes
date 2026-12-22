# Inkstone（砚）

![Inkstone preview](assets/media/preview.png)

为长文阅读、慢速写作、中英排版而生的极简 Gridea Pro 主题。暖白纸面 + 朱砂红、220px 右对齐粘性侧栏、15px/1.7 衬线长读排版、右缘 Notion 式刻度目录、沉浸阅读、⌘K 搜索，以及可选的文章小人——站在正文文字行上散步，全年 16 套节日皮肤按日期自动换装。

## 来源与授权

- 原主题：[Inkstone](https://github.com/BerBai/inkstone)，作者 Jason（BerBai），MIT，Demo https://inkstone.125520.xyz
- 文章小人引擎上游：[mapuchuu/little-guy](https://github.com/mapuchuu/little-guy)（Matthew Chu，MIT）；皮肤、日历与配饰为 Inkstone 的扩展
- 字体：Noto Serif SC（Google）+ LXGW WenKai Lite（Lin Xiang Wei），SIL OFL 1.1，随主题打包 latin + cjk-common 分片（cjk-ext 回退系统衬线，见下）
- 由 Loria 移植到 Gridea Pro，继续以 MIT 发布，保留原版权鸣谢。完整授权见 `LICENSE` 与 `THIRD-PARTY-LICENSES.md`
- 原站 favicon「砚」印章、微信二维码、测试素材未打包

## 保留的设计细节

- 双栏骨架：`.shell` 220px 侧栏 + 48px gap、max 1100px、padding 48px；侧栏 sticky、全部右对齐、导航 `·` 后缀、动作图标沉底；≤1023px 变两行顶栏 +「更多」菜单
- 设计令牌逐值照抄：亮/暗 11 色（朱砂红 `#b91c1c` / 暗 `#f87171`）、四套字体栈、字号/行高/间距/圆角/阴影/动效；prose 15px 与全局标题阶是两套，不合并
- CJK 排版：字数/阅读时长（引擎 stats）、tabular-nums、text-wrap balance/pretty、楷体 deco 做 meta/摘要/图注；中文引用取消合成斜体（修正原主题不一致）
- 右缘刻度 TOC：折叠 48px 只露刻度（H2 24 / H3 16 / H4 10px），hover 展开 240px，scrollspy 高亮，≥2 标题才出现
- 沉浸阅读：侧栏书本图标进入，隐藏侧栏与 TOC，Esc 退出
- 搜索：⌘K/Ctrl+K 模态，↑↓ 选择、Enter 打开、Tab 焦点陷阱、最近搜索 5 条；索引改接 Gridea `/api/search.json`（原 Pagefind 索引不在主题内且子路径会坏，见差异）
- 深色：跟随系统 + 手动切换持久化（`localStorage["theme"]`，与原主题同键名）+ `themechange` 广播（小人/图表跟随）
- 双语 UI：主题设置「界面语言」中/英整套文案；填「另一语言站地址」后侧栏出现中/A 切换图标并输出 hreflang
- 代码：复制按钮、超 400px 折叠展开、GitHub 亮/暗高亮色板（映射到 hljs 类名）；图片 lightbox；外链 ↗
- 文章小人（默认关，主题设置开启）：整目录移植原 JS（34 文件），逐字 Range + 离屏 canvas 墨迹扫描站字顶、日常六动作、戳/拖/双击/受惊、围巾物理、reduced-motion 支持；16 套皮肤——日常、元旦、春节、元宵、情人节、清明、劳动节、儿童节、端午、七夕、中秋、国庆、重阳、万圣夜、冬至、圣诞（12-20~12-26 红白帽+红围巾+帽尖金铃铛）——农历/节气/公历自动换装，冲突按原优先级（如冬至当天优先于圣诞）；演示页 `/little-guy/` 可预览全部皮肤与动作；运行时 API `window.inkstoneLittleGuy`

## 页面与组件

首页（最近 5 篇行列表）/ 文章列表（badge 卡片）/ 文章（meta 行、上下篇双卡、相关文章、评论）/ 归档（按年行列表）/ 闪念（热力图 + 标签筛选）/ 标签云 / 单标签 / 分类 / 单分类 / 友链 / 关于 / 404，外加特殊页 `/little-guy/`（小人演示）与 `/shortcodes/`（短代码参考，活渲染示例）。

评论接入 Gridea Pro 标准评论服务（Waline/Valine/Gitalk/Disqus/Giscus），未配置不渲染空框，不硬编码任何人的服务地址。

## Shortcode 映射（27 个 + 公式/图表）

Gridea 的 Markdown 管线不支持 Hugo shortcode 语法。等价分三档：**A** 纯 HTML/CSS 片段（在 Markdown 里粘 HTML，主题 CSS 已备）；**B** `data-*` 增强（主题 JS 扫描初始化，CDN 按需加载、版本锁定）；**C** 外部 JSON 数据源（主题设置填 URL，示例开关 + 空状态）。参考页 `/shortcodes/` 有活示例。

| 原 shortcode | 等价写法 |
|---|---|
| admonition（12 类） | A：`<div class="shortcode-admonition shortcode-admonition-tip"><p class="shortcode-admonition-title">提示</p><div class="shortcode-admonition-content">…</div></div>`，类名换 note/abstract/info/tip/success/question/warning/failure/danger/bug/example/quote；foldable 用 `<details class="shortcode-admonition …"><summary class="shortcode-admonition-title">…</summary>…</details>` |
| callout | A：`<div class="callout callout-note"><p class="callout-title">注意</p><p>…</p></div>`（note/tip/warn/danger） |
| flex / flex-item | A：内联 style 的 flex 容器/子项片段 |
| tab / tab-item | A/B：`<div data-tabs>` 内 radio+label+`data-tab-panel` 结构（见参考页），纯 CSS 切换 |
| details | A：原生 `<details><summary>…</summary>…</details>` |
| highlight | A/B：普通围栏代码块（复制/折叠自动加）；标题行写在代码块前一行文字 |
| include / include-code | 不做运行时文件包含（安全）：把 HTML/代码直接粘进文章 |
| copy-to-clipboard | B：`<button data-copy-text="要复制的内容">复制</button>`，原生 clipboard，无 CDN |
| pseudocode | B：`<pre data-pseudocode>…</pre>` 或 ` ```pseudocode ` 代码块，按需加载 pseudocode.js（锁版 2.4.1，原主题未锁版已修正） |
| button | A：`<a class="shortcode-button" href="…">…</a>` |
| pullquote | A：`<blockquote class="pullquote"><p>…</p><cite>— 作者</cite></blockquote>` |
| rating | A/B：`<span data-rating="4"></span>`（JS 算填充）或手写 `--rating-pct` |
| figure | A：Markdown 图片自动同款；或 `<figure class="figure"><img><figcaption>…</figcaption></figure>` |
| image-compare | B：`<div data-compare><img data-compare-before><img data-compare-after></div>`，自写滑杆（去 CDN） |
| gallery | C：主题设置「画廊数据源」填 JSON URL，结构 `[{src,alt}]` 或 `{items:[...]}`；未配置显示示例/空状态 |
| video | B：原生 `<video controls src="…" poster="…">`，不引 Video.js |
| youtube / bilibili | A：16:9 iframe 嵌入片段（`youtube.com/embed/ID`、`player.bilibili.com/player.html?bvid=…`） |
| song | B：`<div data-song="歌曲ID" data-server="netease" data-type="song"></div>`，按需加载 APlayer+MetingJS；`data-api` 可改接口地址。第三方接口可用性与版权风险自担 |
| swiper | C：同 gallery 数据源约定，JSON 驱动；或用 scroll-snap 横滑片段 |
| antv-g2 | B/C：图表配置放外部 JSON/JS 文件引用，不把任意脚本字符串当配置执行；`themechange` 时重绘 |
| iframe | A/B：iframe 片段 + `data-theme-bridge`，白名单 host（codepen/codesandbox/stackblitz/replit）随深浅切换改主题参数 |
| douban-card | A：静态卡片片段（数据作者填，不调豆瓣 API，原主题亦然） |
| wechat-qr | A：hover 出二维码浮层片段，图片地址作者自备（原站真二维码未打包） |
| mermaid 代码块 | B：` ```mermaid ` 代码块，按需加载 mermaid 11.14.0，深浅切换重渲染 |
| markmap 代码块 | B：` ```markmap ` 代码块，按需加载 markmap-autoloader 0.18.12 |
| MathJax 公式 | B：正文含 `$…$`/`$$…$$`/`\(…\)` 时按需加载 MathJax 4 |

CDN 前缀可在主题设置「CDN 镜像」修改（默认 jsDelivr 官方）。

## 配置

主题设置分组：基础（界面语言/另一语言站/寄语/首页引言/关于正文）、样式（朱砂红/默认配色/封面开关）、功能（搜索/闪念热力图）、文章页（TOC/相关）、文章小人（开关/日历/手动皮肤/时区/尺寸/精力/冒险/拖拽/减少动态）、特殊页（画廊数据源/示例开关）、页脚、高级（CDN 镜像/自定义 CSS/Head/Body）。

## 与原主题的差异

- 搜索索引：Pagefind → Gridea `/api/search.json`（模态 UI/快捷键/历史逐项保留）；修原主题子路径部署搜索 404
- 双语：Hugo 同站双语文章配对 → 界面语言配置 + 另一语言站链接（Gridea 单站模型，不假装配对）
- shortcode：Hugo 语法 → 上表 A/B/C 等价（不假装 1:1）；include 类不做运行时文件包含
- 字体只打包 latin + cjk-common（约 2.2MB），cjk-ext 回退系统衬线（原主题靠构建后子集化，Gridea 无此步骤）
- 补齐 Gridea 页面：闪念+热力图、友链、分类、评论挂载；封面为可选开关（默认关，原主题无封面概念）
- 修原 bug：shortcode CSS 暗色半路（tab/swiper/song/rating/douban 只有系统一路）统一走 token/`data-theme`；font-gate 死代码删除；pseudocode 锁版；中文引用合成斜体取消；callout 未知 type 无图标问题在参考页只用四类
- 页脚署名改为站点作者 + Inkstone 移植鸣谢；favicon 用站点自己的

## 验证

- `validate_syntax.py` 23 模板 0 错误 0 警告
- 真实渲染器 + 《青禾的阳台》fixture rich / 空站点各 14/14，无降级视图、无残留标签
- PC/移动 × 浅/深四态截图实看无溢出
- 小人断言：日期→皮肤映射 10 例（圣诞区间、冬至优先、元旦、情人节、万圣夜、儿童节等）全过；16 套皮肤清单核对
