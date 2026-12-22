---
name: 琴页
description: 面向电脑和平板的钢琴练习谱，按音符对照简谱、五线谱与指法。
colors:
  green: "#1c6455"
  green-hover: "#134e41"
  wash: "#e2eee8"
  rust: "#ac531e"
  ink: "#222e2b"
  muted: "#636d68"
  staff: "#1e2421"
  line: "#e1e4de"
  paper: "#fffefa"
  panel: "#fcfcf9"
  canvas: "#eff0eb"
  search: "#f0f2ee"
  white: "white"
  secondary: "#edf1eb"
typography:
  display:
    fontFamily: '"Songti SC", SimSun, serif'
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "1px"
  subtitle:
    fontFamily: 'Georgia, "Times New Roman", serif'
    fontSize: "17px"
    fontWeight: 400
  body:
    fontFamily: '"Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif'
    fontSize: "14px"
    fontWeight: 400
  label:
    fontFamily: '"Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif'
    fontSize: "13px"
    fontWeight: 400
rounded:
  cover: "3px"
  paper: "5px"
  control: "8px"
  search: "9px"
  dialog: "16px"
  circle: "50%"
spacing:
  tight: "4px"
  icon: "8px"
  inset: "12px"
  gutter: "24px"
components:
  button-primary:
    backgroundColor: "{colors.green}"
    textColor: "{colors.white}"
    height: "44px"
    rounded: "{rounded.control}"
  button-primary-hover:
    backgroundColor: "{colors.green-hover}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    padding: "9px"
    rounded: "{rounded.control}"
  play:
    backgroundColor: "{colors.green}"
    textColor: "{colors.white}"
    rounded: "{rounded.circle}"
    size: "44px"
  search:
    typography: "{typography.label}"
    backgroundColor: "{colors.search}"
    height: "41px"
    rounded: "{rounded.search}"
    padding: "0 11px"
  nav-current:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.green}"
    height: "41px"
    padding: "0 13px"
    rounded: "{rounded.control}"
  piece-current:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.green}"
    padding: "10px 12px"
    rounded: "{rounded.control}"
  toggle:
    textColor: "{colors.muted}"
    padding: "0 10px"
    rounded: "{rounded.control}"
  score:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.staff}"
    rounded: "{rounded.paper}"
    padding: "36px 4% 26px"
---

# Design System: 琴页

## Overview

**Creative North Star: "琴架上的批注谱"**

一张象牙白谱纸占据阅读区。曲名、速度和作者沿用纸质乐谱的层次，双手的简谱和指法紧贴各自的谱表。

曲库用小幅几何封面帮助辨曲。工具栏保持轻薄，翻阅长谱时，演奏者随时能切换标注或调整练习速度。

**Key Characteristics:**
- 两手分列，三种记号逐音对齐。
- 目录靠封面辨曲，谱面靠留白分组。
- 上方切换谱层，下方控制试听。

## Colors

深青用于简谱、主按钮和选中项文字。浅青铺在当前目录或曲目的整行。赭色圈号标识指法，墨黑保留给五线谱。灰白底托起谱纸，暖白工具栏用细线分界。

**The Notation Rule.** 开关的勾选底色与对应谱层呼应，同时保留文字和勾号。

## Typography

中文曲名用宋体，外文曲名和作品号用 Georgia 斜体。界面优先用微软雅黑 UI 或苹方，播放时间用等宽数字。谱内简谱和指法用 Arial 半粗体，按 SVG 坐标同比缩放，圈内数字约为简谱字号的七成。

## Layout

曲库独立滚动，宽 286px。上下工具栏各高 65px、76px。默认缩放时谱纸居中，最大宽度 1120px。放大后阅读区可横向移动。

- ≤1050px 时曲库缩至 252px，收紧控件间距。
- ≤930px 时曲库改为抽屉，宽度取 290px 和视口宽度的 91% 中较小者。谱纸四周留 12px，上下栏降至 58px、66px。
- ≤650px 时曲名靠左并缩到 22px，保留三个谱层开关和缩放加减键。
- A4 打印时上下留 12mm，左右留 10mm。隐藏操作栏和播放标记，避免在同一行谱表中间分页。

## Elevation & Depth

谱纸有两层轻影，封面只有短阴影。抽屉和对话框使用较深阴影与半透明遮罩。选中曲目只换底色和文字颜色。

## Shapes

谱纸和封面用小圆角，按钮和搜索框稍圆。播放键为圆形。每个指法数字外有细圆框，便于与音高区分。

## Components

- **曲库**　搜索框获焦时出现深青描边。分类右侧显示数量。曲目行依次放封面、曲名与作者、状态图标。当前曲目以音符标识。
- **阅谱**　上方简谱对应上谱表，下方简谱对应下谱表。指法排在两行简谱外侧。悬停或播放中的音符转为深赭色。
- **操作**　导入和确认使用实色按钮，其他选项用浅底。播放键在播放时切换为暂停图标。常规按钮的颜色过渡为 140ms。

## Do's and Don'ts

- **Do** 保持同一音符、简谱和指法的横向位置一致。
- **Do** 为键盘焦点保留清晰的轮廓。
- **Don't** 把曲目的封面配色带到谱层开关。
- **Don't** 在原样展示的导入文件上显示自动标注或试听控件。
