import gmsh,sys,time,json,numpy as np,re
t=time.time()
gmsh.initialize();gmsh.option.setNumber('General.Terminal',0)
gmsh.option.setNumber('Geometry.OCCImportLabels',1)
gmsh.model.occ.importShapes(sys.argv[1]);gmsh.model.occ.synchronize()
skip=set(range(223,246))|{112,113,114}
gmsh.model.occ.remove([(3,t_) for t_ in skip],recursive=True);gmsh.model.occ.synchronize()
print('import',time.time()-t,flush=True)
gmsh.option.setNumber('Mesh.MeshSizeMin',1.5);gmsh.option.setNumber('Mesh.MeshSizeMax',25)
gmsh.option.setNumber('Mesh.MeshSizeFromCurvature',10);gmsh.option.setNumber('Mesh.Algorithm',1)
gmsh.option.setNumber('Mesh.MaxNumThreads2D',2)
gmsh.model.mesh.generate(2);print('mesh',time.time()-t,flush=True)
nt,nc,_=gmsh.model.mesh.getNodes();P=nc.reshape(-1,3);idx={int(a):i for i,a in enumerate(nt)}
out={}
for d,tg in gmsh.model.getEntities(3):
  _,surfs=gmsh.model.getAdjacencies(3,tg)
  tris=[]
  for s in surfs:
    et,_,en=gmsh.model.mesh.getElements(2,s)
    for e,n in zip(et,en):
      if e==2:tris.append(np.array([idx[int(x)] for x in n]).reshape(-1,3))
  if tris:out[str(tg)]=np.vstack(tris)
np.savez_compressed('/home/claude/alma/eltmesh.npz',P=P,**out)
print('done',time.time()-t,len(P),sum(len(v) for v in out.values()))
