from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
with ZipFile('output/琴页·离线谱库与分曲谱.zip','w',ZIP_DEFLATED) as f:
 for path in [Path(s) for s in ['index.html','reader.html','使用说明.md','启动局域网.cmd','停止局域网.cmd','平板扫码.cmd','tablet.pyz']]+sorted(Path('output/贴音符').glob('*.pdf')):
  f.write(path,path.as_posix().removeprefix('output/'))
with ZipFile('output/琴页·离线谱库与分曲谱.zip') as f:
 assert not f.testzip() and len(f.namelist())==17
 assert b'JVBERi0' not in f.read('reader.html')
 print('package ok')
