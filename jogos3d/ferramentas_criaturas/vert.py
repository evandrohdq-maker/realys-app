import sys,numpy as np,cv2;sys.path[:0]=['/tmp/w/hp/py'];import paint_np as N
def rende(V,F,uvc,tex,angs,S=600,zoom=.48,foco=(0,0),luz=True):
    L=[];nc=len(F);Fu=np.arange(nc*3).reshape(-1,3);cv_=F.reshape(-1);vn=N.vertex_normals(V,F);T=tex.shape[0]
    for a in angs:
        r=np.radians(a);R=np.array([[np.cos(r),0,-np.sin(r)],[0,1,0],[np.sin(r),0,np.cos(r)]]);P=V@R.T;s=S*2
        fid,ba,_=N.rasterize(s/2+(P[:,0]-foco[0])*s*zoom,s/2-(P[:,1]-foco[1])*s*zoom,-P[:,2],F,s,s);uv=N.interp(uvc,Fu,fid,ba,0.);n=N.interp(vn@R.T,F,fid,ba,0.)
        c=cv2.remap(tex,(uv[...,0]*T-.5).astype(np.float32),((1-uv[...,1])*T-.5).astype(np.float32),cv2.INTER_LINEAR).astype(np.float32)
        if luz: c*=(.78+.42*np.clip(n[...,0]*-.3+n[...,1]*.55+n[...,2]*.6,-.4,1))[...,None]
        c[fid<0]=(58,52,48);L.append(cv2.resize(c,(S,S),interpolation=cv2.INTER_AREA))
    return L
if __name__=='__main__':
    n=sys.argv[1];d=np.load(f'/tmp/w/hp/{n}/work/prep.npz');tex=cv2.imread(f'/tmp/w/hp/{n}/'+(sys.argv[2] if len(sys.argv)>2 else 'texture.png'));L=rende(d['Vg'].astype(float),d['F'],d['uvc'],tex,(0,45,90,135,180,225,270,315),500);cv2.imwrite(f'/tmp/w/hp/{n}/vert.png',np.clip(np.vstack([np.hstack(L[:4]),np.hstack(L[4:])]),0,255).astype(np.uint8))
