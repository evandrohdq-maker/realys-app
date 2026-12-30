import sys,os,time,numpy as np,cv2;sys.path[:0]=['/tmp/w/hp','/tmp/w/hp/py','/tmp/w/tex','/home/claude/evandrohdq-maker/realys-app/jogos3d'];import paint_np as N;from camera import proj;from mats import M;from scipy.spatial import cKDTree
n=sys.argv[1];fase=sys.argv[2];D=f'/tmp/w/hp/{n}/';os.makedirs(D+'work',exist_ok=True);m=M[n];d=np.load(f'/tmp/w/hs/{n}_forma.npz');V=d['v'].astype(float);F=d['t'].astype(np.int64);VN=N.vertex_normals(V,F);K='shmlcb'
def gira(a): r=np.radians(a);return np.array([[np.cos(r),0,-np.sin(r)],[0,1,0],[np.sin(r),0,np.cos(r)]])
def vista(a,S,z=.48):
    P=V@gira(a).T;x,y=S/2+P[:,0]*S*z,S/2-P[:,1]*S*z;fid,ba,dep=N.rasterize(x,y,-P[:,2],F,S,S);return x,y,P,fid,ba,dep,VN@gira(a).T
def visto(x,y,z,dep,tol=.012):
    S=dep.shape[0];i=np.clip(np.round(y-.5).astype(int),1,S-2);j=np.clip(np.round(x-.5).astype(int),1,S-2);return z<np.maximum.reduce([dep[i,j],np.where(np.isinf(dep[i,j]),-9,dep[i,j])])+tol,i,j
def pega(im,x,y): return cv2.remap(im.astype(np.float32),(x-.5).astype(np.float32)[None],(y-.5).astype(np.float32)[None],cv2.INTER_LINEAR)[0] if len(x)<32000 else np.concatenate([pega(im,x[k:k+30000],y[k:k+30000]) for k in range(0,len(x),30000)])
def arte():
    p=np.load(D+'cam.npy');r=cv2.imread(D+'ref.png',-1).astype(np.float32);H,W=r.shape[:2];q=max(H,W);A=np.zeros((q,q,4),np.float32);A[:H,:W]=r;x,y,P,R=proj(V,p,q);fid,ba,dep=N.rasterize(x,y,-P[:,2],F,q,q);nn=VN@R.T
    # ajuste fino: a pintura automática da frente vista do ângulo da arte serve de guia
    from scipy import ndimage as nd;_,(ey,ex)=nd.distance_transform_edt(cv2.erode((A[...,3]>235).astype(np.uint8),np.ones((5,5)))==0,return_indices=True);A[...,:3]=A[ey,ex,:3] # fora do desenho: a cor da beirada, nunca o branco do papel
    if not os.path.exists(D+'texture.png'): A[...,3]=cv2.erode(A[...,3],np.ones((11,11)))
    if not os.path.exists(D+'texture.png'): return A,p,q,dep
    lo=np.load(D+'work/prep.npz');Vl,Fl,uvc=lo['Vg'].astype(float),lo['F'],lo['uvc'];tex=cv2.imread(D+'texture.png');T=tex.shape[0];xl,yl,Pl,_=proj(Vl,p,q);fl,bl,_=N.rasterize(xl,yl,-Pl[:,2],Fl,q,q);uv=N.interp(uvc,np.arange(len(Fl)*3).reshape(-1,3),fl,bl,0.);g=cv2.remap(tex,(uv[...,0]*T).astype(np.float32),((1-uv[...,1])*T).astype(np.float32),1).astype(np.float32);g[fl<0]=128
    af=np.where(A[...,3:]>127,A[...,:3],128);eq=lambda i:cv2.GaussianBlur(cv2.createCLAHE(2.,(6,6)).apply(cv2.cvtColor(np.clip(i,0,255).astype(np.uint8),cv2.COLOR_BGR2GRAY)),(0,0),2);k=640/q;a_,g_=[cv2.resize(eq(i),None,fx=k,fy=k,interpolation=cv2.INTER_AREA) for i in (af,g)];ds=cv2.DISOpticalFlow_create(2);ds.setFinestScale(2);ds.setVariationalRefinementAlpha(40.);fw=ds.calc(g_,a_,None);fw=cv2.GaussianBlur(fw,(0,0),9);mg=np.linalg.norm(fw,axis=2,keepdims=True);fw*=np.minimum(1,16/np.maximum(mg,1e-6));fw=cv2.resize(fw,(q,q))/k
    yy,xx=np.mgrid[:q,:q].astype(np.float32);W_=cv2.remap(A,xx+fw[...,0],yy+fw[...,1],cv2.INTER_CUBIC,borderValue=0);cv2.imwrite(D+'flx.png',cv2.resize(np.hstack([g,W_[...,:3]*(W_[...,3:]>127),(g*.5+W_[...,:3]*.5)]),None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA));return np.clip(W_,0,255),p,q,dep
