# 琴页 QinYe

[![QinYe CI](https://github.com/Stru99leY/qinye-piano/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Stru99leY/qinye-piano/actions/workflows/ci.yml)
[找谱和导入](docs/IMPORT.md) · [练琴指南与谱源](使用说明.md) · [参与项目](CONTRIBUTING.md) · [路线图](docs/ROADMAP.md) · [部署](docs/DEPLOYMENT.md)

**会读简谱，想弹原调的钢琴曲？** 琴页把绿色音级贴在五线谱符头旁，把橙色建议指法留在谱表外。打开《C 大调前奏曲》，先听左手，跟着数字弹，再关掉简谱试一次。

*An offline-first piano reader for numbered notation (jianpu), staff notation and editable fingering. Practice either hand, loop measures, or transcribe printed jianpu locally in your browser.*

![琴页桌面截图，巴赫前奏曲的简谱、指法与五线谱对照，底部为小节练习控件](docs/reader.png)

## v0.3 测试版 · 从找谱开始

打开左下角 **找谱**，输入 **致爱丽丝**，点 **预览 → 试听开头 → 加入谱库**。新曲可以切换贴音符和上下分行、分手练习、编辑指法。点曲名旁的更多菜单，加标签、标记练习进度，或把单曲传到平板。

[Mutopia 索引](sources/discovery.json) 收录 51 份 MIDI 版本，含乐章、变奏和片段。39 份标记为公有领域的文件可离线使用，其余在配置了琴页接口的正式站按需读取。另有 15 个人人钢琴网入口，需要自行取得有权使用的简谱。自动排版用于练习，节奏、分手和指法需对照原谱核实。

## 第一次使用

1. **直接体验**　登录 GitHub 后进入 [main 上成功的构建](https://github.com/Stru99leY/qinye-piano/actions/workflows/ci.yml?query=branch%3Amain)，在最近一次运行的 Artifacts 下载 `qinye-offline`。如已过期，按下方说明从源码构建。项目维护者的 Vercel 站点仅供个人使用。
2. **开始弹**　解压下载文件及内层离线包，双击 `index.html`。十首内置曲可切换“贴音符”和“上下分行”。点音符修改指法，点底部“选段”设置循环，试试半速和四拍预备。平板使用方法见[使用说明](使用说明.md)。
3. **试一张自己的谱**　点“导入曲谱 → 粘贴或输入数字简谱 → 填入示例 → 生成练习谱”。或者选一张清晰的印刷简谱截图，校对识别结果后生成。
4. **保留成果**　收藏、笔记、个人谱和练习位置保存在当前浏览器的 IndexedDB 中。换网址、浏览器或设备前，请先在谱库设置里导出 JSON。合并备份会覆盖同一曲目的记录。

## 哪些谱可以导入？

| 手里的材料 | 操作 | 能得到什么 |
|---|---|---|
| 还没有谱 | 点“找谱”，输入曲名和作者 | 先看可直接加入的版本，也能继续站外搜索 |
| MusicXML、MXL、MIDI | 导入本地文件，或粘贴允许跨域读取的 HTTPS 直链 | 预览开头、试听、保存为三合一练习谱 |
| 白底印刷数字谱截图、PDF | 选择谱页，按谱行对照、分手、校订并追加 | 可试听、标指法和打印的三合一练习谱 |
| 数字文本 | 输入右手 `1 1 5 5 \| 6 6 5 -`，左手可留空 | 自动排版和建议指法 |
| 五线谱扫描件、复杂原谱 | 直接收藏 PDF、PNG、JPG 或 WebP | 保留原件，可改名、收藏、写笔记 |

图片识别处于试用阶段，全部在浏览器内完成。每只手可录一条旋律。拍号、速度和调号由使用者选择，灰色延音、八度点和时值需要核对。复杂和弦、装饰音、歌词混排和手写谱暂不适合自动转换。详见[找谱、输入规则和示例](docs/IMPORT.md)。

## 从源码构建

已验证环境为 Windows x64、Python 3.11、Node.js 24、npm 和 Microsoft Edge。首次安装需要访问软件包源。用 PowerShell 在仓库根目录运行以下命令。

~~~powershell
git clone https://github.com/Stru99leY/qinye-piano.git
cd qinye-piano
python -X utf8 project.py setup
python -X utf8 project.py build
~~~

| 任务 | 作用 |
|---|---|
| `python project.py setup` | 创建项目专用的 `.venv`，安装并检查固定版本的 Python 包，按 npm 锁文件安装测试工具 |
| `python project.py build` | 从底谱生成 `index.html`、`reader.html`、`tablet.pyz` 和启动脚本 |
| `python project.py test` | 重新构建，执行服务回环测试、JS 语法和 Edge 浏览器测试 |
| `python project.py release` | 运行全部测试，生成分曲 PDF、带书签的合订本和 `output/琴页·离线谱库与分曲谱.zip`，校验页边和压缩包 |

后三个任务也可用 `npm.cmd run build`、`npm.cmd test`、`npm.cmd run release`。构建会刷新同名成品。发布命令只写本地文件，不会上传或重启正在使用的共享服务。

## 修改入口

| 文件 | 职责 |
|---|---|
| `sources/`、`in_love.py` | 电子底谱、手工转录与校订。《In Love》的 56 小节可从源码重建 |
| `build.py` | 曲目清单、Verovio 排版、音符时间和位置、建议指法，输出到 `.build/scores.json` |
| `template.html`、`style.css`、`app.js` | 读谱、试听和本地谱库。保持曲目 ID、音符映射与现有 `QinYe1` 数据兼容 |
| `scan.js`、`numbered.js`、`importer.js` | 本地数字识别、节拍检查、SVG 制谱、校订与找谱入口 |
| `discover.js`、`scores.js`、`cloud.js` | 目录和预览、乐谱解析、可选的个人云端副本 |
| `practice.js`、`tests/practice.cjs` | 按书写顺序建立小节时间表，保存练习进度，测试区间切换、变速和续练 |
| `web/`、`.github/workflows/ci.yml` | 生成受密码保护的线上版，执行持续集成和发布检查 |
| `pack.py`、`pack_tablet.py`、`tablet.py` | 离线网页、二维码、配对及局域网只读服务 |
| `print.cjs`、`pdfs.py`、`pack_zip.py` | 打印、合订和打包。只纳入本次打印清单中的分曲文件 |
| `tests/` | 用独立的 Edge 测试环境检查谱面、播放、导入和备份，逐音验证《In Love》两种唱名，模拟平板切换排版 |

本地可选放入 `sources/In_Love.pdf` 后重新构建。此时只有本地 `index.html` 内嵌原件。`reader.html` 和新版 ZIP 里的两个网页均排除原件。转录数据和其他电子底谱有各自的权利说明，公开或分享仓库前需逐项核对。

## 维护与验收

1. 从 `main` 开短分支，例如 `git switch -c feat/resume-measure`。一项改动配一组可重现的检查和清楚的提交说明。
2. 运行 `python project.py test`。浏览器截图和临时样本在 `.build/`。服务测试仅在回环地址用临时端口运行，无需真实配对码。
3. 检查 `git diff --check` 和 `git status --short`。按文件暂存，用 `git diff --cached` 确认没有原件、个人记录或生成物，再提交合入。
4. 更新版本号、锁文件和路线图。发布前运行 `python project.py release`，从 Git 快照复查无原件构建。界面或音频变更需另做实体平板检查。通过后在 `main` 打带注释的版本标签，保留可回退的源码。

两首莫扎特曲目在构建时可能出现 Verovio 的 `ExpansionMap` 反复展开警告。当前试听按书写顺序播放一遍。自动检查不替代对底谱、指法与触控手感的人工复核。

## 与我们一起改进

欢迎用 [Issue](https://github.com/Stru99leY/qinye-piano/issues/new) 提交一个能复现的问题，例如某一小节的数字挡住了变音记号。贡献代码前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)。请使用自制的最小测试谱，避免公开个人文件和无权再分发的曲谱。

## 署名与许可

目录中每份电子谱可按编号查看 [Mutopia 来源](https://www.mutopiaproject.org/) 和许可，详情见找谱预览。MIDI 使用 @tonejs/midi 解码，MXL 使用 fflate 解压，相关依赖许可随生成的 HTML 提供。

原项目代码尚未指定统一的开源许可证。仓库公开便于学习交流，曲谱、转录、字体和依赖保留各自的权利与许可。曲谱及电子底谱作者见[来源清单](使用说明.md#电子底谱)。内置谱面使用 [Verovio](https://www.verovio.org/) 与 Leipzig 字体，PDF 解码使用 [PDF.js](https://github.com/mozilla/pdf.js)（Apache-2.0），浏览器测试使用 [Playwright](https://playwright.dev/)。项目不附带个人原始 PDF、阅谱密码或浏览器备份。
