import sys,numpy as np,cv2;from vert import *
n=sys.argv[1];d=np.load(f'/tmp/w/hs/{n}_forma.npz');V=d['v'].astype(float);F=d['t'].astype(np.int64);S=1000
for a in map(int,sys.argv[2:]):
    r=np.radians(a);R=np.array([[np.cos(r),0,-np.sin(r)],[0,1,0],[np.sin(r),0,np.cos(r)]]);P=V@R.T;fid,ba,_=N.rasterize(S/2+P[:,0]*S*.48,S/2-P[:,1]*S*.48,-P[:,2],F,S,S);nn=N.interp(N.vertex_normals(P,F),F,fid,ba,0.);c=(nn@np.array([-.3,.5,.7])).clip(0,1)*200+30;c[fid<0]=0;c=np.repeat(c[...,None],3,2).astype(np.uint8).copy()
    for k in range(0,S,50): cv2.line(c,(k,0),(k,S),(0,90,160) if k%100 else (0,160,255),1);cv2.line(c,(0,k),(S,k),(0,90,160) if k%100 else (0,160,255),1)
    for k in range(0,S,100): cv2.putText(c,str(k),(k+2,12),0,.42,(0,255,0),1);cv2.putText(c,str(k),(2,k+12),0,.42,(0,255,0),1)
    cv2.imwrite(f'/tmp/w/hp/{n}/gr{a}.png',c)