def pesoarte(X,Nn,Ar,p,q,dep):
    x,y,P,R=proj(X,p,q);z=-P[:,2];i=np.clip((y-.5).round().astype(int),0,q-1);j=np.clip((x-.5).round().astype(int),0,q-1);al=cv2.GaussianBlur(cv2.erode((Ar[...,3]>200).astype(np.float32),np.ones((5,5))),(0,0),2.5);dd=np.where(np.isinf(dep),9,dep).astype(np.float32);b=(np.abs(cv2.dilate(dd,np.ones((3,3)))-cv2.erode(dd,np.ones((3,3))))>.05).astype(np.float32);b=1-np.clip(cv2.GaussianBlur(cv2.dilate(b,np.ones((3,3))),(0,0),2)*1.6,0,1);vi=(z<dep[i,j]+.015);c=(Nn@R.T)[:,2];w=np.clip((c-.16)/.34,0,1);w=w*w*(3-2*w);return w*vi*pega(al,x,y)*pega(b,x,y),pega(Ar[...,:3],x,y),c
def suaviza(W,k):
    import scipy.sparse as sp;e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);G=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(V),)*2).tocsr();G=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
    for _ in range(k): W=.5*W+.5*(G@W)
    return W
def espelho():
    from scipy.optimize import minimize
    y0,nx,nz,yw=m['cabeca'];s=(V[:,1]>y0+.05)&(V[:,2]>nz+.12)&(abs(V[:,0]-nx)<.2);H=V[s];T_=cKDTree(H);Q=H[::max(1,len(H)//3000)];c0=np.array([nx,(y0+.9)/2,nz+.2])
    def uv_(p): a,b=p[1],p[2];u=np.array([np.cos(a)*np.cos(b),np.sin(b),-np.sin(a)*np.cos(b)]);return u,c0+np.array([p[0],0,0])
    def E(p): u,o=uv_(p);return np.minimum(T_.query(Q-2*((Q-o)@u)[:,None]*u)[0],.03).mean()
    o=minimize(E,[0,0,0],method='Nelder-Mead',options=dict(initial_simplex=np.array([[0,0,0],[.05,0,0],[0,.2,0],[0,0,.15]]),maxiter=150));print('espelho',o.fun,o.x.round(3));return uv_(o.x)
def rosto(X,Nx,Ar,p,q,dep,wa,ca):
    y0,nx,nz,yw=m['cabeca'];u,o=espelho();lado=(X-o)@u;XR=X-2*lado[:,None]*u;NR=Nx-2*(Nx@u)[:,None]*u;wm,cm,_=pesoarte(XR,NR,Ar,p,q,dep);hm=np.clip((X[:,1]-y0)/.05,0,1)*np.clip((X[:,2]-nz)/.05,0,1);dT=cKDTree(V).query(XR)[0];wm=wm*hm*np.clip(1-(dT-.012)/.02,0,1)
    g=np.clip(.5+lado/.03*np.sign((np.array([np.sin(np.radians(-np.load(D+'cam.npy')[0])),0,0])@u) or 1)*.5,0,1);return wm,cm,lado,hm
def tom(P,O,b,C2,wa,sg=.10): # leva o tom da arte para perto da emenda
    r=np.log((C2+9)/(b+9));out=np.zeros_like(b);rng=np.random.default_rng(1)
    for k in range(6):
        s=np.where((wa>.75)&(O[:,k]>.7))[0];a=np.where(O[:,k]>.02)[0]
        if len(s)<200: continue
        s=rng.choice(s,min(len(s),9000),replace=False);T_=cKDTree(P[s])
        for z0 in range(0,len(a),40000):
            j=a[z0:z0+40000];dd,ii=T_.query(P[j],k=40);w=np.exp(-dd**2/(2*.03**2)-0*dd)+1e-12;w=np.exp(-(dd-dd[:,:1])**2/(2*.035**2));mm=(np.clip(r[s],-1.1,1.1)[ii]*w[...,None]).sum(1)/w.sum(1)[:,None];out[j]+=O[j,k][:,None]*mm*np.exp(-dd[:,:1]**2/(2*sg**2))
    return out
if fase=='base':
    Ar,p,q,dep=arte();wa,ca,cz=pesoarte(V,VN,Ar,p,q,dep);lab=-np.ones(len(V),int);best=np.zeros(len(V))
    for a in (180,90,270):
        x,y,P,fid,ba,dp,nn=vista(a,1000);vi,i,j=visto(x,y,-P[:,2],dp);L=np.full((1000,1000),K.index(m['padrao']),np.uint8)
        for k,po in m[f'v{a}']: cv2.fillPoly(L,[np.array(po,np.int32)],K.index(k))
        f=nn[:,2]*(1.15 if a==180 else 1);o=vi&(f>.3)&(f>best);lab[o]=L[i,j][o];best[o]=f[o]
    c=ca/255;pele=(c[:,1]>c[:,2]*1.02)&(c[:,1]>c[:,0]*1.25)&(c[:,1]>.13);o=(wa>.5)&(best<.62);lab[o&pele]=0;lab[o&~pele]=-1
    for r in range(1):
        k=lab>=0;_,i=cKDTree(np.c_[V[k],VN[k]*.05]).query(np.c_[V[~k],VN[~k]*.05]);lab[~k]=lab[k][i]
    if 'proibe' in m: o,k=m['proibe'](V,lab);lab[o]=k
    O=np.eye(6)[lab];O=suaviza(O,6);cor=np.array([m['cor'][k][::-1] for k in K]);print('partes',np.bincount(lab,minlength=6))
    # cor medida na própria arte, por material
    for k in range(6):
        s=(lab==k)&(wa>.8)
        if k==0: s&=pele&(c[:,1]>.2)
        if K[k] in 'h': continue
        if s.sum()>400: med=np.median(ca[s],0)/255;print(K[k],s.sum(),med[::-1].round(2));cor[k]=cor[k]*.65+med*.35 if K[k]!='s' else cor[k]*.72+med*.28
    b=O@cor;H=suaviza(V,14)-V;cav=-(H*VN).sum(1);cav=cav/(np.percentile(np.abs(cav),90)+1e-9);H2=suaviza(V,90);cv2_=-((H2-V)*VN).sum(1);cv2_=cv2_/(np.percentile(np.abs(cv2_),90)+1e-9);luz=np.clip(VN@(np.array([-.25,.75,.35])/.865),-1,1);rs=np.random.default_rng(3);ru=suaviza(rs.standard_normal(len(V)),8);ru/=ru.std();ru2=suaviza(rs.standard_normal(len(V)),60);ru2/=ru2.std()
    ru3=suaviza(rs.standard_normal(len(V)),3);ru3/=ru3.std();g=np.clip(ru2*.8+ru*.7-.55,0,1)*np.clip(.6+ru3*.5,0,1) # gasto do metal e do couro
    kc=O@np.array([.20,.30,.34,.34,.2,.3]);kg=O@np.array([.30,.18,.22,.22,.15,.2]);kr=O@np.array([.05,.04,.10,.11,.05,.10])
    s=(.76+.44*luz)*(1+kc*np.clip(cav,-1.7,1.4))*(1+kg*np.clip(cv2_,-1.7,1.3))*(1+kr*(ru+ru2*.8));br=(np.clip(cav-.7,0,1.5)*.9+g*.55)[:,None]*(O[:,[2]]*np.array([.24,.29,.33])+O[:,[3]]*np.array([.06,.10,.15])+O[:,[5]]*np.array([.05,.08,.11]))*(.55+.45*np.clip(luz,0,1))[:,None];b=np.clip(b*s[:,None]*1.1+br,0,1)*255
    b=np.clip((b+9)*np.exp(tom(V,O,b,ca,wa))-9,0,255)
    if 'cabeca' in m: wm,cm,_,hm=rosto(V,VN,Ar,p,q,dep,wa,ca);b=b*(1-wm[:,None])+cm*wm[:,None]
    C=b*(1-wa[:,None])+ca*wa[:,None];np.savez(D+'work/base.npz',C=C.astype(np.float32),wa=wa.astype(np.float32),b=b.astype(np.float32),O=O.astype(np.float32))
    L=[]
    for a in (0,30,90,135,180,225,270,330):
        x,y,P,fid,ba,_,_=vista(a,1000);i=N.interp(C,F,fid,ba,58.);L.append(cv2.resize(i,(500,500),interpolation=cv2.INTER_AREA))
    cv2.imwrite(D+'base.png',np.clip(np.vstack([np.hstack(L[:4]),np.hstack(L[4:])]),0,255).astype(np.uint8))

def refina(ims,vis,f=.38,passos=3,sem=5): # repinta por pedaços, um modelo por vez na memória
    import pinta as Q;W=[];lat=[]
    for im in ims: lat.append(Q.ses('vae_encoder.onnx').run(None,{'image':(im.transpose(2,0,1)[None]*2-1).astype(np.float32)})[0]*Q.SC)
    n_=int(50*f);sk=max(1,n_//passos);ts=[(n_-i*sk)*20-1 for i in range(min(passos,(n_+sk-1)//sk))];X=[]
    for q,(l,v) in enumerate(zip(lat,vis)):
        r=np.random.default_rng(sem+q);a=Q.AC[ts[0]];x=np.sqrt(a)*l+np.sqrt(1-a)*r.standard_normal((1,4,64,64))
        for i,t in enumerate(ts):
            e=Q.ses('unet_q.onnx').run(None,{'sample':x.astype(np.float32),'timestep':np.array([t]),'encoder_hidden_states':Q.EM[Q.V.index(v)][None],'timestep_cond':Q.TC})[0];a=Q.AC[t];s=t*10.;den=s/np.sqrt(s*s+.25)*(x-np.sqrt(1-a)*e)/np.sqrt(a)
            if i+1<len(ts): ap=Q.AC[ts[i+1]];x=np.sqrt(ap)*den+np.sqrt(1-ap)*r.standard_normal((1,4,64,64))
            else: x=den
        X.append(x);print('pedaço',q+1,len(lat),flush=True)
    return [np.clip((Q.ses('vae_decoder.onnx').run(None,{'latent':(x/Q.SC).astype(np.float32)})[0][0].transpose(1,2,0)+1)/2,0,1) for x in X]
if fase=='pinta':
    z=np.load(D+'work/base.npz');C=z['C'];ANG=[int(a) for a in sys.argv[3].split(',')];f=float(sys.argv[4]) if len(sys.argv)>4 else .38;S=896;ims=[];vis=[];G={}
    NM={180:'back',90:'left',270:'right',135:'back_left',225:'back_right',45:'front_left',315:'front_right'}
    for a in ANG:
        _,_,_,fid,ba,_,_=vista(a,S*2);i=N.interp(C,F,fid,ba,128.);i=cv2.resize(i,(S,S),interpolation=cv2.INTER_AREA);G[a]=i
        for y in (0,384):
            for x in (0,384): ims.append(np.clip(i[y:y+512,x:x+512,::-1]*1.25/255,0,1) if 0 else i[y:y+512,x:x+512,::-1]/255);vis.append(NM[a])
    np.savez(D+'work/ims.npz',i=np.array(ims));del V,F,VN,C,z,d;O=refina(ims,vis,f);k=0;r=np.clip((np.arange(512)+1)/128.,0,1)
    for a in ANG:
        ac=np.zeros((S,S,3));w=np.zeros((S,S,1))
        for y in (0,384):
            for x in (0,384):
                wy=np.ones(512) if y==0 else r.copy();wx=np.ones(512) if x==0 else r.copy()
                if y==0: wy=np.minimum(wy,r[::-1])
                if x==0: wx=np.minimum(wx,r[::-1])
                q=(wy[:,None]*wx[None])[...,None];ac[y:y+512,x:x+512]+=O[k]*q;w[y:y+512,x:x+512]+=q;k+=1
        o=(ac/w)[...,::-1]*255;gg=G[a].astype(np.float32);bl=lambda q:cv2.GaussianBlur(q.astype(np.float32),(0,0),22);o=np.clip(o*np.clip((bl(gg)+6)/(bl(o)+6),.5,1.9),0,255);cv2.imwrite(D+f'p{a}.png',o);cv2.imwrite(D+f'p{a}_v.png',np.hstack([G[a],o]))
if fase=='assa': # junta tudo numa pintura só, no corpo leve que vai para o jogo
    import xatlas,fast_simplification as fs,corpo_arte as K9
    nt=int(sys.argv[3]) if len(sys.argv)>3 else 16000;T=2048;v,t=fs.simplify(K9.taubin(V.copy(),F,2).astype(np.float32),F.astype(np.int32),target_count=nt,agg=5);at=xatlas.Atlas();at.add_mesh(v,t.astype(np.uint32));co=xatlas.ChartOptions();co.max_iterations=3;co.max_cost=4.;po=xatlas.PackOptions();po.resolution=T;po.padding=4;po.bilinear=True;at.generate(co,po);vm,ix,uv=at[0];print('triângulos',len(t),'ilhas',at.chart_count,'uso',round(at.utilization,2))
    uvc=uv[ix].reshape(-1,2);Fu=np.arange(len(t)*3).reshape(-1,3);tr=cKDTree(V);vn=VN[tr.query(v)[1]];(Pt,Nt),cob=N.uv_raster(uvc.astype(np.float32),Fu,[v[t.reshape(-1)],vn[t.reshape(-1)]],T);I=np.nonzero(cob);X=Pt[I].astype(float);dd,ii=tr.query(X,k=3);w3=1/(dd+1e-4);w3/=w3.sum(1,keepdims=True);X=(V[ii]*w3[...,None]).sum(1);Nx=(VN[ii]*w3[...,None]).sum(1);Nx/=np.linalg.norm(Nx,axis=1,keepdims=True)+1e-9
    z=np.load(D+'work/base.npz');bs=(z['C'][ii]*w3[...,None]).sum(1);Ar,p,q,dep=arte();wa,ca,_=pesoarte(X,Nx,Ar,p,q,dep)
    def compoe(X,Nx,bs,Ov):
        ac=bs*.06;ws=np.full(len(X),.06);S=896
        for a in (180,135,225,90,270):
            im=cv2.imread(D+f'p{a}.png').astype(np.float32);_,_,_,fid,_,dp,_=vista(a,S);P=X@gira(a).T;x,y=S/2+P[:,0]*S*.48,S/2-P[:,1]*S*.48;vi,i,j=visto(x,y,-P[:,2],dp,.004);e=np.where(np.isinf(dp),9,dp).astype(np.float32);bd=((cv2.dilate(e,np.ones((3,3)))-cv2.erode(e,np.ones((3,3))))>.05).astype(np.float32);bd=1-np.clip(cv2.GaussianBlur(cv2.dilate(bd,np.ones((3,3))),(0,0),1.6)*1.7,0,1);c=(Nx@gira(a).T)[:,2];w=np.clip((c-.25)/.75,0,1)**3*vi*bd[i,j]*(1.4 if a==180 else 1);cor=pega(im,x,y);cor=cor*.72+bs*.28;ac+=cor*w[:,None];ws+=w
        fim=ac/ws[:,None];sk=Ov[:,[0]];sk=sk*(1-np.clip((X[:,[1]]-m['cabeca'][0])/.05,0,1)*np.clip((X[:,[2]])/.05,0,1)) if 'cabeca' in m else sk;md=np.array([m['cor']['s'][::-1]])*255;ln=(fim.mean(1,keepdims=True)/md.mean());alv=fim*np.array([1.05,.955,1.03])*np.clip(ln,.3,1.6)**.55;fim=fim*(1-sk)+alv*sk;
        return fim
    fv=compoe(V,VN,z['C'],z['O']);wv,cv_,_=pesoarte(V,VN,Ar,p,q,dep);tv=tom(V,z['O'],fv,cv_,wv);fim=compoe(X,Nx,bs,(z['O'][ii]*w3[...,None]).sum(1));fim=np.clip((fim+9)*np.exp((tv[ii]*w3[...,None]).sum(1))-9,0,255)
    if 'cabeca' in m: # o lado que a arte não mostra vem do lado que ela mostra, com passagem macia
        wm,cm,lado,hm=rosto(X,Nx,Ar,p,q,dep,wa,ca);a2=wa**2;m2=(wm*.95)**2*hm;s2=a2+m2+1e-6;mx=(ca*a2[:,None]+cm*m2[:,None])/s2[:,None];al=np.maximum(wa,wm)[:,None];h_=hm[:,None]*(wm>.02)[:,None];fim=(fim*(1-al)+mx*al)*h_+(fim*(1-wa[:,None])+ca*wa[:,None])*(1-h_)
    else: fim=fim*(1-wa[:,None])+ca*wa[:,None]
    # pele cinza (brilho ou sombra do desenho longe do lugar) volta para a cor da pele; a cabeça fica como está
    ps=np.clip((sum((z['O'][ii[:,q]][:,0]*w3[:,q]) for q in range(3))-.6)/.3,0,1);mx_,mn_=fim.max(1),fim.min(1);sat=(mx_-mn_)/(mx_+1);cz=np.clip((.30-sat)/.14,0,1)*ps*(X[:,1]<m.get('cabeca',(9,))[0]);hue=np.array(m['cor']['s'][::-1]);hue=hue/hue.mean();fim=fim*(1-cz[:,None])+fim.mean(1)[:,None]*hue*cz[:,None]*.92
    tx=np.zeros((T,T,3),np.float32);tx[I]=fim;kn=cob.copy();tx,_=N.fill(tx,kn,10);cv2.imwrite(D+'final.png',np.clip(tx[::-1],0,255));np.savez(D+'leve.npz',v=v,t=t,uvc=uvc.astype(np.float32),n=vn.astype(np.float32))
    import vert;L=vert.rende(v.astype(float),t.astype(np.int64),uvc,cv2.imread(D+'final.png'),(0,45,90,135,180,225,270,315),720,luz=False);cv2.imwrite(D+'fver.png',np.clip(np.vstack([np.hstack(L[:4]),np.hstack(L[4:])]),0,255))
