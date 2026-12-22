"""In Love, July. Transcription of the supplied EOP numbered score (56 bars).
The undotted 1 is Ab3.  a..g = high 1..7, A..G = double high.
A digit prefixed '-' or '=' has one or two dots below. Duration in 32nds.
"""
import re
DUR={1:'32',2:'16',4:'8',6:'8.',7:'8..',8:'4',12:'4.',16:'2',24:'2.',32:'1'}
def pitch(x):
    if x=='0':return 'r'
    if x.isalpha():
        i=ord(x.lower())-97
        k=1+int(x.isupper())
    else:
        i=int(x[-1])-1
        k={'':0,'-':-1,'=':-2}[x[:-1]]
    o=3+k+int(i>=2)
    letter='abcdefg'[i]
    return (letter*(o-3) if o>=4 else letter.upper()*(4-o))+('-' if i in [0,1,3,4] else '')
def events(s):
    # groups separated by spaces carry their own duration, eighths by default
    out={}
    pos=0
    for group in s.split():
        spec,_,duration=group.partition(':')
        length=int(duration or 4)
        for name in re.findall(r'~?(?:\([^)]+\)|[-=]?[0-7a-gA-G])',spec):
            tie=name.startswith('~')
            tones=re.findall('[-=]?[0-7a-gA-G]',name.strip('~()'))
            token=' '.join(DUR[length]+pitch(x) for x in tones)
            if tie:
                last=max(out)
                assert re.sub(r'^[0-9.]+','',out[last][0])==pitch(tones[0])
                out[last][0]='['+out[last][0]
                token+=']'
            out[pos]=[token,length]
            pos+=length
    assert pos==32,(s,pos)
    # Beam within beats and keep the dotted-eighth pickup grouped correctly.
    for i in range(0,32,8):
        batch=[p for p,(v,d) in out.items() if i<=p<i+8 and d<8 and 'r' not in v]
        if len(batch)>1:
            count=min({'32':3,'16':2,'8':1}[DUR[out[p][1]].strip('.')] for p in batch)
            out[batch[0]][0]+='L'*count
            out[batch[-1]][0]+='J'*count
    return {k:v[0] for k,v in out.items()}
def score():
    rows=[]
    def add(right,left):rows.append((events(left),events(right)))
    add('A:24 ~Ag','-637a37 a:8')
    add('f:24 ~fe','-415615 6:8')
    add('c:16 ~c7ab','-1-523 5:16')
    add('a:12 a ~a:16','-52 5:24')
    add('a:16 ~a7ab','=6-3-71 3:16')
    add('a:24 ~a 76:2','-415 6:16 0')
    add('5:24 32:2 1','-1-52 3:12 0:8')
    add('2:32','=5-2-5-7 ~-7:16')
    A='-63 7:2 a:6 -41 5:8'
    B='-12 3:8 -52-52'
    C='-6 3:12 -41 5:8'
    D='-1-713-41 5:8'
    E='-1-5 2:8 -52-52'
    F='-41 4:8 =5-2 -5:8'
    G='=6-3-71 ~1:16'
    pickup='A:12 eA:2 g fe:2 ~ea'
    turn='b:1 c:7 ~c5ab:2 c ba:2 ~a7'
    cadence=' ba:2 ~a7'
    add(pickup,A)
    add(turn,B)
    add('a:8 7aeA:2 g fe:2 ~ea',C)
    add('c:8 ~c5ab:2 c'+cadence,B)
    add('a:12 cd:2 e dc~cba7:2',D)
    add('a:8 ~a5ab:2 c'+cadence,E)
    add('5:8 ~55ab:2 c'+cadence,F)
    add('a:32',G)
    rows.extend(rows[8:16])
    lead='A:8 ~AeAB:2 C BA:2 ~Ag'
    variation='A:8 ~AeAE:2 D CB~BA:2 g'
    fall='e:12 dc:2 b a:8 7'
    x='-63 7:8 -4151'
    y='=6-713-4151'
    z='-1-523-52-52'
    w='-4146=5-2-5-7'
    for l in [x,B,x]:add(lead,l)
    add(variation,B)
    add(lead,y)
    add(lead,z)
    add(fall,w)
    add('a:32','=6:32')
    for i,(chord,phrase) in enumerate(zip(['(=6-3-6)','(=4-1-4)','(=1=5-1)','(=5-2-5)'],['eAgAeAgA','eAgAeAgA','eABCECBC','B:16 g:16'])):
        add(phrase,chord+':32')
    for i,(chord,phrase) in enumerate(zip(['(=6-3-6)','(=4-1-4)','(=1=5-1)','(=5-2-5)'],['5a7a5a7a','5a7a5a7a','5abcecba','b:16 7:16'])):
        add(phrase,chord*4+':8' if i<3 else chord+':16 '+chord*2+':8')
    rows.extend(rows[24:32])
    add('A:24 Ag','-637a37 a:8')
    add('f:24 fe','-415615 6:8')
    rows.extend(rows[2:5])
    add('a:24 a 76:2','-415 6:16 0')
    rows.extend(rows[6:8])
    assert len(rows)==56
    lines=['!!!OTL: In Love','!!!COM: July','**kern\t**kern','*staff2\t*staff1','*clefF4\t*clefG2','*k[b-e-a-d-]\t*k[b-e-a-d-]','*A-:\t*A-:','*M4/4\t*M4/4']
    for i,(l,r) in enumerate(rows,1):
        bar='='+str(i)+{1:'-',9:'|:',33:':|!|:',37:':|!|:',41:':|!'}.get(i,'')
        lines.append(bar+'\t'+bar)
        if i==33:lines.append('!\t!LO:TX:a:t=♩ = 100')
        for k in sorted(l.keys()|r.keys()):lines.append(l.get(k,'.')+'\t'+r.get(k,'.'))
    return '\n'.join(lines+['==\t==','*-\t*-',''])
if __name__=='__main__':
    from pathlib import Path
    Path('sources/in-love.krn').write_text(score(),encoding='utf8')


def fingering(groups,hand):
    # Hand-set recurring gestures shared by the introduction, bridge and coda.
    arp={1:'5212521',2:'5212521',3:'52131',4:'521',5:'52131',6:'5212',7:'5213',8:'5212'}
    patterns=arp if hand else {1:'54',2:'32',3:'5134',4:'33',5:'3234',6:'321',7:'5321',8:'2'}
    for m in range(1,57):
        notes=[a for g in groups for a in g if int(a['m'])==m]
        nums=None
        if m<=8 or m>=49:
            nums=patterns[m if m<=8 else m-48]
            if not hand and m in [49,50,54]:nums={49:'554',50:'332',54:'3321'}[m]
        if 9<=m<=32 or 41<=m<=48:
            section=(m-9)%8
            if m<=24:
                nums=(['5213521','5215151','51521','5215151','5131521','5215151','521521','5213'] if hand else
                      ['5254321','231345432','323454321','51345432','134543212','31345432','11345432','3'])[section]
            else:
                nums=(['5215213','5215151','5215213','5215151','53215213','53215151','53215321','5'] if hand else
                      ['31345432','31345432','31345432','312543212','31345432','31345432','543213','2'])[section]
        if 33<=m<=40:
            if hand:nums='521'*(len(notes)//3)
            else:nums={33:'14241424',34:'14241424',35:'12345323',36:'52',37:'14241424',38:'14241424',39:'12345321',40:'52'}[m]
        if nums:
            assert len(nums)==len(notes),(m,hand,nums,len(notes))
            for n,f in zip(notes,nums):n['f']=int(f)
