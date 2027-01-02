# caveira de poucos pontos para os portos (src/cais9.js): python3 caveira_leve.py → mod/e_caveira.bin, no formato de estatua.py, na medida da caveira9.bin
import struct, numpy as np, fast_simplification as fs
b=open('mod/caveira9.bin','rb').read();n,t=struct.unpack('<II',b[:8]);o=8;p=np.frombuffer(b,'<i2',n*3,o).reshape(-1,3)/12000;o+=n*6+(n%2)*2;i=np.frombuffer(b,'<u2',t,o).reshape(-1,3)
u,v=np.unique(np.round(p,4),axis=0,return_inverse=True);f=v.ravel()[i];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])];p,f=fs.simplify(u.astype('f4'),f.astype('i4'),target_count=1100)
open('mod/e_caveira.bin','wb').write(struct.pack('<II',len(p),len(f))+np.round(p*20000).astype('<i2').tobytes()+b'\0'*(-(len(p)*6)%4)+f.astype('<u2').tobytes());print(n,t,'->',len(p),len(f))
