"""Arma index.html a partir de template.html, src/ y vendor/.
Uso: python3 build.py   (sin dependencias externas)"""
import json,os,sys
ROOT=os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0,os.path.join(ROOT,'tools'))
from chile_geo import SITES
J=lambda *p:os.path.join(ROOT,*p)
t=open(J('template.html'),encoding='utf-8').read()
three=open(J('vendor','three.min.js'),encoding='utf-8').read()
orb=open(J('vendor','OrbitControls.js'),encoding='utf-8').read()
files=['core.js','sources2.js','models.js','vltdome.js','atmodel.js','almamodel.js','eltmodel.js','models2.js','assets.js','sites.js','app.js','carimgs.js','ui.js']
app=''.join(open(J('src',f),encoding='utf-8').read()+'\n' for f in files)
# mapa de Chile (Natural Earth 50m, dominio público)
G=json.load(open(J('data','map_geo.json')))
LA0,LO0,K=-21.0,-72.8,46.0
def P(lon,lat): return ((lon-LO0)*0.9*K,(LA0-lat)*K)
def path(ring): return 'M'+' L'.join('%.1f,%.1f'%P(x,y) for x,y in ring)+'Z'
svg='<rect width="520" height="660" fill="#0b1220"/>'
for r in G['o']: svg+='<path d="%s" fill="#131c2b" stroke="#24344d" stroke-width="0.8"/>'%path(r)
for r in G['cl']: svg+='<path d="%s" fill="#27405f" stroke="#6f93c4" stroke-width="1"/>'%path(r)
for la in (-22,-24,-26,-28,-30,-32,-34):
    y=(LA0-la)*K;svg+='<line x1="0" x2="520" y1="%.1f" y2="%.1f" stroke="#ffffff" stroke-opacity=".06"/><text x="4" y="%.1f" fill="#6b7a8d" font-size="9">%d°S</text>'%(y,y,y-2,-la)
svg+='<text x="20" y="330" fill="#6b7a8d" font-size="11" font-style="italic">Océano Pacífico</text>'
names={'lasilla':'La Silla','paranal':'Paranal','armazones':'Armazones (ELT)','ctao':'CTAO-Sur','chajnantor':'Chajnantor (ALMA/APEX)','osf':'ALMA OSF','vitacura':'ESO Vitacura'}
dots=sorted([(n,P(lo,la)) for n,_nm,la,lo,*_ in SITES if n in names],key=lambda q:q[1][1]);ly=-1e9;out=[]
for n,(x,y) in dots:
    ty=max(y,ly+30);ly=ty;out.append((n,x,y,ty))
for n,x,y,ty in out: svg+='<path class="mline" d="M%.1f,%.1f L340,%.1f"/>'%(x,y,ty)
for n,x,y,ty in out: svg+='<circle class="mdot" data-s="%s" cx="%.1f" cy="%.1f" r="5"/><text class="mlab" data-s="%s" x="346" y="%.1f">%s</text>'%(n,x,y,n,ty+4,names[n])
svg+='<text x="12" y="16" fill="#6b7a8d" font-size="10">Natural Earth 50m · N arriba</text>'
t=t.replace('/*__MAPSVG__*/',svg)
for k,v in {'/*__THREE__*/':three,'/*__ORBIT__*/':orb,'/*__APP__*/':app}.items():
    t=t.replace(k,v.replace('</script>','<\\/script>'))
open(J('index.html'),'w',encoding='utf-8').write(t)
print('index.html',len(t)//1024,'KB')
