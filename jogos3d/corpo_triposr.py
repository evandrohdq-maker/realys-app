import sys,numpy as np,cv2,onnxruntime as R,time
sys.path.insert(0,'/home/claude/evandrohdq-maker/realys-app/jogos3d'); import copia_arte as C
from skimage.measure import marching_cubes
n=sys.argv[1];I=cv2.imread(f'/tmp/w/copia/{n}_4x.png');m=C.mascara(I,C.CR[n]).astype(np.float32);m=cv2.GaussianBlur(m,(0,0),1.5);ys,xs=np.where(m>.5);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1;h,w=y1-y0,x1-x0;s=int(max(h,w)/.85);cv=np.full((s,s,3),.5,np.float32);oy,ox=(s-h)//2,(s-w)//2;a=m[y0:y1,x0:x1,None];cv[oy:oy+h,ox:ox+w]=I[y0:y1,x0:x1,::-1].astype(np.float32)/255*a+.5*(1-a)
im=cv2.resize(cv,(512,512),interpolation=cv2.INTER_AREA);cv2.imwrite(n+'_in.png',im[...,::-1]*255)
t=time.time();e=R.InferenceSession('triposr_encoder.onnx');sc=e.run(None,{'image':im[None].astype(np.float32)})[0][0];del e;np.save(n+'_sc.npy',sc);print('corpo',time.time()-t,flush=True)
f=R.InferenceSession('triposr_field.onnx');N=256;r=.87;g=np.linspace(-r,r,N,dtype=np.float32);D=np.zeros((N,N,N),np.float32)
for i in range(N):
    p=np.stack(np.meshgrid(g[i:i+1],g,g,indexing='ij'),-1).reshape(-1,3);D[i]=f.run(None,{'scene_code':sc,'positions':p})[0].reshape(N,N)
v,t_,_,_=marching_cubes(D,25.);v=v/(N-1)*2*r-r;c=np.concatenate([f.run(None,{'scene_code':sc,'positions':v[i:i+60000].astype(np.float32)})[1] for i in range(0,len(v),60000)])
np.savez(n+'_mesh.npz',v=v,t=t_,c=c,q=np.array([x0-ox,y0-oy,s]));print(v.shape,v.min(0),v.max(0),time.time()-t)
