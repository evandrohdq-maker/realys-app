# Copia a criatura da arte: contorno, cor e proporção saem do próprio desenho (Evandro, 30/12/2026: "exatamente como tá lá").
# python3 copia_arte.py <pasta da arte 4x> <nome...> → mod/a_<nome>.bin, mod/a_<nome>.webp e mod/arte.json. Frente = +z. As costas são completadas aqui.
import numpy as np,cv2,struct,json,sys,os
from scipy import ndimage as nd
from scipy.sparse import coo_matrix,csgraph
from scipy.sparse.linalg import spsolve
from scipy.sparse import csr_matrix
A=np.array
def mascara(I,k):
    H,W=I.shape[:2];f=I.astype(np.float32);bo=np.concatenate([f[:12].reshape(-1,3),f[:,:12].reshape(-1,3),f[:,-12:].reshape(-1,3)]);bg=np.median(bo,0);d=np.abs(f-bg).max(2);sat=f.max(2)-f.min(2);m=((d>58)|(sat>34)).astype(np.uint8)
    yb=np.arange(H)[:,None];m[(yb>H*.9)&(f.max(2)>88)&(sat<26)]=0;chao=k.get('chao',H);m[chao:]=0;m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8));g=np.where(m>0,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype(np.uint8);g[cv2.erode(m,np.ones((9,9),np.uint8))>0]=cv2.GC_FGD;g[(d<16)&(sat<12)&(cv2.dilate(m,np.ones((25,25),np.uint8))==0)]=cv2.GC_BGD
    a,b=np.zeros((1,65)),np.zeros((1,65));cv2.grabCut(I,g,None,a,b,3,cv2.GC_INIT_WITH_MASK);m=((g==1)|(g==3));m[chao:]=0;L,n=nd.label(m);t=nd.sum(m,L,range(1,n+1));m=np.isin(L,[i+1 for i in range(n) if t[i]>k.get('min',900)])
    fu,n=nd.label(~m) # furo pequeno é brilho do metal, não é vão
    for i in range(1,n+1):
        z=fu==i
        if z.sum()<k.get('furo',500): m|=z
    for p in k.get('tira',[]): q=np.zeros((H,W),np.uint8);cv2.fillPoly(q,[A(p)],1);m&=q==0
    return m
def incha(m,c=3.): # altura arredondada a partir do contorno
    idx=-np.ones(m.shape,int);n=m.sum();idx[m]=np.arange(n);y,x=np.where(m);R,C,V=[np.arange(n)],[np.arange(n)],[np.full(n,4.)]
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)):
        yy,xx=np.clip(y+dy,0,m.shape[0]-1),np.clip(x+dx,0,m.shape[1]-1);j=idx[yy,xx];o=j>=0;R.append(np.where(o)[0]);C.append(j[o]);V.append(np.full(o.sum(),-1.))
    u=spsolve(csr_matrix((np.concatenate(V),(np.concatenate(R),np.concatenate(C))),shape=(n,n)),np.full(n,c));h=np.zeros(m.shape);h[m]=np.sqrt(np.maximum(u,0));return h
