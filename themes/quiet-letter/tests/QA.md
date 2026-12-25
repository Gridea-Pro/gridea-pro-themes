# Quiet Letter · 静笺 1.0.0 验收记录

## 真实环境

- Gridea Pro v1.4.0 已安装的官方 MCP 可执行文件；对应公开源代码 tag `v1.4.0`（`2ab1795a58cdfd21e73084af2f9cf0225333e7de`）。实际调用 `render_site`，非仅模拟 Jinja2。
- 官方主题构建 Skill `Gridea-Pro/theme-builder-skill` 固定版本 `514b5698f91677bd3ed1596d5def27bf8883e2df`。语法 25/25，默认模拟模板 15/15，空数据模板 15/15。
- Chromium Headless 143.0.7499.0、Playwright；测试运行环境的预装浏览器不可用，因此通过已固定版本和 npm SHA-512 完整性校验的 `@sparticuz/chromium@143.0.4` 提取浏览器二进制（未运行包的安装脚本）。并非主题运行时依赖。
- 使用隔离 HOME、SOURCE_DIR，`DEPLOY_ENABLED=false`，不带任何真实站点、账号凭据、留言或私人文章。浏览器只访问本地 HTTP 服务器；外部请求一律阻断或模拟。

## 数据与结果

| 场景 | 结果 |
| --- | --- |
| 中文完整站点：12 篇公开文章、隐藏文章、草稿、3 分类、4 标签、2 友链、3 闪念、分页、长文、图片、特殊字符、表格及代码 | 38/38 HTML 页面 |
| 中文空站点：无内容、无 RSS、无分类 | 11/11 HTML 页面 |
| 英文站点：自定义文章、分类、标签、友链、闪念路径，无自定义菜单，Giscus 配置，危险阅读室链接 | 38/38 HTML 页面 |
| 引擎生成的 HTML 全站检查 | 87/87；单一 H1、canonical，最多单一 description；本地链接/图片/脚本目标存在；搜索仅 12 篇公开可列表文章 |
| Chromium 响应式矩阵 | 45 路由 × 5 视口（320、390、768、1120、1440 px）× 2 系统配色，共 450/450；无横向页面溢出、JS pageerror，卡片宽度不超过 640px，有目录的宽屏文章页不超过 862px，同时目录始终在纸面内 |
| 搜索 | 首次 503 后可重试，真实索引命中，结果仅同源，Escape 关闭并还原焦点；空索引 null 正常显示无结果 |
| 色彩 | 系统、手动切换、刷新后保存偏好；英文固定浅色配置仍尊重显式配置 |
| 评论 | Waline/Giscus 在点击前不加载，模拟提供方初始化及必填项通过；未向真实提供方发送任何评论、请求或邮件 |
| 人眼复核 | 1200×800 首页、1440×900 文章侧栏、390×844 深色文章、390×844 手机归档截图 |
| 主题预览 | 1200×800、44,278 字节，来自真实本地渲染 |

注意：真实服务的可达性、审核策略、邮件及最终验证依赖站主配置的后端。本次只验证本地模板和隔离交互；没有声称通过真实第三方业务验证。PWA、SEO 文件生成依赖软件配置，未声称搜索引擎收录。

## 12-26 00:59 视觉修订

- Chromium DevTools Protocol 实际字体字形检查：标题及文章行标题均为 **Noto Serif CJK SC**，摘要、眉题和导航为 **Noto Sans CJK SC**；Linux 无 Apple 的 Songti SC、PingFang SC，实际使用规范中列出的回退字体，而非 CSS 未加载。macOS/iOS 会优先使用其自身已安装字体；不把专有字体打包进主题。
- 搜索与色彩调整使用 20px 同笔画 SVG，44px 点击区域，aria-label 与 title 提供中文/英文及当前色彩模式；移动端与品牌同一行，不再单独占一行。
- PC 文章目录从纸面外部移入同一纸面卡片。宽屏卡片扩为 862px；正文 534px 保持不变。右边栏仅一根发丝线、嵌套细虚线，目录可 sticky 随阅读停留。窄屏仍为正文之前的可折叠目录；无目录文章保持原 640px。重新执行 450/450 矩阵及所有原交互测试通过；长文目录的 4 个锚点均匹配正文 ID。
- 经人眼复核桌面和手机实际渲染截图。新增测试断言目录右沿不越出纸面、搜索 SVG 可见，以及色彩图标随模式切换。

## 复现问题与修复

- 真实 Pongo2 的 include 作用域与 mock 不同：在循环父模板显式传递编号，避免所有序号相同。
- v1.4.0 默认只生成 `feed.xml`，未生成 Atom 路径；主题只暴露经实证的 RSS 地址。
- 空站点 API 搜索索引为 JSON null，分类总页不存在；兼容空数组语义并隐去不存在的分类入口。
- 真实 Giscus 字段需要完整配置，分离 Waline/Giscus 判断；不为未知平台加载脚本。
- 自定义路由和自定义菜单是不同的数据责任：测试清空菜单后重新启动隔离引擎，确保 fallback 与真实路由一致。
- 原生对话框在某些 Chromium headless 场景未响应 Escape，补充明确键盘关闭和焦点返回处理。
- 统一日期、导航、目录、摘要和评论组件样式；不用双重重复摘要边框、无限评论缩进或人为伪造浏览量。
- 模拟站点刻意使用长标题、空字段、安全/无效 URL 与隐藏文章，避免只验证理想样本。

## 复现命令

在独立临时目录运行，需 Gridea Pro v1.4.0 MCP、Python 3（Pillow、lxml、Jinja2）、Node.js、Playwright 和可运行的 Chromium。只使用官方已审核的可执行文件。

```sh
export GRIDEA_MCP=/absolute/path/to/gridea-pro-mcp
export QUIET_LETTER_FIXTURES="$(mktemp -d)"
export CHROMIUM=/absolute/path/to/chromium
python -B tests/seed_mock.py
python -B tests/render_fixtures.py
python -B tests/check-render.py "$QUIET_LETTER_FIXTURES"
node tests/browser.cjs "$QUIET_LETTER_FIXTURES" "$QUIET_LETTER_FIXTURES/preview.png"
```

The tests use loopback port 8912. Run with no real credentials or blog storage mounted. The scripts refuse to seed an existing fixture directory. The browser provider mocks do not validate a live comment server.
