import numpy as np,trimesh,json,base64,math
import fast_simplification as fs
D=np.load('eltmesh.npz');P=D['P']
keys=set(k for k in D.files if k!='P')
R=lambda a,b:list(range(a,b+1))
G={'base':[1,2,41,42,43]+R(44,60)+[115,116,208,209]+R(210,219),
 'dome':R(61,70)+R(71,107)+R(108,111)+[117]+R(118,207)+R(220,222),
'az':[6]+R(14,17)+R(19,40),'alt':[13,18],'m1':R(7,12)}
tgt={'base':5000,'dome':8000,'doorL':2200,'doorR':2200,'az':6000,'alt':5500,'m1':2500}
S=0.2
def xf(v):return np.c_[v[:,0]*S,v[:,2]*S,-v[:,1]*S]
AXALT=np.array([0,162*S,-2*S])  # scene coords of altitude axis (y up, z=-Y)
out={};stats={}
missing=[t for g in G.values() for t in g if str(t) not in keys];print('missing',missing)
for g,tags in G.items():
  ms=[]
  for t in tags:
    if str(t) not in keys:continue
    F=D[str(t)];u,inv=np.unique(F.ravel(),return_inverse=True)
    ms.append(trimesh.Trimesh(xf(P[u]),inv.reshape(-1,3),process=False))
  m=trimesh.util.concatenate(ms);m.merge_vertices();m.update_faces(m.nondegenerate_faces())
  n0=len(m.faces);r=max(0,1-tgt[g]/n0)
  v2,f2=fs.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int32),target_reduction=r)
  v2=v2.astype(np.float64)
  if g in('alt','m1'):v2=v2-AXALT
  bb=[v2.min(0).round(1).tolist(),v2.max(0).round(1).tolist()];stats[g]=(n0,len(f2),bb)
  q=400
  p=np.round(v2*q).astype(np.int16) if np.abs(v2).max()*q<32760 else None
  assert p is not None,(g,np.abs(v2).max())
  ix=f2.astype(np.uint16).ravel()
  out[g]={'p':base64.b64encode(p.tobytes()).decode(),'i':base64.b64encode(ix.tobytes()).decode()}
for k,v in stats.items():print(k,v)
# door axis (model coords -> scene)
A=np.array([0,44.1,136.0]);B=np.array([0,-105.5,324.0])
meta={'q':400,'alt':AXALT.round(3).tolist(),'dA':xf(A[None])[0].round(3).tolist(),'dB':xf(B[None])[0].round(3).tolist()}
SH=json.load(open('shells_enc.json'))
EX=json.load(open('eltextra.json'));meta['sh']=EX['shells'];meta['edges']=EX['edges']
for k,v in SH.items():out[k]={'p':v['p'],'i':v['i']}
js='const ELTMODEL='+json.dumps({'m':meta,'g':out},separators=(',',':'))+';\n'
open('/home/claude/twin/src/eltmodel.js','w').write(js);print(len(js)//1024,'KB',meta)
