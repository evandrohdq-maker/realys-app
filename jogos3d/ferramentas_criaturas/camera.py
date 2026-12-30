# acha de que ângulo a arte foi desenhada em relação ao corpo 3D
import sys,numpy as np,cv2;sys.path[:0]=['/tmp/w/hp/py'];import paint_np as N;from scipy.optimize import minimize
def proj(V,p,S):
    y,x,s,tx,ty,f,ro=p;a,b,c=np.radians([y,x,ro]);Ry=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]);Rz=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]);R=Rz@Rx@Ry;P=V@R.T;k=1/(1-P[:,2]*f);return S/2+(P[:,0]*k*s+tx)*S/2,S/2-(P[:,1]*k*s+ty)*S/2,P,R
def sil(V,F,p,S):
    x,y,P,_=proj(V,p,S);T=np.stack([x,y],1)[F];m=np.zeros((S,S),np.uint8)
    cv2.fillPoly(m,[],1) if 0 else None
    for q in np.round(T*8).astype(np.int32): cv2.fillConvexPoly(m,q,1,shift=3)
    return m
if __name__=='__main__':
    n=sys.argv[1];d=np.load(f'/tmp/w/hs/{n}_forma.npz');import fast_simplification as fs
    v,t=fs.simplify(d['v'],d['t'].astype(np.int32),target_count=5000);v=v.astype(float)
    r=cv2.imread(f'/tmp/w/hp/{n}/ref.png',-1);H,W=r.shape[:2];q=max(H,W);S=160;M=np.zeros((q,q),np.uint8);M[:H,:W]=r[...,3];M=(cv2.resize(M,(S,S),interpolation=cv2.INTER_AREA)>127)
    dt=cv2.distanceTransform((~M).astype(np.uint8),cv2.DIST_L2,5);di=cv2.distanceTransform(M.astype(np.uint8),cv2.DIST_L2,5);D=np.minimum(dt+di,12)
    def E(p):
        m=sil(v,t,p,S)>0;return (D*(m!=M)).sum()/M.sum()*1.+(1-(m&M).sum()/(m|M).sum())+.002*abs(p[1])/10+.05*abs(p[5]-.12)
    ys,xs=np.where(M);bh=(ys.max()-ys.min())/S;best=None
    for y in range(-50,51,10):
        for x in (-10,0,10,20):
            s=bh/1.0;p=[y,x,s,0,0,.12,0]
            m=sil(v,t,p,S);a,b=np.where(m);
            p[3]+=(xs.mean()-b.mean())*2/S;p[4]-=(ys.mean()-a.mean())*2/S;e=E(p)
            if best is None or e<best[0]: best=(e,p)
    print(best);p=best[1]
    for k in range(4):
        z=np.array([8,6,.05,.05,.05,.08,3])/(1+k*.7);sx=np.vstack([p]+[np.array(p)+np.eye(7)[i]*z[i] for i in range(7)]);o=minimize(E,p,method='Nelder-Mead',options=dict(initial_simplex=sx,maxiter=260,xatol=1e-3,fatol=1e-4));p=o.x;print(o.fun,np.round(p,3),flush=True)
    np.save(f'/tmp/w/hp/{n}/cam.npy',p)
    S=700;m=sil(v,t,p,S);A=np.full((q,q,3),255,np.uint8);A[:H,:W]=np.where(r[...,3:]>127,r[...,:3],255);A=cv2.resize(A,(S,S),interpolation=cv2.INTER_AREA);B=d['v'].astype(float);f=d['t'].astype(np.int64);x,y,P,R=proj(B,p,S);fid,ba,_=N.rasterize(x,y,-P[:,2],f,S,S);nn=N.interp(N.vertex_normals(B,f)@R.T,f,fid,ba,0.);c=(nn@np.array([-.3,.5,.7])).clip(0,1)*220+20;c[fid<0]=255;c=np.repeat(c[...,None],3,2);cv2.imwrite(f'/tmp/w/hp/{n}/cam.png',np.hstack([A,c,A*.5+c*.5]).astype(np.uint8))
