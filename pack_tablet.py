from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from importlib.metadata import distribution
qr = distribution('qrcode')
base = Path(qr.locate_file(''))
with ZipFile('tablet.pyz','w',ZIP_DEFLATED) as f:
 f.write('tablet.py','__main__.py')
 for p in (base/'qrcode').rglob('*.py'):
  if 'tests' not in p.parts:f.write(p,p.relative_to(base))
 license_file = next(p for p in qr.files if p.name == 'LICENSE')
 f.write(qr.locate_file(license_file),'qrcode-LICENSE')
for name,arg in [('平板扫码',''),('启动局域网',''),('停止局域网','--stop')]:
    Path(name+'.cmd').write_bytes(('@echo off\r\ncd /d "%~dp0"\r\npython -X utf8 tablet.pyz '+arg+'\r\nif errorlevel 1 pause\r\n').encode('ascii'))
