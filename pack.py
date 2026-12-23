from pathlib import Path
import base64, gzip
import verovio
font = Path(verovio.__file__).parent / "data/Leipzig.css"
def read(s):return Path(s).read_text(encoding='utf8')
html=read('template.html').replace('/*FONT*/',read(font)).replace('/*CSS*/',read('style.css')).replace('/*DATA*/',read('.build/scores.json')).replace('/*JS*/',read('app.js'))
library=Path('node_modules/pdfjs-dist')
def bundle(name):
    raw=(library/'build'/name).read_bytes()
    return base64.b64encode(gzip.compress(raw,mtime=0)).decode()
modules='\n'.join(read(name+'.js') for name in ('practice','scan','numbered','importer'))
modules=modules.replace('/*PDF_MODULE*/',bundle('pdf.min.mjs')).replace('/*PDF_WORKER*/',bundle('pdf.worker.min.mjs'))
html=html.replace('/*PRACTICE*/',modules).replace('</head>','<!-- PDF.js · Mozilla Foundation\n'+read(library/'LICENSE').replace('--','- -')+'-->\n</head>')
assert html.count('/*ORIGINAL*/')==1
Path('reader.html').write_text(html.replace('/*ORIGINAL*/',''),encoding='utf8')
original = Path('sources/In_Love.pdf')
payload = base64.b64encode(original.read_bytes()).decode() if original.is_file() else ''
html=html.replace('/*ORIGINAL*/',payload)
Path('index.html').write_text(html,encoding='utf8')
