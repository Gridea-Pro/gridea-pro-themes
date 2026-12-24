# Fogpaper / 雾纸设计系统 1.1

设计参考：述尔的细边界、留白和居中页脚，以及 Sumi 的阅读气质；[Open Claude UI](https://github.com/Caho1/open-claude-ui)（c89e1b3）中关于语义令牌、层级、交互和可复查设计契约的研究。这里不移植品牌、专有字体、图像、组件代码或陶土色；只吸收方法。雾纸保持纸灰、墨色、板岩蓝的独立品牌。

- 画布 Surface 0、交互 Surface 1、轻强调 Surface 2、浮层 Surface 3；边界分为装饰规则和真正控件边框。控件边框采用低对比 1px 发丝线，聚焦时只加深颜色、不加粗。重复的次级行使用低对比细虚线；大段落以留白分隔，不给所有元素加框。
- 所有公共页面共用导航、页脚、宽度、内边距；正文宽度独立而固定，源代码与工具页不能另起一套视觉语言。
- 4/8/12/16/24/32/48/64 px 间距序列；控件统一 44px、3px 圆角，面板采用 5px，无泛滥阴影；只给浮层微阴影。
- 标题使用衬线字体和自然换行，正文、标签和输入用清晰无衬线，元数据用适度等宽；避免小字与无意义的装饰数字。
- 每个控件必须有 default / hover / focus / disabled（适用时）状态；移动导航、目录及表格可键盘使用，尊重 reduced motion，不用物理动画做表演。
- 一致不是所有页面一样：索引沿同一行结构；阅读、实验室、空状态以同一套控件和表面语言满足各自任务。
- 新页面发布前必须实际看标题、导航、组件、空状态、内容变化和交互；用可见界面、内部链接预检和真实渲染证明，不能只看生成成功。

## Search interaction

Every header/footer search entry opens the same native modal in place. Retain the existing direct search route for accessibility and deep links, not normal navigation. The modal uses the same surface, spacing, type and control tokens as the site; an explicit close button, Escape, backdrop dismissal and focus restoration are required. Search is live and entirely local to the published index.

## Visual baseline (1.1.2)

The 1.0.1 layout, typography, palette, mist motif and original navigation are the accepted baseline. Preserve these when fixing individual interactions. New components alias the established palette and use compact 3px control corners; footer is centrally aligned.
