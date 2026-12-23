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
import json
songs=json.loads(read('sources/discovery.json'))
for song in songs:
    midi=Path('sources/mutopia')/(song['id']+'.mid')
    if midi.exists():
        assert song['license']=='Public Domain' and midi.read_bytes().startswith(b'MThd')
        song['data']=base64.b64encode(midi.read_bytes()).decode()
deps=['fflate/umd/index.js','@tonejs/midi/build/Midi.js']
modules='\n;'.join(read('node_modules/'+p) for p in deps)+'\n;'
for dep in ['fflate','@tonejs/midi','midi-file','array-flatten']:
    license_path=next((Path('node_modules')/dep).glob('LICENSE*'))
    modules+='/* '+dep+'\n'+read(license_path).replace('*/','* /')+' */\n'
modules+='\n'.join(read(name+'.js') for name in ('practice','scan','numbered','scores','importer','discover','cloud'))
modules=modules.replace('/*DISCOVERY*/',json.dumps(songs,ensure_ascii=False).replace('<','\\u003c'))
assert '</script' not in modules.lower()
modules=modules.replace('/*PDF_MODULE*/',bundle('pdf.min.mjs')).replace('/*PDF_WORKER*/',bundle('pdf.worker.min.mjs'))
html=html.replace('/*PRACTICE*/',modules).replace('</head>','<!-- PDF.js · Mozilla Foundation\n'+read(library/'LICENSE').replace('--','- -')+'-->\n</head>')
assert html.count('/*ORIGINAL*/')==1
Path('reader.html').write_text(html.replace('/*ORIGINAL*/',''),encoding='utf8')
original = Path('sources/In_Love.pdf')
payload = base64.b64encode(original.read_bytes()).decode() if original.is_file() else ''
html=html.replace('/*ORIGINAL*/',payload)
Path('index.html').write_text(html,encoding='utf8')
