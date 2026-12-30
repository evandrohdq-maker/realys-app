# Criatura inteira a partir da arte (30/12/2026): o corpo (frente, lados e costas) vem do TripoSR (licença MIT, /tmp/w/tsr/t.py); a pele da frente é o próprio desenho e o resto usa a cor do corpo com os materiais do desenho.
# python3 corpo_arte.py <pasta arte 4x> <pasta corpos> <nome...> → mod/a_<nome>.bin, .webp, _m.webp e mod/arte.json
import numpy as np,cv2,struct,json,sys,os
import copia_arte as C, fast_simplification as fs
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
A=np.array
def viz(t,n): i=np.concatenate([t[:,0],t[:,1],t[:,2]]);j=np.concatenate([t[:,1],t[:,2],t[:,0]]);W=coo_matrix((np.ones(len(i)*2),(np.r_[i,j],np.r_[j,i])),shape=(n,n)).tocsr();W.data[:]=1;return W
def media(W,x,k=1):
    d=np.asarray(W.sum(1)).ravel()[:,None]
    for _ in range(k): x=(W@x)/d*.5+x*.5
    return x
def taubin(v,t,k,la=.5,mu=-.52):
    W=viz(t,len(v));d=np.asarray(W.sum(1)).ravel()[:,None]
    for _ in range(k):
        for f in (la,mu): v=v+f*((W@v)/d-v)
    return v