def quilt(a,n=256,b=84,o=30,seed=3,forca=1.): # costura de retalhos pelo caminho de menor diferença: textura nova, sem repetir desenho
    a=a.astype(np.float32);r=np.random.default_rng(seed);h,w=a.shape[:2];f=max(1.,(b+6)/min(h,w));a=cv2.resize(a,None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC) if f>1 else a;ba=cv2.GaussianBlur(a,(0,0),min(a.shape[:2])/3);a=(a-ba)*forca+np.median(a,(0,1))*(.62+.38*forca);h,w=a.shape[:2];N=n+o;p=b-o;m9=int(np.ceil(N/p));O=np.zeros((m9*p+o,m9*p+o,3),np.float32)
    def corte(e): # programação dinâmica, de cima para baixo
        c=e.copy()
        for y in range(1,len(c)): l=np.pad(c[y-1],1,constant_values=1e9);c[y]+=np.minimum(np.minimum(l[:-2],l[1:-1]),l[2:])
        x=int(c[-1].argmin());P=[x]
        for y in range(len(c)-2,-1,-1): z=slice(max(0,x-1),x+2);x=max(0,x-1)+int(c[y][z].argmin());P.append(x)
        return P[::-1]
    for i in range(m9):
        for j in range(m9):
            Y,X=i*p,j*p;best=None
            for _ in range(60):
                y,x=r.integers(h-b+1),r.integers(w-b+1);t=a[y:y+b,x:x+b];e=0
                if j: e+=((t[:,:o]-O[Y:Y+b,X:X+o])**2).sum()
                if i: e+=((t[:o]-O[Y:Y+o,X:X+b])**2).sum()
                if best is None or e<best[0]: best=(e,t)
            t=best[1];M=np.ones((b,b),np.float32)
            if j:
                for y,c in enumerate(corte(((t[:,:o]-O[Y:Y+b,X:X+o])**2).sum(2))): M[y,:c]=0
            if i:
                for x,c in enumerate(corte(((t[:o]-O[Y:Y+o,X:X+b])**2).sum(2).T)): M[:c,x]=0
            M=cv2.GaussianBlur(M,(0,0),1.2)[...,None] if i or j else M[...,None];O[Y:Y+b,X:X+b]=O[Y:Y+b,X:X+b]*(1-M)+t*M
    O=O[:N,:N];w9=np.linspace(0,1,o)[:,None,None];O[:o]=O[:o]*w9+O[n:n+o]*(1-w9);O[:,:o]=O[:,:o]*w9.transpose(1,0,2)+O[:,n:n+o]*(1-w9.transpose(1,0,2));return np.clip(O[:n,:n],0,255).astype(np.uint8)
def materiais(I,m,k):
    f=cv2.GaussianBlur(I,(0,0),2).astype(np.float32);b,g,r=f[...,0],f[...,1],f[...,2];lum=.11*b+.59*g+.3*r;mx,mn=f.max(2),f.min(2);sat=(mx-mn)/(mx+1);H9=k.get('pele_e',lambda b,g,r:(g>r*.98)&(g>b*1.18))
    pele=H9(b,g,r)&(lum>26);couro=~pele&(r>b*1.32)&(lum>24);pano=~pele&~couro&(lum<k.get('pano_l',34));ferro=~pele&~couro&~pano;cab=np.zeros_like(pele)
    for p in k.get('cabelo',[]): q=np.zeros(m.shape,np.uint8);cv2.fillPoly(q,[A(p)],1);cab|=(q>0)&~pele
    for q in (pele,couro,pano,ferro): q&=~cab
    C=np.stack([q&m for q in(pele,ferro,couro,pano,cab)],-1).astype(np.float32);C=cv2.GaussianBlur(C,(0,0),k.get('mancha',11));C=C**3;C/=C.sum(2,keepdims=True)+1e-9;f1=cv2.erode(m.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))>0;f2=cv2.erode(m.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27)))>0;al=f1|(f2&(cv2.dilate(f1.astype(np.uint8),np.ones((67,67),np.uint8))==0));_,(iy,ix)=nd.distance_transform_edt(~al,return_indices=True);D=C[iy,ix];D=cv2.GaussianBlur(D,(0,0),7);D=D**2.5;D/=D.sum(2,keepdims=True)+1e-9
    for poly,q in k.get('mat',[]): z=np.zeros(m.shape,np.uint8);cv2.fillPoly(z,[A(poly)],1);D[z>0]=np.eye(5,dtype=np.float32)[q]
    return D,None
