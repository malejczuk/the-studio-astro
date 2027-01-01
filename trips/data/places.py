import json,csv,unicodedata,re,sys
import pathlib
H=pathlib.Path(__file__).resolve().parent
R=str(H/'src')+'/'   # downloaded sources, see README.md
OUT=str(H.parent.parent/'public'/'trips')+'/'
F=R+'cities500.txt'
ctry=json.load(open(R+'countries.json'))
def norm(s): return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()).strip()
import math,collections
grid=collections.defaultdict(list)
for c in json.load(open(R+'cities.json/cities.json')):
    la,lo=float(c['lat']),float(c['lng']); grid[(c['country'],round(la),round(lo))].append((la,lo,norm(c['name']),c['admin1']))
stat=collections.Counter()
def region(cc,name,la,lo,old):
    n=norm(name);best=None
    for i in(-1,0,1):
        for j in(-1,0,1):
            for a,o,m,ad in grid.get((cc,round(la)+i,round(lo)+j),()):
                d=math.hypot(a-la,(o-lo)*math.cos(math.radians(la)))+(0 if m==n else .15)
                if ad and(best is None or d<best[0]): best=(d,ad)
    if best and best[0]<.6:
        stat['same' if best[1]==old else 'changed']+=1; ch[cc]+=best[1]!=old; return best[1]
    stat['none']+=1; return old
ch=collections.Counter()
big=[];small=[];used=set()
for l in open(F,encoding='utf8'):
    f=l.rstrip('\n').split('\t')
    if len(f)<19 or f[7] in('PPLX','PPLH','PPLQ','PPLW','PPLCH'): continue
    pop=int(f[14] or 0)
    f[10]=region(f[8],f[1],float(f[4]),float(f[5]),f[10])
    e=f[15] or f[16]
    e=int(float(e)) if e else None
    if e is not None and e<-500: e=None
    al=[]
    if pop>=15000 or f[7]=='PPLC':
        seen={norm(f[1])}
        for a in [f[2]]+f[3].split(','):
            if a.isascii() and 3<len(a)<22 and a[0].isupper() and not a.isupper() and "'" not in a:
                n=norm(a)
                if n not in seen: seen.add(n); al.append(n)
    elif norm(f[2])!=norm(f[1]): al=[norm(f[2])]
    r=[f[1],f[8],f[10],round(float(f[4]),4),round(float(f[5]),4),pop,e]+(['|'.join(al)] if al else [])
    used.add(f[8]+'.'+f[10])
    (big if pop>=10000 or f[7] in('PPLC','PPLA') else small).append(r)
ex=[]
AD={a['code']:a['name'] for a in json.load(open(R+'cities.json/admin1.json'))}
FIX={'Punta del Diablo':'Rocha','Santa Teresa':'Puntarenas','Montezuma':'Puntarenas','Monteverde':'Puntarenas','Utila':'Bay','Ko Phi Phi':'Krabi','Khao Sok':'Surat','Bukit Lawang':'North Sumatra','Cherating':'Pahang','O Cebreiro':'Galicia','Mount Cook Village':'Canterbury','Plitvice Lakes':'Lika','El Valle de Antón':'Cocl','Kaza':'Himachal','Caleta Tortel':'Ays','Ko Lipe':'Satun','Song Kul':'Naryn','Tash Rabat':'Naryn','Langar':'Gorno','Sesriem':'Hardap','Sossusvlei':'Hardap','Landmannalaugar':'South','Milford Sound':'Southland','Lake Louise':'Alberta','Field':'British'}
for r in big+small:
    if r[1]=='TH' and r[0] in('Ko Pha Ngan','Ko Lanta'): r+=[''] if len(r)<8 else []; r[7]=(r[7]+'|koh phangan|ko phangan' if 'Pha' in r[0] else r[7]+'|koh lanta').strip('|')
    if r[0]=='Machupicchu' and r[1]=='PE': r+=[''] if len(r)<8 else []; r[7]=(r[7]+'|aguas calientes|machu picchu pueblo').strip('|')
