# 琴页 · 个人钢琴练习谱库

[使用说明和曲目来源](使用说明.md) · [版本路线图](docs/ROADMAP.md) · [产品定位](PRODUCT.md) · [设计规范](DESIGN.md)

琴页将简谱数字、五线谱和建议指法对到同一张谱上。当前内置十首曲目，支持两种读谱排版、分手试听、个人指法、笔记、收藏、原件导入和备份。0.2 测试版加入按小节续练、选段循环和预备拍。

[线上阅谱](https://qinye-piano.vercel.app) · [GitHub Actions](https://github.com/Stru99leY/qinye-piano/actions) · [发布与回退](docs/DEPLOYMENT.md)

## 开始练琴

有成品时双击 `index.html`。平板接入同一个家庭网络，双击电脑上的 `启动局域网.cmd`，按管理页提示配对。只看谱可直接使用 `output/琴页·十首贴音符版.pdf`。仅持有 Git 源码时先按下节构建。

个人记录在当前浏览器的 IndexedDB 中。更换浏览器、移动文件、更换局域网地址或升级前，请用“谱库设置 → 导出完整备份”。Git 不会保存这些记录。导入备份会覆盖同一曲目的已有记录。

## 从源码构建

已验证环境为 Windows x64、Python 3.11、Node.js 24、npm 和 Microsoft Edge。首次安装需要访问软件包源。用 PowerShell 在仓库根目录运行以下命令。

~~~powershell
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