def copia(nome,k,pasta,JS):
    I=cv2.imread(f'{pasta}/{nome}_4x.png');H,W=I.shape[:2];m=mascara(I,k);ys,xs=np.where(m);y1=ys.max();y0=ys.min();esc=2./(y1-y0);cx=k['cx']
    g=k.get('g',8);mg=cv2.resize(m.astype(np.float32),(W//g,H//g),interpolation=cv2.INTER_AREA);h9=mg>.5;nh,nw=h9.shape
    # ossos: juntas marcadas no desenho; cada pedaço do corpo pertence ao osso mais perto andando POR DENTRO do corpo
    B=k['ossos'];nomes=list(B);D=np.full((len(B),nh,nw),1e6);cu=np.where(h9,1.,1e5)
    from skimage.graph import MCP_Geometric
    for i,n in enumerate(nomes):
        a,b=A(B[n][1],float)/g,A(B[n][2],float)/g;pts={(int(np.clip(round(a[1]+(b[1]-a[1])*t),0,nh-1)),int(np.clip(round(a[0]+(b[0]-a[0])*t),0,nw-1))) for t in np.linspace(0,1,24)};D[i]=MCP_Geometric(cu).find_costs(list(pts))[0]/B[n][3]
    lab=D.argmin(0);lab[~h9]=-1;Wt=np.stack([(lab==i).astype(float) for i in range(len(B))]);s=k.get('mole',2.6);mm=h9.astype(float)
    for _ in range(3): Wt=np.stack([nd.gaussian_filter(w*mm,s)/(nd.gaussian_filter(mm,s)+1e-6) for w in Wt])
    bordo=cv2.dilate(h9.astype(np.uint8),np.ones((3,3),np.uint8))>0;ii=nd.distance_transform_edt(~h9,return_distances=False,return_indices=True);Wt=Wt[:,ii[0],ii[1]]
    zb=A([B[n][4] if len(B[n])>4 else 0. for n in nomes]);zm=np.tensordot(zb,Wt,1);h=incha(h9,k.get('c',2.7))*g*esc;hx=k.get('grosso',.3);h=hx*np.tanh(h/hx)*k.get('fundo',.98)
    # relevo fino tirado da luz do desenho
    lum=cv2.resize(cv2.cvtColor(I,cv2.COLOR_BGR2GRAY),(nw,nh),interpolation=cv2.INTER_AREA).astype(float)/255;re=nd.gaussian_filter(lum,1.)-nd.gaussian_filter(lum,5.);re=re*k.get('relevo',.07)*np.clip(h/.08,0,1)
    fr=zm+h+re;tr=zm-h*k.get('costas',.95)+re*.5
    yy,xx=np.where(bordo);idv=-np.ones(bordo.shape,int);n=len(yy);idv[yy,xx]=np.arange(n);px=(xx+.5)*g;py=(yy+.5)*g
    # a borda do corpo encosta certinho no contorno do desenho; a cor da borda vem de um pouco mais para dentro
    dt,(cyy,cxx)=nd.distance_transform_edt(~m,return_indices=True);qy,qx=np.clip(py.astype(int),0,H-1),np.clip(px.astype(int),0,W-1);fora=~h9[yy,xx];px=np.where(fora,cxx[qy,qx],px);py=np.where(fora,cyy[qy,qx],py);den=cv2.erode(m.astype(np.uint8),np.ones((9,9),np.uint8))>0;_,(dyy,dxx)=nd.distance_transform_edt(~den,return_indices=True);qy,qx=np.clip(py.astype(int),0,H-1),np.clip(px.astype(int),0,W-1);ux,uy=dxx[qy,qx].astype(float),dyy[qy,qx].astype(float)
    MT,mats=materiais(I,m,k) # o que é pele, ferro, couro, pano e cabelo em cada ponto do desenho
    LD=np.zeros(len(yy));lado=np.zeros(len(yy),bool);n=len(yy);PP=np.stack([yy,xx],1).astype(float);P0=PP;dirs=np.zeros((n,2));dz=np.zeros(n)
    X=(px-cx)*esc;Y=(y1-py)*esc
    V=np.concatenate([np.stack([X,Y,fr[yy,xx]],1),np.stack([X,Y,tr[yy,xx]],1)]);T=[]
    for y in range(nh-1):
        for x in range(nw-1):
            a,b,c,d=idv[y,x],idv[y,x+1],idv[y+1,x],idv[y+1,x+1]
            if min(a,b,c,d)>=0:
                if not(h9[y,x]|h9[y,x+1]|h9[y+1,x]|h9[y+1,x+1]): continue
                T+=[[a,c,b],[b,c,d]] if (x+y)%2 else [[a,c,d],[a,d,b]]
    T=A(T);T=np.concatenate([T,T[:,::-1]+n]) # frente e costas
    # normais juntas na borda para fechar redondo
    N=np.zeros_like(V);u=V[T];c=np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0]);[np.add.at(N,T[:,q],c) for q in range(3)];N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;fo=~h9[yy,xx];md=(N[:n]+N[n:]);sx=np.stack([nd.sobel(nd.gaussian_filter(mm,1.5),1)[yy,xx]*-1,nd.sobel(nd.gaussian_filter(mm,1.5),0)[yy,xx],np.zeros(n)],1);sx/=np.linalg.norm(sx,axis=1,keepdims=True)+1e-9;N[:n][fo]=sx[fo];N[n:][fo]=sx[fo]
    wt=Wt[:,yy,xx].T;i4=np.argsort(-wt,1)[:,:4];w4=np.take_along_axis(wt,i4,1);w4/=w4.sum(1,keepdims=True)
    # pele: frente = o desenho; costas = o desenho espelhado por trás, com rosto e fivela cobertos
    al=(cv2.GaussianBlur(m.astype(np.float32),(0,0),1.6)*255).astype(np.uint8);iy,ix=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);F=I[iy,ix]
    for e in k.get('ext',[]): # pinta a faixa ao lado da cabeça: cabelo em cima, pele embaixo, emendando na cor da borda
        x0,x1=e['x'];ya,yb=e['y'];tl=lambda rf,h_:np.tile(np.concatenate([F[rf[1]:rf[3],rf[0]:rf[2]],F[rf[1]:rf[3],rf[0]:rf[2]][:,::-1]],1),(1,(x1-x0)//(2*(rf[2]-rf[0]))+2,1))[:,:x1-x0];pn=np.zeros((yb-ya,x1-x0,3),np.float32);ps=cv2.resize(tl(e['pele'],0),(x1-x0,yb-ya),interpolation=cv2.INTER_CUBIC).astype(np.float32);cp=cv2.resize(tl(e['pelo'],0),(x1-x0,yb-ya),interpolation=cv2.INTER_CUBIC).astype(np.float32);Yg,Xg=np.mgrid[ya:yb,x0:x1];cor=1/(1+np.exp((Yg-(e['corte']-(Xg-x0)*-e.get('desce',.9)*1.))/7.));pn=ps*(1-cor[...,None])+cp*cor[...,None]
        fora9=~m[ya:yb,x0:x1];db=nd.distance_transform_edt(fora9);a9=np.clip(db/16,0,1)[...,None]*fora9[...,None];F[ya:yb,x0:x1]=(F[ya:yb,x0:x1]*(1-a9)+pn*a9).astype(np.uint8)
    Bk=F.copy()
    def telha(ref,bw,bh,fio=0):
        am=F[ref[1]:ref[3],ref[0]:ref[2]]
        if fio: am=cv2.resize(am,(max(60,bw//3),bh),interpolation=cv2.INTER_CUBIC)
        q=am.astype(np.float32);q=q-cv2.GaussianBlur(q,(0,0),max(am.shape[:2])/5)+q.mean((0,1));lad=np.concatenate([np.concatenate([q,q[:,::-1]],1),np.concatenate([q[::-1],q[::-1,::-1]],1)],0)
        if fio: return np.tile(lad,(bh//lad.shape[0]+2,bw//lad.shape[1]+2,1))[:bh,:bw]
        r9=np.random.default_rng(7);qh,qw=q.shape[:2];so=np.zeros((bh+2*qh,bw+2*qw,3),np.float32);pe=np.full(so.shape[:2],1e-3,np.float32);wy=np.hanning(qh+2)[1:-1];wx=np.hanning(qw+2)[1:-1];wj=(np.outer(wy,wx)+1e-3).astype(np.float32)**1.6
        for y in range(0,bh+qh,max(6,qh//3)):
            for x in range(0,bw+qw,max(6,qw//3)): z=np.roll(q,(int(r9.integers(qh)),int(r9.integers(qw))),(0,1));w=wj*(.1+r9.random()**2);so[y:y+qh,x:x+qw]+=z*w[...,None];pe[y:y+qh,x:x+qw]+=w
        o=so/pe[...,None];o=o[qh//2:qh//2+bh,qw//2:qw//2+bw];mu=q.mean((0,1));return mu+(o-mu)*.95
    for c in k.get('dorso',[]): # costas de verdade: pele com coluna, omoplata, trapézio e lombar
        po=A(c['poly']);bx,by,bw,bh=cv2.boundingRect(po);q=np.zeros((H,W),np.uint8);cv2.fillPoly(q,[po],255);[cv2.fillPoly(q,[A(z)],0) for z in c.get('fica',[])];ti=telha(c['pele'],bw,bh)*A(c.get('tom',(.8,.82,.82)),np.float32);Y9,X9=np.mgrid[0:bh,0:bw];t9=Y9/bh;(x0,y0_),(x2,y2_)=c['coluna'];xc=x0+(x2-x0)*((Y9+by-y0_)/(y2_-y0_))-bx;u9=(X9-xc)/c['larg'];v9=(Y9+by-y0_)/(y2_-y0_);ga=lambda a,b,c_,d_:np.exp(-((u9-a)/c_)**2-((v9-b)/d_)**2);au=np.abs(u9);gb=lambda a,b,c_,d_:np.exp(-((au-a)/c_)**2-((v9-b)/d_)**2)
        sh=1.-.62*np.exp(-(u9/.055)**2)*np.clip(v9*3+.4,0,1)+.34*gb(.17,.75,.09,.4)+.34*gb(.45,.3,.2,.17)-.42*np.exp(-((au-.3-.55*np.abs(v9-.3))/.05)**2)*(v9>.05)*(v9<.6)+.28*gb(.3,.02,.3,.12)-.35*np.exp(-((v9-.62-.35*au)/.045)**2)*(au>.2)*(au<.85)+.2*gb(.62,.7,.18,.2)-.3*np.clip(au-.8,0,1);n9=nd.gaussian_filter(np.random.default_rng(2).normal(size=(bh,bw)),9);sh=sh+n9/n9.std()*.07;n3=nd.gaussian_filter(np.random.default_rng(3).normal(size=(bh,bw)),2.2);sh=sh+n3/n3.std()*.035
        pa=Bk.astype(np.float32);pa[by:by+bh,bx:bx+bw]=np.clip(ti*np.clip(sh,.18,1.75)[...,None],0,255);a=cv2.GaussianBlur(q.astype(np.float32)/255,(0,0),c.get('mac',7))[...,None]*np.clip((nd.distance_transform_edt(m)-12)/48,0,1)[...,None];Bk=np.clip(Bk*(1-a)+pa*a,0,255).astype(np.uint8)
    for tp,poly,ref in k.get('atras',[]):
        q=np.zeros((H,W),np.uint8);cv2.fillPoly(q,[A(poly)],255);bx,by,bw,bh=cv2.boundingRect(A(poly));ti=np.clip(telha(ref,bw,bh,tp>10),0,255).astype(np.uint8);pa=Bk.copy();pa[by:by+bh,bx:bx+bw]=ti;a=cv2.GaussianBlur(q.astype(np.float32)/255,(0,0),tp)[...,None];Bk=(Bk*(1-a)+pa*a).astype(np.uint8)
    Bk=(Bk*(.86+.14*np.exp(-nd.distance_transform_edt(m)/30.))[...,None]).astype(np.uint8);cob=np.zeros(m.shape,np.uint8);t=k.get('tex',720);r=t/max(H,W);tw,th=int(W*r),int(H*r);R=lambda q:cv2.resize(q,(tw,th),interpolation=cv2.INTER_AREA);atl=np.zeros((th,tw*2,3),np.uint8);atl[:,:tw,:3]=R(F);atl[:,tw:,:3]=R(Bk);cv2.imwrite(f'mod/a_{nome}.webp',atl,[cv2.IMWRITE_WEBP_QUALITY,88])
    mq=np.stack([MT[np.clip(uy.astype(int),0,H-1),np.clip(ux.astype(int),0,W-1),q] for q in range(4)],1);mats9=(np.clip(mq,0,1)*255).round().astype('u1')
    uv=np.concatenate([np.stack([ux/W/2,1-uy/H],1),np.stack([.5+ux/W/2,1-uy/H],1)]);nv=len(V);i8=np.concatenate([i4,i4]).astype('u1');w8=(np.concatenate([w4,w4])*255).round().astype('u1')
    o=struct.pack('<II',nv,len(T)*3)+(V*12000).round().astype('<i2').tobytes()+(uv*65535).round().clip(0,65535).astype('<u2').tobytes()+np.concatenate([mats9,mats9]).tobytes()+T.astype('<u2').tobytes()+(N*127).round().astype('i1').tobytes()+i8.tobytes()+w8.tobytes();open(f'mod/a_{nome}.bin','wb').write(o)
    cv2.imwrite(f'mod/a_{nome}_m.webp',np.concatenate([quilt(I[t9[1]:t9[3],t9[0]:t9[2]],seed=3+q,forca=(.8,.62,.8,.8,.55)[q]) for q,t9 in enumerate(k['tiras'])],0),[cv2.IMWRITE_WEBP_QUALITY,86])
    J=lambda n:[round((B[n][1][0]-cx)*esc,3),round((y1-B[n][1][1])*esc,3),round(float(zb[nomes.index(n)]),3)];JS[nome]=dict(ossos=[[n,J(n),nomes.index(B[n][0]) if B[n][0] else -1] for n in nomes],olhos=[[round((x-cx)*esc,3),round((y1-y)*esc,3),round(float(fr[min(int(y/g),nh-1),min(int(x/g),nw-1)]),3)] for x,y in k.get('olhos',[])]);print(nome,I.shape,'pontos',nv,'KB',len(o)//1024,os.path.getsize(f'mod/a_{nome}.webp')//1024)
    if 1: v=I.copy();v[~m]=(255,0,255);co=np.random.default_rng(1).integers(60,255,(len(B)+1,3));lb=cv2.resize((lab+1).astype(np.uint8),(W,H),interpolation=0);v2=(I*.4+co[lb]*.6).astype(np.uint8);[cv2.line(v2,tuple(map(int,B[n][1])),tuple(map(int,B[n][2])),(255,255,255),5) for n in nomes];cv2.imwrite(f'/tmp/w/copia/{nome}_ver.png',cv2.resize(np.hstack([v,v2]),None,fx=.6,fy=.6))
# osso: (pai, junta, ponta, alcance, frente/trás)
def bipede(q,cb,pt,bc,ba,ma,cx,ca,pe): # lado E = esquerda da tela (x menor)
    o={'quadril':('',q[0],q[1],q[2],0),'peito':('quadril',pt[0],pt[1],pt[2],.02),'cabeca':('peito',cb[0],cb[1],cb[2],cb[3])}
    for l,i in (('E',0),('D',1)): o['bc'+l]=('peito',*bc[i]);o['ba'+l]=('bc'+l,*ba[i]);o['ma'+l]=('ba'+l,*ma[i]);o['cx'+l]=('quadril',*cx[i]);o['ca'+l]=('cx'+l,*ca[i]);o['pe'+l]=('ca'+l,*pe[i])
    return o
CR={'orc':dict(volta=[('baE',(0,480,400,800)),('baD',(850,480,1240,860)),('bcE',(0,100,530,470)),('cxE',(0,690,545,870)),('cxD',(800,690,1240,870)),('quadril',(400,625,590,790)),('quadril',(765,625,930,790)),('cxE',(400,625,590,790)),('peito',(400,625,590,700)),('peito',(765,625,930,700))],raio3=dict(cabeca=215,bcD=125,bcE=135,peito=175),costas=dict(y=(300,640),col=(640,625),larg=250,correia=((560,270),(800,625))),tiras=[(855,325,975,465),(290,250,460,370),(425,650,600,705),(385,780,560,890),(655,88,705,145)],mat=[([(835,235),(1010,235),(1010,570),(900,640),(835,520)],0),([(960,640),(1190,560),(1190,840),(1000,790)],1),([(995,840),(1190,860),(1190,1030),(1000,1030)],0),([(80,850),(310,850),(310,1060),(80,1060)],0),([(780,60),(860,60),(860,150),(780,150)],4),([(780,165),(870,165),(870,340),(780,340)],0),([(200,840),(560,840),(560,1240),(200,1240)],3),([(700,840),(1000,840),(1000,1240),(700,1240)],3),([(330,690),(500,690),(480,860),(330,860)],2),([(790,690),(920,690),(920,840),(800,840)],2)],cabelo=[[(520,190),(620,60),(720,15),(830,60),(835,140),(790,95),(720,90),(690,170),(640,130)]],cx=610,chao=1246,ossos=bipede(((610,700),(610,640),150),((720,330),(750,130),120,.12),((620,590),(640,400),190),
  (((370,400),(260,540),120,.08),((900,370),(945,560),95,-.04)),(((250,570),(170,740),110,.14),((960,600),(1060,730),95,.02)),(((180,830),(200,980),90,.2),((1075,800),(1090,960),85,.08)),
  (((520,760),(450,900),105,.02),((760,760),(840,890),100,-.02)),(((430,960),(370,1100),95,.06),((880,960),(840,1090),90,.0)),(((350,1150),(310,1220),90,.08),((840,1140),(890,1210),90,.04))),olhos=[(742,202),(826,204)],ext=[dict(lado=1,x=(800,960),y=(30,300),pele=(690,235,722,300),pelo=(655,92,702,142),corte=110,desce=1.3)],tira=[[(291,955),(300,955),(345,1010),(335,1015)]],
  dorso=[dict(poly=[(455,470),(560,240),(640,200),(860,230),(985,330),(985,470),(880,500),(820,560),(800,625),(430,618),(440,540)],pele=(890,330,975,440),coluna=((690,250),(615,620)),larg=250,fica=[[(520,250),(575,270),(800,570),(775,610),(700,560),(540,370)],[(430,540),(520,240),(560,330),(520,420),(440,480)]])],
  atras=[(11,[(610,190),(640,110),(690,60),(790,60),(850,150),(862,270),(830,330),(790,390),(740,420),(690,390),(650,330),(625,250)],(655,92,702,142)),(7,[(590,625),(620,612),(740,612),(765,640),(765,740),(740,775),(620,775),(590,740)],(425,650,600,715)),
   (9,[(335,900),(450,870),(535,900),(530,960),(500,1040),(380,1060),(335,1000)],(395,840,520,890)),(9,[(840,930),(960,890),(965,960),(930,1040),(850,1030)],(800,850,890,920)),(8,[(560,775),(790,775),(800,1090),(690,1120),(560,1040)],(640,800,720,930))],ver=1)}
e1=lambda x,y,r,c=0:dict(lado=1,x=x,y=y,pele=r,pelo=r,corte=c,desce=0)
CR.update({
'goblin':dict(cx=480,chao=1226,ossos=bipede(((500,690),(500,630),140),((590,320),(640,130),130,.14),((510,600),(520,400),180),(((290,330),(170,450),90,.08),((690,420),(760,580),85,-.02)),(((110,520),(90,640),90,.12),((830,650),(920,760),85,.04)),(((95,690),(130,820),90,.18),((920,800),(950,930),90,.1)),(((400,740),(290,930),105,.04),((600,750),(740,900),105,.02)),(((230,980),(150,1090),90,.04),((690,960),(640,1060),90,-.02)),(((140,1130),(130,1200),90,.08),((650,1130),(780,1190),90,.04))),
  olhos=[(645,175),(735,180)],ext=[e1((740,900),(60,250),(585,60,690,110))],atras=[(9,[(540,60),(700,45),(770,150),(770,260),(700,350),(600,330),(540,230)],(570,70,690,120)),(9,[(440,610),(560,600),(570,730),(440,730)],(340,620,440,690))]),
'troll':dict(cx=730,chao=1288,grosso=.36,ossos=bipede(((720,750),(720,650),190),((850,330),(880,180),150,.14),((740,600),(760,380),230),(((430,400),(250,520),120,.08),((1060,420),(1120,560),110,0)),(((190,600),(130,780),120,.14),((1170,640),(1270,780),110,.06)),(((150,850),(200,1000),120,.22),((1290,850),(1330,980),110,.14)),(((560,780),(520,930),120,.04),((950,800),(1010,960),120,.02)),(((470,1000),(420,1120),110,.04),((960,1020),(900,1130),110,-.02)),(((420,1180),(430,1250),110,.08),((920,1170),(1080,1240),110,.04))),
  olhos=[(880,190),(975,190)],atras=[(9,[(790,90),(900,75),(990,140),(1000,320),(940,375),(810,350),(720,240),(700,140)],(560,70,760,150))]),
'minotauro':dict(cx=600,chao=1284,grosso=.32,ossos=bipede(((630,710),(630,650),170),((720,330),(730,170),150,.16),((610,570),(640,380),195),(((390,320),(250,440),110,.08),((830,400),(890,530),95,-.03)),(((170,520),(130,660),110,.14),((930,580),(1010,660),90,.04)),(((110,720),(140,840),100,.2),((1040,720),(1270,740),150,.1)),(((480,800),(350,930),110,.04),((790,800),(880,930),110,.02)),(((300,980),(210,1090),95,.04),((800,1000),(830,1090),95,-.02)),(((170,1160),(160,1240),95,.08),((860,1160),(940,1230),95,.04))),
  tira=[[(868,765),(886,760),(908,835),(890,842)]],atras=[(9,[(680,80),(800,70),(840,180),(835,330),(790,395),(700,380),(640,230)],(560,170,650,250)),(9,[(560,605),(705,605),(715,745),(565,745)],(400,620,540,690))]),
'ciclope':dict(cx=600,chao=1284,grosso=.34,ossos=bipede(((660,750),(660,670),180),((680,220),(680,80),120,.12),((630,600),(610,340),235),(((360,330),(260,440),120,.08),((810,380),(835,540),95,-.05)),(((190,560),(190,700),115,.14),((890,620),(950,690),85,.02)),(((190,770),(230,870),105,.22),((960,780),(1270,620),140,.08)),(((480,820),(400,930),115,.04),((810,820),(840,940),105,.02)),(((360,1010),(270,1110),95,.04),((800,1020),(770,1130),95,-.02)),(((240,1170),(230,1250),95,.08),((760,1180),(880,1230),95,.04))),
  olhos=[(688,92)],tira=[[(318,745),(327,745),(328,860),(316,860)],[(862,800),(880,795),(893,892),(872,896)]],ext=[e1((730,860),(20,200),(470,215,600,285))],atras=[(9,[(600,30),(740,30),(755,200),(700,250),(610,215)],(460,200,600,270)),(9,[(600,615),(740,615),(745,755),(600,755)],(440,640,580,700))]),
'zumbib':dict(cx=640,chao=1262,grosso=.34,ossos=bipede(((660,610),(660,540),185),((800,230),(800,90),120,.18),((660,470),(690,250),235),(((370,230),(240,360),120,.08),((880,300),(950,440),105,-.02)),(((170,460),(120,600),105,.14),((1010,520),(1100,660),95,.04)),(((110,690),(140,880),95,.2),((1130,740),(1180,930),95,.12)),(((500,710),(350,850),115,.04),((820,710),(900,860),115,.02)),(((300,940),(260,1060),100,.04),((860,960),(850,1080),100,-.02)),(((230,1140),(220,1230),95,.08),((830,1150),(960,1200),95,.04))),
  ext=[e1((855,980),(20,200),(420,180,550,250))],atras=[(9,[(735,60),(870,45),(885,140),(870,250),(800,275),(735,190)],(400,170,560,250)),(9,[(590,545),(720,545),(725,665),(590,665)],(420,530,580,600))]),
'esqueleto':dict(cx=750,chao=1262,grosso=.26,furo=260,c=2.2,ossos=bipede(((740,590),(740,530),115),((755,175),(755,60),90,.08),((740,480),(745,270),135),(((540,240),(460,390),90,.04),((860,240),(880,400),80,-.02)),(((430,420),(370,570),80,.08),((890,440),(930,500),80,0)),(((350,610),(200,900),120,.12),((990,520),(1040,900),150,.1)),(((640,660),(560,810),90,.02),((800,660),(880,800),85,0)),(((530,890),(470,1080),80,.02),((925,900),(980,1060),75,-.03)),(((440,1160),(410,1230),80,.08),((1000,1150),(1120,1200),80,.04))),
  ext=[e1((800,900),(15,175),(715,22,790,52))],atras=[(8,[(695,45),(835,45),(835,190),(695,190)],(715,22,790,55))])})
if __name__=='__main__':
    arq='mod/arte.json';JS=json.load(open(arq)) if os.path.exists(arq) else {}
    for n in sys.argv[2:] or CR: copia(n,CR[n],sys.argv[1],JS)
    json.dump(JS,open(arq,'w'))
