from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import json
files = json.loads(Path('.build/printed.json').read_text(encoding='utf8'))
assets = ['reader.html','使用说明.md','启动局域网.cmd','停止局域网.cmd','平板扫码.cmd','tablet.pyz']
assert len(set(files))==len(files)==len(json.loads(Path('.build/scores.json').read_text(encoding='utf8')))
assert b"const original='';" in Path('reader.html').read_bytes()
with ZipFile('output/琴页·离线谱库与分曲谱.zip','w',ZIP_DEFLATED) as f:
 # Releases intentionally omit the private reference PDF, including its embedded copy.
 f.write('reader.html','index.html')
 for asset in assets:
  f.write(asset)
 for name in files:
  f.write(Path('output/贴音符')/name,'贴音符/'+name)
with ZipFile('output/琴页·离线谱库与分曲谱.zip') as f:
 assert not f.testzip() and len(f.namelist())==1+len(assets)+len(files)
 assert b'JVBERi0' not in f.read('reader.html') and f.read('index.html')==f.read('reader.html')
 print('package ok')
