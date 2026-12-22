import gmsh,sys,time,json
t=time.time()
gmsh.initialize();gmsh.option.setNumber('General.Terminal',0)
gmsh.option.setNumber('Geometry.OCCImportLabels',1)
gmsh.model.occ.importShapes(sys.argv[1]);gmsh.model.occ.synchronize()
print('import',time.time()-t)
vols=gmsh.model.getEntities(3);print('vols',len(vols),'surfs',len(gmsh.model.getEntities(2)))
out=[]
for d,tg in vols:
  bb=gmsh.model.getBoundingBox(d,tg);nm=gmsh.model.getEntityName(d,tg)
  out.append([tg,nm,[round(v,1) for v in bb]])
json.dump(out,open('/home/claude/alma/vols.json','w'))
print(gmsh.model.getBoundingBox(-1,-1))
