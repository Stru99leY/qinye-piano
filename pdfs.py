import json
from pathlib import Path
import pypdfium2 as pdf
from pypdf import PdfWriter
out=PdfWriter()
names=json.loads(Path('.build/printed.json').read_text(encoding='utf8'))
for i,name in enumerate(names):
 path=Path('output/贴音符')/name
 d=pdf.PdfDocument(path)
 for j in range(len(d)):
  p=d[j]
  image=p.render(scale=0.65).to_pil().convert("L")
  w,h=image.size
  for side in (image.crop((0,0,8,h)),image.crop((w-8,0,w,h)),image.crop((0,0,w,6)),image.crop((0,h-5,w,h))):
   if side.getextrema()[0]<180:raise ValueError(f'{name} 第 {j+1} 页触及页边界')
  if (i,j) in [(0,0),(1,0),(4,5),(7,0),(8,4)]:p.render(scale=1.15).to_pil().save(f'.build/pdf{i}.png')
  p.close()
 d.close()
 out.append(str(path),outline_item=path.stem,import_outline=False)
count='十' if len(names)==10 else str(len(names))
out.add_metadata({'/Title':f'琴页 · {count}首三合一钢琴谱'})
out.write(f"output/琴页·{count}首贴音符版.pdf")
print('total pages',len(out.pages))