for l in open(H/'extra-places.txt',encoding='utf8'):
    f=[x.strip() for x in l.rstrip('\n').split('|')]
    (cc,_,own),n,la,lo,e=f[0].partition('.'),f[1],float(f[2]),float(f[3]),int(f[4]) if f[4] else None; pop=int(f[5]) if len(f)>5 and f[5] else 0
    # replace a same-named listed place only when it is the same spot
    dup=[r for r in big+small if r[1]==cc and norm(r[0])==norm(n) and math.hypot(r[3]-la,(r[4]-lo)*math.cos(math.radians(la)))<.12]
    if dup: print('already listed',n); continue
    near=min((math.hypot(r[3]-la,(r[4]-lo)*math.cos(math.radians(la)))*69,r[1],r[0]) for r in big+small if abs(r[3]-la)<2 or r[1]==cc)
    if own and cc+'.'+own not in AD: print('no such region',f[0],n)
    if not own and (near[1]!=cc or near[0]>25): print('CHECK',n,cc,near)
    rg=own or FIX.get(n) and next((c.split('.')[1] for c,v in AD.items() if c[:2]==cc and norm(v).startswith(norm(FIX[n]))),'') or region(cc,n,la,lo,''); used.add(cc+'.'+rg)
    if not rg: print('no region',n)
    ex.append([n,cc,rg,la,lo,pop,e,'|'.join(norm(x) for x in f[6:] if x),1])
small+=ex
# Towns from OpenStreetMap that GeoNames leaves out (see towns.py). They come without population or elevation
CA={'AB':'01','BC':'02','MB':'03','NB':'04','NL':'05','NS':'07','ON':'08','PE':'09','QC':'10','SK':'11','YT':'12','NT':'13','NU':'14'}
spot=collections.defaultdict(list)
def keep(r): spot[r[1],round(r[3]*5),round(r[4]*5)].append((r[3],r[4],[norm(r[0])]+(r[7].split('|') if len(r)>7 else [])))
for r in big+small: keep(r)
def listed(cc,n,la,lo):
    for i in(-1,0,1):
        for j in(-1,0,1):
            for a,o,ns in spot.get((cc,round(la*5)+i,round(lo*5)+j),()):
                d=math.hypot(a-la,(o-lo)*math.cos(math.radians(la)))
                # the same name close by, or nearly the same name on the same spot
                if d<.12 and n in ns or d<.05 and any(x[:4]==n[:4] for x in ns): return True
more=[]
for l in open(R+'towns.tsv',encoding='utf8'):
    cc,iso,n,la,lo,_=l.rstrip('\n').split('\t'); la=float(la); lo=float(lo); k=norm(n)
    # names in other alphabets can't be typed or drawn here
    if cc not in ctry or len(k)<2 or not all('LATIN' in unicodedata.name(c,'') for c in n if c.isalpha()) or listed(cc,k,la,lo): continue
    rg=CA.get(iso[3:],'') if cc=='CA' else region(cc,n,la,lo,'')
    if rg: used.add(cc+'.'+rg)
    more.append([n,cc,rg,la,lo,0,None]); keep(more[-1])
print(len(more),'more from OpenStreetMap',collections.Counter(r[1] for r in more).most_common(12))
small+=more
def w(n,a): 
    s='[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in a)+'\n]'
    open(OUT+n,'w',encoding='utf8').write(s); print(n,len(a),len(s.encode())//1024,'KB')
w('places-large.json',big); w('places-small.json',small)
adm=json.load(open(R+'cities.json/admin1.json'))
w('regions.json',[[a['code'],a['name']] for a in adm if a['code'] in used])
have={a['code'] for a in adm}; print('missing regions',len(used-have),sum(1 for r in big+small if r[1]+'.'+r[2] not in have))
w('countries.json',[[k,v['name'],str(v['isonumeric']).zfill(3)] for k,v in ctry.items()])
for n in ['Lima','Cusco','Puno','La Paz','Uyuni','San Pedro de Atacama','Santiago','Buenos Aires','Colonia del Sacramento','Montevideo','Ho Chi Minh City','Kyiv','Kathmandu','Potosí','Vang Vieng','Machupicchu','Mendoza','Valparaíso','Copacabana','Huacachina']:
    m=[r for r in big+small if r[0]==n]; m.sort(key=lambda r:-r[5]); print(n,m[:2])

print(stat,len(ex))
print('; '.join(f'{r[0]}={AD.get(r[1]+"."+r[2])}' for r in ex))
