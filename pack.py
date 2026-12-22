from pathlib import Path
import base64
import verovio
font = Path(verovio.__file__).parent / "data/Leipzig.css"
def read(s):return Path(s).read_text(encoding='utf8')
html=read('template.html').replace('/*FONT*/',read(font)).replace('/*CSS*/',read('style.css')).replace('/*DATA*/',read('.build/scores.json')).replace('/*JS*/',read('app.js'))
html=html.replace('/*PRACTICE*/',read('practice.js'))
assert html.count('/*ORIGINAL*/')==1
Path('reader.html').write_text(html.replace('/*ORIGINAL*/',''),encoding='utf8')
original = Path('sources/In_Love.pdf')
payload = base64.b64encode(original.read_bytes()).decode() if original.is_file() else ''
html=html.replace('/*ORIGINAL*/',payload)
Path('index.html').write_text(html,encoding='utf8')
