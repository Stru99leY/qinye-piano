"""Create the offline edition. Python 3.11, verovio 6.4.1, lxml."""
import base64, gzip, json, re, sys, math, itertools
from pathlib import Path
from lxml import etree as ET
import verovio, in_love

src=Path('sources')
def bach():
    # Transcribe the CC0 Mutopia edition in two staves, three voices.
    ly=(src/'MutopiaProject.txt').read_text(encoding='utf8')
    right,left=ly.split('right = {')[1].split('left = {')
    middle,bass=left.split('} \\\\ {')
    def kern(s,octave):
        n=s[0]
        o=octave+s.count("'")-s.count(',')
        return (n*(o-3) if o>=4 else n.upper()*(4-o))+('#' if 'is' in s else '-' if 'es' in s else '')
    high=[re.findall("[a-g](?:es|is)?[',]*",s.split('|')[0]) for s in right.splitlines() if 'r8 ' in s]
    mid=[kern(s,3) for s in re.findall('r16 ([^8]+)8',middle)][::2]
    mid.append('BB')
    low=[kern(s,3) for s in re.findall(r"^\s*([a-g](?:es|is)?[',]*)[12]? [^|]*\|",bass,re.M)]
    assert len(high)==len(mid)==len(low)==34,(len(high),len(mid),len(low))
    data=['**kern\t**kern','*staff2\t*staff1','*clefF4\t*clefG2','*k[]\t*k[]','*C:\t*C:','*M4/4\t*M4/4','*^\t*']
    for i,notes in enumerate(high):
        assert len(notes)==(12 if i<32 else 14)
        data.append('\t'.join(['='+str(i+1)+('-' if not i else '')]*3))
        if i in [32,33]:data.append('*\t*\t*clef'+('F4' if i==32 else 'G2'))
        for j in range(16):
            k=j%8 if i<32 else j
            upper='8r' if k==0 else '.' if k==1 else '16'+kern(notes[j-(4 if i<32 and j>=8 else 2)],4)+('LL' if k==2 or k%4==0 else 'JJ' if k%4==3 else '')
            inner={0:'16r',1:'[8.'+mid[i],4:'4'+mid[i]+(']' if i<32 else '_'),8:'2'+mid[i]+']'}.get(k,'.')
            bottom=('2' if i<32 else '1')+low[i] if k==0 else '.'
            data.append('\t'.join([inner,bottom,upper]))
    return '\n'.join(data+['=35\t=35\t=35','1C:\t1CC;:\t1e;: 1g: 1cc:','*v\t*v\t*','==\t==','*-\t*-',''])

catalog=[
('bach','C 大调前奏曲','巴赫','BWV 846','Prelude in C Major','C 大调','4/4',60,'Andante'),
('sonata14-1','月光奏鸣曲','贝多芬','Op. 27 No. 2 · I','Moonlight Sonata · I','升 C 小调','2/2',54,'Adagio sostenuto'),
('sonata11-3','土耳其进行曲','莫扎特','K. 331 · III','Alla Turca · III','A 小调','2/4',100,'Allegretto'),
('prelude28-15','雨滴前奏曲','肖邦','Op. 28 No. 15','Raindrop Prelude','降 D 大调','4/4',64,'Sostenuto'),
('sonata08-2','悲怆奏鸣曲','贝多芬','Op. 13 · II','Pathétique Sonata · II','降 A 大调','2/4',40,'Adagio cantabile'),
('sonata15-1','C 大调奏鸣曲','莫扎特','K. 545 · I','Sonata facile · I','C 大调','4/4',108,'Allegro'),
('prelude28-04','E 小调前奏曲','肖邦','Op. 28 No. 4','Prelude in E Minor','E 小调','2/2',60,'Largo'),
('prelude28-07','A 大调前奏曲','肖邦','Op. 28 No. 7','Prelude in A Major','A 大调','3/4',84,'Andantino'),
('prelude28-20','C 小调前奏曲','肖邦','Op. 28 No. 20','Prelude in C Minor','C 小调','4/4',52,'Largo'),
('in-love','In Love','July','沉浸在爱中','In Love','降 A 大调','4/4',87,'')]
def finger(groups,hand):
    # Dynamic programming over ordered finger combinations for each attack.
    paths={():0}
    prev=[]
    steps=[]
    for notes in groups:
        keys=[n['p'] for n in notes]
        def step(a,b,x,y):
            d=(b-a)*(-1 if hand else 1)
            if not d:return 0 if x==y else 3
            if d<0:d,x,y=-d,y,x
            if d>12:return 2
            if x==y:return 6
            if x>y:return 2.8+max(0,d-2)*1.1 if y==1 and x in [2,3,4] else 8
            return abs(d-(y-x)*1.85-(x==1)*.75)*.55
        options={}
        for f in itertools.combinations(range(1,6),len(keys)):
            if hand:f=f[::-1]
            cost=sum(.6 for a,b in zip(keys,f) if a%12 in (1,3,6,8,10) and b in (1,5))
            for i,j in itertools.combinations(range(len(keys)),2):
                gap=keys[j]-keys[i]
                a,b=sorted([f[i],f[j]])
                reach={(1,2):7,(1,3):9,(1,4):11,(1,5):13,(2,3):4,(2,4):6,(2,5):8,(3,4):3,(3,5):6,(4,5):4}[a,b]
                cost+=step(keys[i],keys[j],f[i],f[j])*.5+5*max(0,gap-reach)
            options[f]=min((value+cost+sum(step(prev[j],key,g[j],f[i]) for i,key in enumerate(keys) for j in ([min(range(len(prev)),key=lambda a:abs(key-prev[a]))] if prev else []))/len(keys),g) for g,value in paths.items())
        if not options:options[()]=(0,min(paths,key=paths.get))
        steps.append(options)
        paths={k:v[0] for k,v in options.items()}
        prev=keys if () not in paths else []
    f=min(paths,key=paths.get)
    for notes,options in zip(reversed(groups),reversed(steps)):
        for note,num in zip(notes,f):note['f']=num
        f=options[f][1]
