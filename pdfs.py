import sys
from pathlib import Path
sys.path.insert(0,'.build/libs')
import pypdfium2 as pdf
from pypdf import PdfWriter
out=PdfWriter()
for i,path in enumerate(sorted(Path('output/贴音符').glob('*.pdf'))):
 d=pdf.PdfDocument(path)
 for j in range(len(d)):
  p=d[j]
  image=p.render(scale=0.65).to_pil().convert("L")
  w,h=image.size
  for side in (image.crop((0,0,8,h)),image.crop((w-8,0,w,h)),image.crop((0,0,w,6)),image.crop((0,h-5,w,h))):
   if side.getextrema()[0]<180:print("edge",i,j)
  if (i,j) in [(0,0),(1,0),(4,5),(7,0),(8,4)]:p.render(scale=1.15).to_pil().save(f'.build/pdf{i}.png')
  p.close()
 d.close()
 out.append(str(path),outline_item=path.stem,import_outline=False)
out.add_metadata({'/Title':'琴页 · 十首三合一钢琴谱'})
out.write("output/琴页·十首贴音符版.pdf")
print('total pages',len(out.pages))
