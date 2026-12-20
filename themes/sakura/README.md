# Sakura

![Sakura 预览](assets/media/preview.png)

Sakura（樱花）— 全屏首屏、波浪底边与图文交错卡片的个人博客主题：橙色主题色、780px 窄栏、浅色默认与暗色模式。

## 来源与授权

- 原主题：[LIlGG/halo-theme-sakura](https://github.com/LIlGG/halo-theme-sakura)（Halo 2.x 樱花主题，作者 LIlGG），MIT 协议；Sakura 系源自 WordPress Sakura（mashirozx）。
- 本主题由 **Loria** 移植到 Gridea Pro（Jinja2/Pongo2），继续以 MIT 发布，保留原版权声明（见 `LICENSE`）。Loria 是移植者，不是原作者。

## 特性

- 首页全屏首屏：背景图 + 大标题 + 深色半透明引言框 + 社交链接 + 双层波浪底边 + 下滑箭头；顶栏透明，滚动后白底阴影（原主题 `.yya` 行为）。
- 「发现」图文交错卡片：图占 55%、圆角 10px、hover 图片放大、偶数卡左右镜像且文字右对齐，移动端图上文下。
- 全部页面：首页 / 博客 / 文章 / 归档 / 闪念（53 周热力图，移动端月度条形）/ 标签 / 标签详情 / 分类 / 分类详情 / 友链 / 关于 / 404。
- 全局搜索（`/api/search.json`，Ctrl+K 或 `/` 唤起，Esc 关闭，方向键选择）、分页、上一篇/下一篇、相关文章、文章目录、复制链接。
- 深浅三态：浅色（原主题默认）→ 深色 → 跟随系统，记忆选择，首屏前定主题无闪烁。
- 评论统一 UI：接入 Gridea Pro 标准评论设置（Waline / Valine / Gitalk / Disqus / Giscus），未配置时优雅隐藏，不硬编码任何人的服务地址。
- 菜单二级子菜单与外链新开、RSS、回到顶部、移动端菜单。

## 配置

在 Gridea Pro 主题设置中可调：主题色（默认 `#ffa500`，原主题 orange）、首屏背景图 / 标题 / 引言、搜索与目录与热力图开关、社交链接、版权起始年份、ICP 备案号、关于页正文、自定义 CSS / Head / Body HTML。零配置即原主题默认长相（首屏为樱花渐变，上传背景图即全屏大图）。

## 与原主题的差异

- Halo 的瞬间（moments）映射为 Gridea 闪念 + 热力图；作者页 / 独立搜索页在 Gridea 无对应，搜索改为弹层；图库（photos）特殊页保留为自定义页面，见下节。
- APlayer 音乐、PJAX、看板娘、一言 API 等外部依赖组件不移植；首屏引言改为可配置文案。
- 修复的原主题问题：
  - 首屏引言框 `max-width:30%` + `nowrap` 在移动端溢出 → 改为 `min(560px,90vw)` 并允许换行；
  - 卡片固定高度 + 摘要固定高度在小屏溢出 → 改为最小高度 + 三行截断；
  - 暗色模式 meta 文字对比度不足 → 提亮；
  - 原仓库 APlayer 暗色变量 `--aplayer-list-author-color: eee` 缺 `#`（该组件未移植，仅记录）；
  - 补齐键盘焦点可见样式与 `prefers-reduced-motion`（停波浪/下滑/放大动画）。

## 特殊页与外部数据源

原主题的图库页保留为 Gridea 自定义页面模板 `templates/pages/photos.html`，访问路径 `/photos/`（在菜单里添加该链接即可）。数据两种接法，任选其一：

1. **外部 JSON 源**：主题设置「特殊页 → 图库外部数据源」填一个 URL，接口返回 JSON 数组（或 `{"items": [...]}`）：

   ```json
   [
     {"image": "https://example.com/a.jpg", "title": "标题", "link": "https://example.com/"},
     {"image": "https://example.com/b.jpg", "title": "另一张"}
   ]
   ```

   `image` 必填，`title` / `link` 可选。页面加载时 fetch 该源并渲染；源不可达时保留已配置图片或空状态，不报错。
2. **主题设置逐张添加**：「特殊页 → 图库图片」里添加图片（上传或图床地址）、标题、链接。

两者都空时图库页显示优雅空状态与接法说明。主题不硬编码任何人的外部源地址或账号——换成你自己的图床 / 相册 API / 静态 JSON 即可。音乐、追番、友链墙等其他特殊页可照此模式新增 `templates/pages/<slug>.html` + 一个外部源配置项。
