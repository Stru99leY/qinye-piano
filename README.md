# 琴页

[使用说明与曲目来源](使用说明.md) · [离线应用](index.html) · [PDF 合订本](output/琴页·十首贴音符版.pdf)

## 维护

index.html 是打包后的单文件成品，使用时没有服务器和安装依赖。改动页面请编辑 template.html、style.css 和 app.js，然后执行 python pack.py。请保留原文件路径，以免本地浏览器无法找到原来的 IndexedDB。

Windows 构建环境使用 Python 3.11、Node 24 与 Microsoft Edge。以下命令在项目根目录执行。

~~~powershell
python -m pip install --target .build/libs verovio==6.4.1 lxml==5.3.0 pypdf==4.3.1 pypdfium2==5.15.2
npm.cmd install --prefix .build playwright-core@1.66.1
python build.py
python pack.py
node print.cjs
python pdfs.py
~~~

- build.py 从 sources 读取 Mutopia 的 LilyPond 文本及 Humdrum 的 **kern 文件，编制静态谱面、音高、时序与指法，写入 .build/scores.json。用 Verovio 的时间表按小节实际书写顺序播放。两首莫扎特的反复展开映射可能出现 ExpansionMap 警告，未使用展开结果。
- pack.py 内嵌数据、Leipzig 字体与前端代码。运行时浏览器只展开当前乐曲。备份文件持有私有笔记与导入原件，不应放入版本控制。
- print.cjs 用 Edge 打印各曲的矢量 PDF。pdfs.py 从 output/贴音符 合并并添加书签，使用 PDFium 检查页面边缘。
- tests/check.cjs 检查 10 首显示范围、引用字形和播放，保存桌面和平板预览。随后执行 tests/test.cjs 可验证收藏、修改、备份还原与文件导入。这两个脚本需要用 node 从根目录运行，使用隔离的浏览器配置，不读取用户谱库。


- in_love.py 录入 56 小节简谱并添加练习指法。用 node tests/in-love.cjs 验证两种唱名逐音对应的琴键、速度变化、试听和内嵌 PDF。

## 平板访问

双击“启动局域网.cmd”启动。tablet.pyz 自带 qrcode，运行时读取与它同目录的 reader.html，打包时排除原 PDF。每次启动重新生成配对码，电脑管理入口只监听回环地址。重新构建时先运行 python -m pip install --no-deps --target .build/qr qrcode==8.3.1，再运行 python pack_tablet.py。使用 python tablet.pyz --test 可验证本机回环地址、配对验证及只读文件范围。
