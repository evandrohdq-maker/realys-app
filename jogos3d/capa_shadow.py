# Shadow (folha do Evandro, 01/01/2027): o corpo do assassino com a capa rasgada mais comprida e vermelha. Gera mod/h_shadow.*
import numpy as np,struct,json,shutil
from PIL import Image
M='mod/';b=bytearray(open(M+'h_assassino.bin','rb').read());nc=struct.unpack_from('<I',b,0)[0];H=json.loads(b[4:4+nc]);N=H['nv'];i=4+nc
L=N*6+((-N*6)&3);p=np.frombuffer(b[i:i+N*6],'<i2').reshape(-1,3).astype(float)/12000;j=i+L;j+=N*3+((-N*3)&3);uv=np.frombuffer(b[j:j+N*4],'<u2').reshape(-1,2)/65535
im=Image.open(M+'h_assassino_c.jpg').convert('RGB');a=np.asarray(im).astype(float)/255;W=im.size[0];r,g,bb=a[...,0],a[...,1],a[...,2]
verm=np.clip((r-np.maximum(g,bb)-.035)/.06,0,1)*np.clip((.74-np.maximum(g,bb)/(r+1e-4))/.12,0,1)
q=verm[np.clip((uv[:,1]*W).astype(int),0,W-1),np.clip((uv[:,0]*W).astype(int),0,W-1)]
# vizinhos: a barra acompanha o pano
pt=.92;k=(p[:,1]<pt)&(p[:,1]>.3);R=np.hypot(p[:,0],p[:,2]);print('pano',(k&(q>.5)).sum(),p[k&(q>.5)].min(0),p[k&(q>.5)].max(0))
from scipy.spatial import cKDTree
T=cKDTree(p[k&(q>.5)]);d,_=T.query(p);m=k&(d<.02);q2=m.astype(float)
tras=np.clip((p[:,2]+.02)/.06,0,1);y=p[:,1].copy();hem=p[m,1].min();est=(hem-.13)/(pt-hem)
u=np.clip((pt-y)/(pt-hem),0,1);p[:,1]-=q2*(pt-y)*est*(.25+.75*tras);p[:,2]+=q2*tras*u**2*.07
b[i:i+N*6]=np.round(p*12000).astype('<i2').tobytes();open(M+'h_shadow.bin','wb').write(b)
l=r[...,None];novo=np.concatenate([np.clip(l**.62*.98,0,.74),l*.1,l*.11],2);o=a*(1-verm[...,None])+novo*verm[...,None];Image.fromarray((np.clip(o,0,1)*255).astype('u1')).save(M+'h_shadow_c.jpg',quality=88)
for s in ('_n.jpg','_r.jpg'): shutil.copy(M+'h_assassino'+s,M+'h_shadow'+s)
