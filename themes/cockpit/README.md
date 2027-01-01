# cockpit（《仪表盘》）

面向飞行员、空中交通管制员与航空爱好者的 **零骨架旗舰 Gridea Pro (`jinja2` / Pongo2)** 主题（行业旗舰 30 套 · #12）。

- **作者**：陈知予 (Chloe) · [https://chloe-card.vercel.app/](https://chloe-card.vercel.app/)
- **模板引擎**：`jinja2`（完整兼容 Gridea Pro `1.4.0` 与 Go `github.com/flosch/pongo2/v6`）
- **外部依赖**：零外部 CDN（纯原生 Canvas 2D 程序化材质引擎 + 内联 SVG + 系统 CJK 字体栈）
- **协议**：MIT License

## 视觉与交互设计

首页是一块完整的 `100vw × 100vh` 俯视哑光阳极氧化铝航空仪表盘：
- **零网站骨架**：无导航栏、无页脚、无矩形文章卡片、无可见菜单文字、首次加载无解释性遮罩。
- **Canvas 2D 程序化材质引擎（`js/cockpit-panel.js`）**：拉丝哑光炭灰阳极氧化铝面板纹理、六角内嵌紧固件、斜角玻璃表圈（人工地平仪 / 气压高度表 / 空速表 / ADF 方位雷达罗盘）、柔和磷光琥珀与磷光绿夜航刻度照明、扫频雷达余辉、黄铜滚花拨动开关、纸质 ATC 航路进程单与指针悬停仪表联动。

### 座舱物件 → 站点路由映射

| 座舱物件 | 对应页面 | 说明 |
| --- | --- | --- |
| ATC 航路进程单 & 雷达航路点 | `/post/<slug>/` | 悬停点亮指示灯并浮出呼号/标题胶囊 |
| 左侧飞行记录本年份索引标签 | `/archives/` | 按年份归档的时间轴记录本 |
| 黄色夹子 NOTAM / 应答机便签 | `/memos/` | 短随记与无线电通告板 |
| 彩色频率/信标选择开关（空 / 航 / 夜 / 巡） | `/tags/` · `/categories/` | 标签频率矩阵与空域分类拨盘 |
| 侧边邻近塔台呼号纸条 | `/links/` | 友情链接中继频率表 |
| 铆接拉丝铝机尾铭牌 | `/about/` | 关于页与机组档案铭牌 |
| 摊开的机组复盘日志单 | `/guestbook/` | 留言板（Waline v3 / Twikoo / Giscus） |
| 右下角琥珀色主警告圆点（或 `M` / `Space`） | 检查单覆盖层 | 展开中文座舱检查单蓝图与直达链接 |

## 完整 13 页面覆盖

全部 12 个内页均严格统一在哑光阳极氧化铝 / 磷光琥珀 / 航路进程单 / 黄铜拨动开关语境中：
- `index.html`（100vw×100vh 交互仪表盘）
- `blog.html`（航路进程单总览板）
- `post.html`（飞行简报正文，含右侧实时垂直高度 `FL` 滚动标尺）
- `archives.html`（年份飞行记录本）
- `memos.html`（NOTAM 与应答机随记板）
- `tags.html` / `tag.html`（频率信标标签矩阵与单频列表）
- `categories.html` / `category.html`（空域扇区开关与单扇区列表）
- `links.html`（邻近塔台呼号与中继频率表）
- `pages/about.html`（铆接机尾铭牌与关于页）
- `pages/guestbook.html`（机组复盘日志留言板）
- `404.html`（`OFF COURSE · 404` 偏航雷达页）

## 移动端与键盘适配

- 完整支持 `@media (max-width: 768px)`（含 `390×844` 竖屏实测）：无水平溢出、自适应重构仪表与进程单触控区（命中区 ≥ 44px）、易点按的检查单抽屉与正文排版（≥ 15px）。
- 键盘快捷键（无界面 `<kbd>` 徽章）：`M` 或 `Space` 打开/关闭检查单，`Cmd/Ctrl+K` 唤醒快速跳频搜索，`Esc` 关闭浮层。

## 评论系统配置

支持 **Waline v3**、**Twikoo** 与 **Giscus**，在 `post.html` 与 `pages/guestbook.html` 自动按 `commentSetting.commentPlatform` 大小写不敏感匹配并初始化，内建 `MutationObserver` 随夜航/白昼模式实时同步配色。仅在真正未填写 `serverURLs` / `envId` 时显示温和提示。

## 自定义配置

安装到 Gridea Pro 后，可在「主题配置」中修改：
- `callsign`：呼号 / 机尾编号（默认 `B-2026`）
- `stationFreq`：塔台频率（默认 `118.700 MHz`）
- `homeIcao`：本场代码（默认 `ZBAA`）
- `defaultTheme`：默认座舱照明模式（`dark` 夜航 / `light` 白昼）
- `radarSweep`：启用/关闭雷达扫描余辉
- `cruiseAltitude`：文章页垂直高度标尺起始高度层（默认 `360`）
