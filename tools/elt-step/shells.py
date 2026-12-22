import numpy as np,trimesh,json
D=np.load('eltmesh.npz');P=D['P'];S=0.2
def xf(v):return np.c_[v[:,0]*S,v[:,2]*S,-v[:,1]*S]
def vol(t):
  F=D[str(t)];u,inv=np.unique(F.ravel(),return_inverse=True);return trimesh.Trimesh(xf(P[u]),inv.reshape(-1,3),process=False)
def fit(pts):
  A=np.c_[2*pts,np.ones(len(pts))];b=(pts**2).sum(1);x=np.linalg.lstsq(A,b,rcond=None)[0];c=x[:3];r=np.sqrt(x[3]+c@c);return c,r
res={}
for name,t in [('dome',3),('doorL',4),('doorR',5)]:
  m=vol(t);pts,_=trimesh.sample.sample_surface(m,400000,seed=1)
  c,r=fit(pts)
  for _ in range(3):
    d=np.linalg.norm(pts-c,axis=1);sel=pts[d>np.percentile(d,40)];c,r=fit(sel)
  d=np.linalg.norm(pts-c,axis=1);outer=pts[d>r-1.2]
  v=outer-c;th=np.degrees(np.arccos(np.clip(v[:,1]/np.linalg.norm(v,axis=1),-1,1)));ph=np.degrees(np.arctan2(v[:,0],v[:,2]))%360
  res[name]=dict(c=c.round(3).tolist(),r=round(float(r),3),th=[float(th.min()),float(th.max())])
  np.save(f'ang_{name}.npy',np.c_[th,ph])
  print(name,c.round(2),round(r,2),'theta',th.min().round(1),th.max().round(1),'n',len(outer))
json.dump(res,open('shells.json','w'))