def ident(n):return n.get('{http://www.w3.org/XML/1998/namespace}id')
def cleanns(s):return ET.fromstring(re.sub(' xmlns="[^"]+"','',s).encode())
def generate(item):
    key,title,composer,opus,en,tonality,meter,bpm,tempo=item
    raw=bach() if key=='bach' else (src/(key+'.krn')).read_text(encoding='utf8')
    raw=re.sub(r'^\*Ipiano.*$|^\*MM\d+.*$','',raw,flags=re.M)
    t=verovio.toolkit()
    t.setOptions(dict(pageWidth=1550,pageHeight=6000,spacingStaff=10,spacingSystem=14,spacingLinear=.34,spacingNonLinear=.62,footer='none',header='none',svgViewBox=True,adjustPageHeight=True,mnumInterval=0))
    if not t.loadData(raw):
        raise ValueError(f"{key}: 无法载入底谱")
    times=t.renderToTimemap()
    if key=='in-love':
        # Keep repeat signs on paper. Play one traversal as for the other pieces.
        linear=verovio.toolkit()
        if not linear.loadData(re.sub(r'(?<=[0-9])[:|!]+','',raw)):
            raise ValueError("In Love: 无法生成顺序试听时间表")
        times=linear.renderToTimemap()
        assert times[-1]['qstamp']==224
    starts={};ends={}
    for row in times:
        for field,db in [('on',starts),('off',ends)]:
            for id in row.get(field,[]):db.setdefault(id,round(row['qstamp'],5))
    mei=cleanns(t.getMEI())
    info={};ties={n.get('endid')[1:]:n.get('startid')[1:] for n in mei.iter('tie') if n.get('endid') and n.get('startid')}
    for m in mei.iter('measure'):
        for s in m.findall('staff'):
            for n in s.iter('note','rest','mRest'):
                id=ident(n)
                d=n.getparent() if n.getparent().tag=='chord' else n
                a=dict(m=m.get('n','0'),h=int(s.get('n'))-1,d=int(d.get('dur','1')),dot=int(d.get('dots',0)))
                if n.tag=='note':
                    acc=n.get('accid.ges',n.get('accid','n'))
                    for child in n.findall('accid'):acc=child.get('accid.ges',child.get('accid',acc))
                    i='cdefgab'.index(n.get('pname'))
                    o=int(n.get('oct'))-4
                    delta={'n':0,'s':1,'f':-1,'ss':2,'ff':-2,'x':2}[acc]
                    pitch=60+o*12+[0,2,4,5,7,9,11][i]+delta
                    a.update(p=pitch,num=i+1,o=o,acc=delta,t=starts.get(id),end=ends.get(id),tie=id in ties)
                    if any(p.tag=='tuplet' for p in n.iterancestors()):a['tuplet']=True
                    if key=='sonata14-1':
                        if a['t']==270 and pitch>=49 or a['t']==272 and pitch>=52:a['h']=0
                        if a['m'] in ('5','42') and a['t']%4<1 and pitch>=52:a['h']=0
                info[id]=a
    # Some grace notes lack playback timestamps. Keep them in the score.
    for z in reversed(list(ties)):
        if z in info and ties[z] in info:info[ties[z]]['end']=info[z]['end']
    for h in (0,1):
        groups={}
        for n in info.values():
            if n['h']==h and n.get('t')!=None and not n['tie']:
                groups.setdefault(n['t'],[]).append(n)
        ordered=[sorted(groups[k],key=lambda n:n['p']) for k in sorted(groups)]
        finger(ordered,h)
        if key=='in-love':in_love.fingering(ordered,h)
        if key=='bach':
            for m in range(1,36):
                notes=[n for g in ordered for n in g if n['m']==str(m)]
                if m<=32:
                    if h:seq=[(5 if notes[1]['p']-notes[0]['p']>=5 else 3),1]*2
                    else:seq=[1,3 if notes[1]['p']-notes[0]['p']>=5 else 2,5]*4
                elif m<35:seq=[5,1] if h else ([1,2,3,5,3,2,3,2,1,3,2,1,2,1] if m==33 else [1,2,3,5,3,2,3,2,1,2,1,3,2,1])
                else:seq=[5,1] if h else [1,2,5]
                assert len(notes)==len(seq),(m,h,len(notes))
                for n,f in zip(notes,seq):n['f']=f
    if key=='sonata14-1':
        for n in info.values():
            if n.get('p') and not n['h'] and not n['tie']:
                if n['m'] in ('1','2'):n['f']={56:1,61:2,64:3}[n['p']]
                if n['m'] in ('5','42','43','6'):
                    n['f']={52:1,56:2,61:4}.get(n['p'],n['f']) if n['m'] in ('5','42') and n['t']%4<1 else {56:1,61:2,64:3,68:5}.get(n['p'],n['f'])
    systems=[];defs={};seen=set()
    for page in range(1,t.getPageCount()+1):
        svg=cleanns(t.renderToSVG(page))
        for g in svg.find('defs'):
            name=g.get('id').split('-')[0];g.set('id',name)
            defs[name]=ET.tostring(g,encoding='unicode')
        for system in svg.findall('.//g[@class="system"]'):
            items=[]
            for node in list(system.iter('g')):
                c=node.get('class','').split(' ')[0]
                id=node.attrib.pop('id','')
                if c in ('mNum','label','labelAbbr','pb','sb') or 'placeholder' in node.get('class',''):
                    node.getparent().remove(node)
                elif id in info:
                    note=info[id]
                    u=node.find('.//g[@class="notehead"]/use') if 'p' in note else node.find('.//use')
                    if u is None:continue
                    x,y=map(int,re.search(r'translate\((-?\d+), (-?\d+)\)',u.get('transform')).groups())
                    note.update(x=x+(144 if note['d']==1 else 110),y=y,id=id)
                    items.append(note);seen.add(id)
                    node.set('data-id',id)
            body=ET.tostring(system,encoding='unicode')
            body=re.sub(r'#(E\w{3})-[\w-]+',r'#\1',body)
            body=re.sub(r'>\s+<','><',body)
            if items:systems.append(dict(svg=body,notes=items))
    missing=[i for i,n in info.items() if 'p' in n and i not in seen]
    print(key,len(systems),len(seen),'missing',len(missing),'silent',sum('p' in n and n.get('t') is None for n in info.values()),'duration',times[-1]['qstamp'],'bars',systems[-1]['notes'][-1]['m'],flush=True)
    if missing or any(n.get('t') is None or n.get('end') is None for n in info.values() if 'p' in n):
        raise ValueError(f"{key}: 有缺失位置或时间的音符，请检查底谱")
    if key=='in-love':
        url='https://jp.everyonepiano.com/Stave-2178.html'
        for n in info.values():
            if 'p' in n:
                assert (int(n['m'])-1)*4<=n['t']<int(n['m'])*4 and n['t']<n['end']
    else:url='https://github.com/MutopiaProject/MutopiaProject/blob/master/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.ly' if key=='bach' else 'https://github.com/craigsapp/'+{'贝多芬':'beethoven-piano-sonatas','肖邦':'chopin-preludes','莫扎特':'mozart-piano-sonatas'}[composer]+'/blob/HEAD/kern/'+key+'.krn'
    return dict(id=key,title=title,author=composer,opus=opus,en=en,key=tonality,meter=meter,bpm=bpm,tempo=tempo,url=url,duration=times[-1]['qstamp'],data=pack(dict(systems=systems,defs=''.join(defs.values()))))
def pack(obj):
    return base64.b64encode(gzip.compress(json.dumps(obj,separators=(',',':'),ensure_ascii=False).encode(),mtime=0)).decode()
if __name__=='__main__':
    (src/'in-love.krn').write_text(in_love.score(),encoding='utf8')
    Path('.build').mkdir(exist_ok=True)
    if len({item[0] for item in catalog})!=len(catalog):
        raise ValueError("曲目 ID 重复")
    result=[generate(item) for item in catalog]
    Path('.build/scores.json').write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')