def normais(v,t): u=v[t];c=np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0]);n=np.zeros_like(v);[np.add.at(n,t[:,q],c) for q in range(3)];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
CAM,FOC=1.9,.5/np.tan(np.radians(20))
def tela(v): d=CAM-v[:,0];return .5+FOC*v[:,1]/d,.5-FOC*v[:,2]/d,d
def corpo(nome,pa,pc,JS,alvo=15000):
    k=C.CR[nome];I=cv2.imread(f'{pa}/{nome}_4x.png');H,W=I.shape[:2];m=C.mascara(I,k);D=np.load(f'{pc}/{nome}_mesh.npz');v,t,c=D['v'].astype(float),D['t'],D['c'].astype(float);qx,qy,s=D['q']
    # maior pedaço, sem os riscos de grade
    from scipy.sparse.csgraph import connected_components as cc
    _,l=cc(viz(t,len(v)));g=np.bincount(l).argmax();ok=l==g;ix=np.cumsum(ok)-1;t=ix[t[ok[t].all(1)]];v,c=v[ok],c[ok];v0=v.copy();v=taubin(v,t,k.get('alisa3',22))
    vs,ts=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=1-2*alvo/len(t));vs=vs.astype(float);us=np.unique(ts);ix=-np.ones(len(vs),int);ix[us]=np.arange(len(us));vs=vs[us];ts=ix[ts];q=cKDTree(v).query(vs,k=4)[1];cs=c[q].mean(1);v,t,c=vs,ts,cs;n=normais(v,t);cen=v-v.mean(0)
    if (n*cen).sum()<0: t=t[:,::-1];n=-n
    # onde cada ponto cai no desenho, e se a câmera do desenho enxerga ele
    ux,uy,d=tela(v);Z=700;px,py=ux*s+qx,uy*s+qy;zb=np.full((Z,Z),1e9);T3=np.stack([ux*Z,uy*Z,d],1)[t]
    for a in T3:
        x0,y0=np.floor(a[:,:2].min(0)).astype(int);x1,y1=np.ceil(a[:,:2].max(0)).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,Z-1),min(y1,Z-1)
        if x1<x0 or y1<y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));e1,e2=a[1,:2]-a[0,:2],a[2,:2]-a[0,:2];de=e1[0]*e2[1]-e1[1]*e2[0]
        if abs(de)<1e-9: continue
        w1=((X-a[0,0])*e2[1]-(Y-a[0,1])*e2[0])/de;w2=((Y-a[0,1])*e1[0]-(X-a[0,0])*e1[1])/de;o=(w1>=-.02)&(w2>=-.02)&(w1+w2<=1.02);z=a[0,2]+w1*(a[1,2]-a[0,2])+w2*(a[2,2]-a[0,2]);S=zb[y0:y1+1,x0:x1+1];S[o]=np.minimum(S[o],z[o])
    vis=d<nd.map_coordinates(np.minimum(zb,9),[np.clip(uy*Z,0,Z-1),np.clip(ux*Z,0,Z-1)],order=0)+.02;vw=A([CAM,0,0])-v;vw/=np.linalg.norm(vw,axis=1,keepdims=True);fr=(n*vw).sum(1);dn=nd.distance_transform_edt(m);yi,xi=np.clip(py.round().astype(int),0,H-1),np.clip(px.round().astype(int),0,W-1);zt=np.full((Z,Z),-1e9)
    for a in T3:
        x0,y0=np.floor(a[:,:2].min(0)).astype(int);x1,y1=np.ceil(a[:,:2].max(0)).astype(int);x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,Z-1),min(y1,Z-1)
        if x1>=x0 and y1>=y0: S=zt[y0:y1+1,x0:x1+1];np.maximum(S,a[:,2].min(),out=S)
    tras=d>nd.map_coordinates(np.maximum(zt,0),[np.clip(uy*Z,0,Z-1),np.clip(ux*Z,0,Z-1)],order=0)-.09
    wf=vis*np.clip((fr-.18)/.27,0,1)*np.clip((dn[yi,xi]-1)/7,0,1);Wv=viz(t,len(v));wf=np.minimum(wf,media(Wv,wf[:,None],2)[:,0]*1.15);wb=tras*np.clip((-fr+.02)/.2,0,1)*np.clip((dn[yi,xi]+1)/5,0,1);wb=np.minimum(wb,media(Wv,wb[:,None],2)[:,0]*1.15)
    # desenho e corpo no mesmo tom: a cor do corpo é corrigida pelos pontos que os dois mostram
    f=cv2.GaussianBlur(I,(0,0),9)[yi,xi,::-1].astype(float)/255;o=wf>.8;lin=lambda q:np.clip(q,0,1)**2.2;ca=np.zeros_like(c)
    for ch in range(3): qs=np.linspace(0,1,24);ca[:,ch]=np.interp(c[:,ch],np.maximum.accumulate(np.quantile(c[o,ch],qs)+np.arange(24)*1e-6),np.quantile(f[o,ch],qs))
    c=media(Wv,ca,2)
    # ossos em 3D: o fundo de cada junta é o meio do corpo naquele ponto
    B=k['ossos'];nomes=list(B);bs=.0;esc=k.get('altura',2.)/(v[:,2].max()-v[:,2].min());pt=np.stack([px,py],1);tr=cKDTree(pt)
    def j3(p,r=26):
        i=tr.query_ball_point(p,r) or tr.query(p,k=30)[1];x=v[i,0];xm=(np.quantile(x,.95)+np.quantile(x,.05))/2;dd=CAM-xm;return A([xm,((p[0]-qx)/s-.5)*dd/FOC,-((p[1]-qy)/s-.5)*dd/FOC])
    J0=A([j3(B[q][1]) for q in nomes]);J1=A([j3(B[q][2]) for q in nomes]);e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);G=coo_matrix((np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1),(e[:,0],e[:,1])),shape=(len(v),)*2).tocsr();Dg=[]
    for i,q in enumerate(nomes):
        a,b=J0[i],J1[i];tt=np.clip(((v-a)@(b-a))/((b-a)@(b-a)+1e-9),0,1);ds=np.linalg.norm(v-a-tt[:,None]*(b-a),axis=1);sec=(tt*6).astype(int);src=np.concatenate([np.where(sec==u)[0][np.argsort(ds[sec==u])[:14]] for u in range(7) if (sec==u).any()]);src=src[ds[src]<np.quantile(ds[src],.8)+1e-6];rr=k.get('raio3',{}).get(q,B[q][3]);Dg.append(dijkstra(G,directed=False,indices=src,min_only=True)/rr*160+ds*.25/rr*160)
    lb=A(Dg).argmin(0);w=np.eye(len(nomes))[lb];w=media(Wv,w,k.get('mole3',9));i4=np.argsort(-w,1)[:,:4];w4=np.take_along_axis(w,i4,1);w4/=w4.sum(1,keepdims=True)
    # tronco: some a ranhura que o programa inventa nas costas; no resto só um alisado leve, para não perder cinto, placa e bota
    pt9=nomes.index('peito');lis=np.clip(1-wf*2,0,1)*media(Wv,(lb==pt9).astype(float)[:,None],3)[:,0]
    for _ in range(k.get('alisa_costas',16)):
        for f9 in (.5,-.505): v=v+f9*lis[:,None]*(media(Wv,v,1)*2-v-v)
    n=normais(v,t)
    # do outro lado da cabeça: só pele e cabelo, sem risco de olho ou boca
    hc=(lb==nomes.index('cabeca'));lh=np.clip(1-wf*1.6,0,1)[:,None]*media(Wv,hc.astype(float)[:,None],2);wf=np.where(hc,wf*np.clip((fr-.3)/.25,0,1),wf);c0=c.copy();cm=media(Wv,c,26);c=c*(1-lh)+cm*lh
    # peças que dão a volta (braçadeira, ombreira, saiote, perneira): por trás aparece a mesma peça do desenho. Joelho, pé, mão, fivela e rosto nunca vão para trás
    vai=np.zeros(len(v))
    for q,(xa,ya,xb,yb) in k.get('volta',[]): vai=np.maximum(vai,(lb==nomes.index(q))*(px>xa)*(px<xb)*(py>ya)*(py<yb))
    vai=media(Wv,vai[:,None],2)[:,0];wf=np.maximum(wf,wb*np.clip(vai*2.2-.2,0,1))
    # materiais: pelo desenho onde ele aparece; no resto, pela cor do corpo mais parecida
    MT,_=C.materiais(I,m,k);mo=MT[yi,xi];ob=wf>.6;K=cKDTree(np.c_[c[ob]*3,v[ob]*.9]);mk=mo[ob][K.query(np.c_[c*3,v*.9],k=9)[1]].mean(1);mm=mk*(1-wf[:,None])+mo*wf[:,None];mm=media(Wv,mm,3);mm/=mm.sum(1,keepdims=True)
    if 'costas' in k: # tronco nu na frente é nu atrás: pele com coluna e omoplata, e a correia passando
        q=k['costas'];es=(lb==nomes.index('peito'))&(wf<.45);u=np.clip((py-q['y'][0])/(q['y'][1]-q['y'][0]),0,1);a=media(Wv,(es&(py>q['y'][0])&(py<q['y'][1])).astype(float)[:,None],4)[:,0];a=np.clip((a-.25)*2,0,1)*np.clip(1-wf*2.2,0,1);sk=np.quantile(c[ob&(mo[:,0]>.8)],.42,axis=0);dx=(px-(q['col'][0]+(q['col'][1]-q['col'][0])*u))/q['larg'];au=np.abs(dx);sh=1-.5*np.exp(-(dx/.08)**2)*np.clip(u*3,0,1)+.28*np.exp(-((au-.2)/.1)**2-((u-.75)/.35)**2)+.28*np.exp(-((au-.48)/.2)**2-((u-.32)/.16)**2)-.4*np.exp(-((au-.3-.5*np.abs(u-.32))/.06)**2)*(u>.1)*(u<.6);c=c*(1-a[:,None])+np.clip(sk*sh[:,None],0,1)*a[:,None];mm=mm*(1-a[:,None])+np.eye(5)[0]*a[:,None]
        (x0,y0),(x1,y1)=q['correia'];L=np.hypot(x1-x0,y1-y0);ds=np.abs((px-x0)*(y1-y0)-(py-y0)*(x1-x0))/L;b9=(np.clip((34-ds)/6,0,1)*a*(py>y0)*(py<y1));cr=c[ob&(mo[:,2]>.7)].mean(0);c=c*(1-b9[:,None])+cr*1.1*b9[:,None];mm=mm*(1-b9[:,None])+np.eye(5)[2]*b9[:,None]
    lu=c@A([.3,.59,.11]);te=.34;c=c*(1-mm[:,:1]*.6)+c*A([.86,1.,.8])*mm[:,:1]*.6;c=np.where(((mm[:,0]>.5)&(lu>te))[:,None],c*(te+(lu-te)*.25)[:,None]/np.maximum(lu,1e-3)[:,None],c)
    # sai com frente = +z
    M=lambda p:np.stack([(p[:,1]-v[:,1].mean())*esc,(p[:,2]-v[:,2].min())*esc,p[:,0]*esc],1);cz=M(v)[:,2].mean();P=M(v);P[:,2]-=cz;N=np.stack([n[:,1],n[:,2],n[:,0]],1);JJ=M(J0);JJ[:,2]-=cz;r=720/max(H,W);_,(ey,ex)=nd.distance_transform_edt(~(dn>3),return_indices=True);cv2.imwrite(f'mod/a_{nome}.webp',cv2.resize(I[ey,ex],(int(W*r),int(H*r)),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,90])
    u8=lambda q:(np.clip(q,0,1)*255).round().astype('u1');uv=np.stack([px/W,1-py/H],1);nv=len(v);b=struct.pack('<II',nv,len(t)*3)+(P*12000).round().astype('<i2').tobytes()+(uv*65535).round().clip(0,65535).astype('<u2').tobytes()+u8(mm[:,:4]).tobytes()+u8(np.c_[c,wf]).tobytes()+t.astype('<u2').tobytes()+(N*127).round().astype('i1').tobytes()+i4.astype('u1').tobytes()+u8(w4).tobytes();open(f'mod/a_{nome}.bin','wb').write(b)
    cv2.imwrite(f'mod/a_{nome}_m.webp',np.concatenate([C.quilt(I[q[1]:q[3],q[0]:q[2]],seed=3+i,forca=(.8,.62,.8,.8,.55)[i]) for i,q in enumerate(k['tiras'])],0),[cv2.IMWRITE_WEBP_QUALITY,86]);JS[nome]=dict(ossos=[[q,[round(float(z),3) for z in JJ[i]],nomes.index(B[q][0]) if B[q][0] else -1] for i,q in enumerate(nomes)],olhos=[]);print(nome,'pontos',nv,'faces',len(t),'KB',len(b)//1024,os.path.getsize(f'mod/a_{nome}.webp')//1024,'desenho cobre',round(float((wf>.5).mean()),2));np.savez(f'/tmp/w/tsr/{nome}_fim.npz',v=v,t=t,c=np.where(wf[:,None]>.5,I[yi,xi,::-1]/255.,c),lb=np.eye(3)[lb%3]*.6+.2,w=wf)
if __name__=='__main__':
    arq='mod/arte.json';JS=json.load(open(arq)) if os.path.exists(arq) else {}
    for q in sys.argv[3:]: corpo(q,sys.argv[1],sys.argv[2],JS)
    json.dump(JS,open(arq,'w'))
