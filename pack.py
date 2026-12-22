from pathlib import Path
import base64
def read(s):return Path(s).read_text(encoding='utf8')
html=read('template.html').replace('/*FONT*/',read('.build/libs/verovio/data/Leipzig.css')).replace('/*CSS*/',read('style.css')).replace('/*DATA*/',read('.build/scores.json')).replace('/*JS*/',read('app.js'))
assert html.count('/*ORIGINAL*/')==1
Path('reader.html').write_text(html.replace('/*ORIGINAL*/',''),encoding='utf8')
html=html.replace('/*ORIGINAL*/',base64.b64encode(Path('sources/In_Love.pdf').read_bytes()).decode())
Path('index.html').write_text(html,encoding='utf8')
