import numpy as np,json
from scipy import ndimage as ndi
from PIL import Image
R=json.load(open('shells.json'))
out={}
for name,(dt,dp) in {'dome':(2.0,2.5),'doorL':(2.0,2.0),'doorR':(2.0,2.0)}.items():
  a=np.load(f'ang_{name}.npy');nt=int(180/dt);npf=int(360/dp)
  H,_,_=np.histogram2d(a[:,0],a[:,1],bins=[nt,npf],range=[[0,180],[0,360]])
  occ=H>=3
  occ=ndi.binary_closing(occ,iterations=1,border_value=0)|occ
  occ=ndi.binary_opening(occ,iterations=1)
  out[name]=occ
  Image.fromarray((occ*255).astype(np.uint8)).resize((npf*3,nt*3),0).save(f'occ_{name}.png')
  print(name,occ.sum())
np.savez('occ.npz',**out)
