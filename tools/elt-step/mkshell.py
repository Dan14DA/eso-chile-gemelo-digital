import numpy as np,json,base64
from scipy import ndimage as ndi
R=json.load(open('shells.json'));O=np.load('occ.npz')
steps={'dome':(2.0,2.5),'doorL':(2.0,2.0),'doorR':(2.0,2.0)}
def cellpts(name,occ):
  dt,dp=steps[name];c=np.array(R[name]['c']);r=R[name]['r']
  ii,jj=np.nonzero(occ);pts=[]
  for a in np.linspace(0.1,0.9,4):
    for b in np.linspace(0.1,0.9,4):
      t=np.radians((ii+a)*dt);p=np.radians((jj+b)*dp)
      pts.append(c+r*np.c_[np.sin(t)*np.sin(p),np.cos(t),np.sin(t)*np.cos(p)])
  return np.vstack(pts)
def toang(name,pts):
  c=np.array(R[name]['c']);v=pts-c;n=np.linalg.norm(v,axis=1)
  return np.degrees(np.arccos(np.clip(v[:,1]/n,-1,1))),np.degrees(np.arctan2(v[:,0],v[:,2]))%360
# dome occupancy = full band minus door coverage
dt,dp=steps['dome'];nt,npf=O['dome'].shape
cov=np.zeros_like(O['dome'])
for d in ['doorL','doorR']:
  th,ph=toang('dome',cellpts(d,O[d]));cov[np.clip((th/dt).astype(int),0,nt-1),(ph/dp).astype(int)%npf]=True
cov=ndi.binary_closing(cov,iterations=2);cov=ndi.binary_fill_holes(cov);cov=ndi.binary_erosion(cov,iterations=1)
T=(np.arange(nt)+0.5)*dt
domeocc=((T>=0)&(T<=101))[:,None]&~cov
occs={'dome':domeocc,'doorL':O['doorL'],'doorR':O['doorR']}
res={}
for name,occ in occs.items():
  dt,dp=steps[name];nt,npf=occ.shape;c=np.array(R[name]['c']);r=R[name]['r']
  V={};A=[];F=[]
  def vid(i,j):
    k=(i,j%npf)
    if k not in V:V[k]=len(A);A.append([i*dt,(j%npf)*dp])
    return V[k]
  cells=[]
  for i in range(nt):
    for j in range(npf):
      if occ[i,j]:
        a,b,cc,d=vid(i,j),vid(i,j+1),vid(i+1,j+1),vid(i+1,j);F+=[[a,d,b],[b,d,cc]]
  A=np.array(A,float)
  # boundary edges
  O2=lambda i,j:occ[i,j%npf] if 0<=i<nt else False
  nb={}
  def addE(u,v):nb.setdefault(u,set()).add(v);nb.setdefault(v,set()).add(u)
  for i in range(nt):
    for j in range(npf):
      if not occ[i,j]:continue
      if not O2(i-1,j):addE(vid(i,j),vid(i,j+1))
      if not O2(i+1,j):addE(vid(i+1,j),vid(i+1,j+1))
      if not O2(i,j-1):addE(vid(i,j),vid(i+1,j))
      if not O2(i,j+1):addE(vid(i,j+1),vid(i+1,j+1))
  B=[k for k,v in nb.items() if len(v)==2]
  for it in range(6):
    A2=A.copy()
    for k in B:
      n1,n2=list(nb[k]);pa=A[[n1,n2]].copy()
      for q in pa:
        dphi=q[1]-A[k,1]
        if dphi>180:q[1]-=360
        if dphi<-180:q[1]+=360
      A2[k]=0.5*A[k]+0.25*(pa[0]+pa[1])
    A=A2
  t=np.radians(A[:,0]);p=np.radians(A[:,1])
  P=c+r*np.c_[np.sin(t)*np.sin(p),np.cos(t),np.sin(t)*np.cos(p)]
  F=np.array(F);q=400;pp=np.round(P*q).astype(np.int16)
  res[name+'S']={'p':base64.b64encode(pp.tobytes()).decode(),'i':base64.b64encode(F.astype(np.uint16).ravel().tobytes()).decode()}
  print(name,len(P),len(F),len(B))
json.dump(res,open('shells_enc.json','w'))
