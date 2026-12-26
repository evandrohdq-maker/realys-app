# Pele, olhos, cabelo e roupa em cima do corpo (base.py). Saída: ../mod/g_<nome>.bin e .jpg
import struct,cv2,numpy as np
from scipy.spatial import cKDTree
import base; from base import *
rgb=lambda h:A(h,float) if np.ndim(h) else A([((h>>s&255)/255)**2.2 for s in(16,8,0)]);mix=lambda a,b,k:a+(b-a)*np.asarray(k)[...,None]
tri=lambda F:np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]]]);T3=tri(F4);NB=13380
GR=['rosto','pele','couro','metal','ouro','pano','cabelo','olho'];ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def normais(v,t):
    n=np.zeros_like(v);u=v[t];c=np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0]);[np.add.at(n,t[:,k],c) for k in range(3)];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def curva(P,m):
    P=A(P,float);t=np.linspace(0,len(P)-1,m);o=[]
    for u in t: i=min(int(u),len(P)-2);f=u-i;a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)];o.append(.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f**3))
    return A(o)
class Gente:
    def __init__(s,nome,**k):
        s.nome=nome;s.v,s.w,s.e,s.kc,(s.om,s.qu)=monta(**k);s.v=s.v[:NB];s.w=s.w[:NB];s.n=normais(s.v,T3);s.J=dict(base.J);s.r=np.random.default_rng(7);s.g={q:[[],[],[],[],[],[],0] for q in GR}
        s.arv=cKDTree(s.v);e=np.zeros((NB,2));ad=np.concatenate([T3[:,[0,1]],T3[:,[1,2]],T3[:,[2,0]]]);med=np.zeros_like(s.v);c=np.zeros(NB);np.add.at(med,ad[:,0],s.v[ad[:,1]]);np.add.at(c,ad[:,0],1);med/=c[:,None]+1e-9;esc=np.sqrt(((s.v[ad[:,0]]-s.v[ad[:,1]])**2).sum(1)).mean()
        q=((med-s.v)*s.n).sum(1)/esc;q2=q.copy()
        for _ in range(3): z=np.zeros(NB);np.add.at(z,ad[:,0],q2[ad[:,1]]);q2=(q2+z/(c+1e-9))/2
        s.cav=np.clip(q2*5,-1,1) # >0 = funda (sombra)
        s.ey=s.e[0][1];s.hd=s.v[(s.w[:,5]>.5)];s.topo=s.hd[:,1].max()
    def poe(s,g,v,n,t,c,iw,uv=None):
        G=s.g[g];v=A(v,float);c=np.broadcast_to(A(c,float),v.shape);G[0].append(v);G[1].append(n);G[2].append(np.clip(c,0,1));G[3].append(iw);G[4].append(A(t)+G[6]);G[5].append(uv if uv is not None else np.zeros((len(v),2)));G[6]+=len(v)
    def corte(s,eixo,val,m): # contorno do corpo cortado num plano
        ok=m[T3].all(1);t=T3[ok];E=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);a,b=s.v[E[:,0]],s.v[E[:,1]];p,q=a[:,eixo]-val,b[:,eixo]-val;k=(p*q)<0;f=(p[k]/(p[k]-q[k]))[:,None];return a[k]+(b[k]-a[k])*f
    def perto(s,v,k=4): # pesos copiados da pele mais próxima
        d,i=s.arv.query(v,k=k);q=1/(d+1e-4);q/=q.sum(1,keepdims=True);return (s.w[i]*q[...,None]).sum(1)
    def fixo(s,v,*b): # preso num osso (ou mistura de dois)
        W=np.zeros((len(v),18));[W.__setitem__((slice(None),OS.index(x)),1/len(b)) for x in b];return W
    def casca(s,g,mask,off,cor,borda=.0,liso=0,pes=None,cont=None):
        """roupa: copia um pedaço da pele e afasta. mask(v)->bool por vértice; off e cor podem ser funções(v)"""
        m=mask if isinstance(mask,np.ndarray) else mask(s.v);F=T3[m[T3].all(1)];ix=np.unique(F);mp=np.full(NB,-1);mp[ix]=np.arange(len(ix));F=mp[F];v=s.v[ix].copy();n=s.n[ix].copy();ad=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);c=np.zeros(len(v));np.add.at(c,ad[:,0],1)
        o=off(v) if callable(off) else np.full(len(v),off);p=v+n*o[:,None]
        for _ in range(liso):
            z=np.zeros_like(p);np.add.at(z,ad[:,0],p[ad[:,1]]);z=z/(c[:,None]+1e-9);p2=p*.5+z*.5;d=((p2-v)*n).sum(1);p=p2+n*np.maximum(o*.6-d,0)[:,None]
        nn=normais(p,F);co=cor(p,s.cav[ix]) if callable(cor) else np.broadcast_to(A(cor,float),p.shape);W=s.w[ix];s.poe(g,p,nn,F,co,W,np.stack([.945+.05*(np.arctan2(p[:,0],p[:,2])*2.2%1),p[:,1]*4%1],-1) if g=='cabelo' else None)
        if borda: # espessura: fecha a beirada para dentro
            ed={};[ed.__setitem__((a,b),ed.get((a,b),0)+1) for a,b in ad];B=[(a,b) for a,b in ad if (b,a) not in ed]
            if B:
                iv=np.unique(A(B));q=np.full(len(v),-1);q[iv]=np.arange(len(iv));k=len(iv);P=np.concatenate([p[iv]+nn[iv]*borda*.35,p[iv]-nn[iv]*borda]);t=[]
                for a,b in B: a,b=q[a],q[b];t+=[[a,a+k,b],[b,a+k,b+k]]
                nb=normais(P,A(t));s.poe(cont or g,P,nb,t,np.concatenate([co[iv]*.8,co[iv]*.35]) if not cont else np.full(P.shape,.8),np.concatenate([W[iv]]*2))
        return p,F,ix
    def tubo(s,g,P,R,cor,k=6,W=None,chato=1.,ref=None):
        P=A(P,float);m=len(P);uv_=np.stack([np.tile(.945+.05*np.arange(k)/k,m),np.repeat(np.linspace(0,1,m),k)],-1) if g=='cabelo' else None;R=np.broadcast_to(R,m);Tg=np.gradient(P,axis=0);Tg/=np.linalg.norm(Tg,axis=1,keepdims=True)+1e-9;v=[]
        for i in range(m):
            r=A([0,0,1.]) if ref is None else ref[i];a=np.cross(Tg[i],r);l=np.linalg.norm(a);a=a/l if l>1e-3 else np.cross(Tg[i],[1,0,0]);b=np.cross(a,Tg[i]);b/=np.linalg.norm(b)+1e-9;q=np.arange(k)/k*2*np.pi;v.append(P[i]+R[i]*(np.cos(q)[:,None]*a+np.sin(q)[:,None]*b*chato))
        v=np.concatenate(v);t=[]
        for i in range(m-1):
            for j in range(k): a,b=i*k+j,i*k+(j+1)%k;t+=[[a,a+k,b],[b,a+k,b+k]]
        t=A(t);n=normais(v,t);
        if ((v-np.repeat(P,k,0))*n).sum()<0: t=t[:,::-1];n=-n
        c=cor if np.ndim(cor)==1 else np.repeat(cor,k,0);s.poe(g,v,n,t,c,s.perto(v) if W is None else np.repeat(W,k,0) if len(W)==m else W,uv_)
    def bola(s,g,c,r,cor,W=None,k=9,m=7):
        L=np.linspace(-1,1,m);r=np.broadcast_to(A(r,float),3);v=[];c=A(c,float)
        for l in L: q=np.arange(k)/k*2*np.pi;f=np.sqrt(max(0,1-l*l))+.001;v.append(np.stack([np.cos(q)*f,np.full(k,l),np.sin(q)*f],-1)*r+c)
        v=np.concatenate(v);t=[]
        for i in range(m-1):
            for j in range(k): a,b=i*k+j,i*k+(j+1)%k;t+=[[a,a+k,b],[b,a+k,b+k]]
        t=A(t);n=normais(v,t)
        if ((v-c)*n).sum()<0: t=t[:,::-1];n=-n
        s.poe(g,v,n,t,cor,s.perto(v) if W is None else np.repeat(W,len(v),0))
    def solido(s,g,f,lo,hi,h,cor,W=None): # peça esculpida por fórmula
        from skimage.measure import marching_cubes
        e=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];M=np.stack(np.meshgrid(*e,indexing='ij'),-1);D=f(M).astype(np.float32);v,t,_,_=marching_cubes(D,0);v=v*h+A(lo);no=lambda v:(lambda n:n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-9))(np.stack([f(v+A(o)*.003)-f(v-A(o)*.003) for o in((1,0,0),(0,1,0),(0,0,1))],-1));n=no(v);v=v-n*f(v)[:,None]*.8;n=no(v);u=v[t];c=np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0]);m=(c*n[t[:,0]]).sum(1)<0;t[m]=t[m][:,::-1];co=cor(v,n) if callable(cor) else cor;s.poe(g,v,n,t,co,s.perto(v) if W is None else np.repeat(W,len(v),0))
    # ───── rosto: pinta de frente numa tela grande e projeta na pele ─────
    def rosto(s,pele,pinta,tam=1536,boca=0x8a4038,rubor=.35,liso=0.):
        hm=(s.w[:,5]+s.w[:,4]*1.0>.45)&(s.v[:,1]>s.J['C_Neck'][1]-.03);F=T3[hm[T3].all(1)];FTt=tri(FT4)[hm[T3].all(1)]
        # só a pele de fora (sem o fundo da boca e dos olhos)
        uv=UV.copy();us=np.unique(FTt);lo,hi=uv[us].min(0),uv[us].max(0);uv=(uv-lo)/(hi-lo)*.98+.01
        L=2400;R=.13;cx=0;cy=s.ey-.02;px=lambda x,y:(int((x-cx+R)/(2*R)*L*8),int((cy+R-y)/(2*R)*L*8));tela=np.zeros((L,L,4),np.float32) # cor (linear) + força
        def traco(P,larg,cor,forca=1.,m=24):
            P=curva(A(P,float),m);la=np.broadcast_to(larg,m) if np.ndim(larg)==0 else np.interp(np.linspace(0,1,m),np.linspace(0,1,len(larg)),larg);x0=A([px(*p) for p in P]);mg=int(max(la)/(2*R)*L)+4;u0=np.clip(x0.min(0)//8-mg,0,L-1);u1=np.clip(x0.max(0)//8+mg,1,L);c=np.zeros((u1[1]-u0[1],u1[0]-u0[0]),np.uint8);x0=x0-u0*8;tl=tela[u0[1]:u1[1],u0[0]:u1[0]]
            for i in range(m-1): cv2.line(c,tuple(int(q) for q in x0[i]),tuple(int(q) for q in x0[i+1]),255,max(1,int((la[i]+la[i+1])/2/(2*R)*L)),cv2.LINE_AA,3)
            a=(c/255.*forca)[...,None];tl[...,:3]=tl[...,:3]*(1-a)+(rgb(cor) if np.isscalar(cor) else A(cor))*a;tl[...,3:]=tl[...,3:]+(1-tl[...,3:])*a
        s.traco=traco;pinta(s)
        # sobreposição dos traços guardada em pré-multiplicado simples
        lab=np.zeros(NB)
        for q in('mouth/mouth-upperlip-volume-incr','mouth/mouth-lowerlip-volume-incr'): i,d=alvo(q);m=np.linalg.norm(d,axis=1);k=i<NB;lab[i[k]]=np.maximum(lab[i[k]],m[k]/m.max())
        W=tam;img=np.zeros((W,W,3),np.float32);feito=np.zeros((W,W),bool);cor0=rgb(pele);x=s.v[:,0];y=s.v[:,1]-s.ey;z=s.v[:,2];ax=np.abs(x)
        n1=lambda a,b,q:np.exp(-((ax-a)/q)**2-((y-b)/(q*.8))**2)*(z<s.e[0][2]+.035)
        base_=np.broadcast_to(cor0,s.v.shape).copy();base_=mix(base_,cor0*A([1.12,.72,.66]),np.clip(n1(.045,-.03,.022)*rubor+n1(0,-.035,.013)*rubor*1.1+ss(.068,.082,ax)*rubor*.8,0,.8));base_=mix(base_,cor0*A([.62,.5,.5]),np.clip(n1(.031,.004,.017)*(.55-.4*liso),0,1));base_=mix(base_,rgb(boca),np.clip(ss(.22,.6,lab),0,1)*.8)
        base_*=(1-np.clip(s.cav,0,1)*(.62-.42*liso)+np.clip(-s.cav,0,1)*.1)[:,None];gx=lambda a,b,q,p:np.exp(-((ax-a)/q)**2-((y-b)/p)**2)*(z<s.e[0][2]+.045);base_*=(1-.13*(1-liso)*gx(.055,-.046,.022,.02)-.2*(1-.5*liso)*gx(.0125,-.012,.005,.02)-.12*gx(0,-.08,.016,.004)+.16*gx(0,-.018,.0035,.022)+.12*gx(.05,-.022,.013,.008)+.1*gx(0,.05,.03,.02))[:,None];base_*=(1-.35*ss(-.07,-.13,y)*ss(-.06,.02,z))[:,None]
        rn=np.random.default_rng(3);nz=cv2.GaussianBlur(rn.normal(0,1,(W,W)).astype(np.float32),(0,0),1.3);nz/=nz.std();nz2=cv2.GaussianBlur(rn.normal(0,1,(W,W)).astype(np.float32),(0,0),14);nz2/=nz2.std()
        for f,ft in zip(F,FTt):
            q=uv[ft]*W;q[:,1]=W-q[:,1];a0=np.floor(q.min(0)).astype(int)-1;a1=np.ceil(q.max(0)).astype(int)+1;a0=np.clip(a0,0,W-1);a1=np.clip(a1,0,W-1);X,Y=np.meshgrid(np.arange(a0[0],a1[0]+1),np.arange(a0[1],a1[1]+1));d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
            if abs(d)<1e-9: continue
            b0=((q[1,1]-q[2,1])*(X+.5-q[2,0])+(q[2,0]-q[1,0])*(Y+.5-q[2,1]))/d;b1=((q[2,1]-q[0,1])*(X+.5-q[2,0])+(q[0,0]-q[2,0])*(Y+.5-q[2,1]))/d;b2=1-b0-b1;m=(b0>-.35)&(b1>-.35)&(b2>-.35)&~((feito[Y,X])&~((b0>=0)&(b1>=0)&(b2>=0)))
            if not m.any(): continue
            B=np.stack([b0[m],b1[m],b2[m]],-1);P=B@s.v[f];N=B@s.n[f];c=B@base_[f];fr=ss(-.02,.35,-N[:,2])*(P[:,2]<s.e[0][2]+.07);u=((P[:,0]-cx+R)/(2*R)*L).astype(int);vv=((cy+R-P[:,1])/(2*R)*L).astype(int);ok=(u>=0)&(u<L)&(vv>=0)&(vv<L);t=np.zeros((len(P),4));t[ok]=tela[vv[ok],u[ok]];al=(t[:,3]*fr)[:,None];c=c*(1-al)+t[:,:3]/np.maximum(t[:,3:],1e-4)*al if False else c*(1-al)+t[:,:3]*al;img[Y[m],X[m]]=c;feito[Y[m],X[m]]|=((b0>=0)&(b1>=0)&(b2>=0))[m]
        vz=~(img.sum(-1)>0);k=np.ones((3,3),np.uint8)
        for _ in range(8): dl=cv2.dilate(img,k);img[vz]=dl[vz];vz=~(img.sum(-1)>0)
        img*=(1+nz*.02+nz2*.014)[...,None];cv2.imwrite(f'../mod/g_{s.nome}.jpg',(np.clip(img[...,::-1],0,1)**(1/2.2)*255).astype(np.uint8),[1,88])
        # malha do rosto com as costuras do desenho
        ch={};vi=[];ui=[];t=[]
        for f,ft in zip(F,FTt):
            r=[]
            for a,b in zip(f,ft):
                if (a,b) not in ch: ch[(a,b)]=len(vi);vi.append(a);ui.append(b)
                r.append(ch[(a,b)])
            t.append(r)
        vi=A(vi);nr=s.n.copy()
        if liso: # pele jovem: tira as rugas do relevo, sem mexer em olho, nariz e boca
            ad=np.concatenate([T3[:,[0,1]],T3[:,[1,2]],T3[:,[2,0]]]);q=nr.copy()
            for _ in range(10): z_=np.zeros_like(q);np.add.at(z_,ad[:,0],q[ad[:,1]]);q=q+z_/6;q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-9
            g_=lambda a,b,p,r_:np.exp(-((ax-a)/p)**2-((y-b)/r_)**2);man=np.clip(1-1.3*g_(.031,.001,.017,.009)-1.2*np.clip(lab*2,0,1)-.9*g_(0,-.03,.02,.02)-ss(.066,.076,ax),0,1)[:,None]*liso;nr=nr*(1-man)+q*man;nr/=np.linalg.norm(nr,axis=1,keepdims=True)
        s.poe('rosto',s.v[vi],nr[vi],t,np.ones((len(vi),3)),s.w[vi],uv[A(ui)])
    def linha_boca(s,cor,larg,forca): # risco onde os lábios se encontram
        q=[]
        for n in('mouth/mouth-upperlip-volume-incr','mouth/mouth-lowerlip-volume-incr'): i,d=alvo(n);m=np.zeros(NB);k=i<NB;m[i[k]]=np.linalg.norm(d,axis=1)[k];q.append(m/m.max())
        up=s.v[(q[0]>.25)&(q[0]>q[1])];lo=s.v[(q[1]>.25)&(q[1]>q[0])];x1=np.abs(np.concatenate([up,lo])[:,0]).max();P=[]
        for x in np.linspace(-x1*.98,x1*.98,13):
            a=up[np.abs(up[:,0]-x)<.004];b=lo[np.abs(lo[:,0]-x)<.004]
            if len(a) and len(b): P.append((x,(a[:,1].min()+b[:,1].max())/2))
        if len(P)>3: s.traco(P,[larg*.4,larg,larg,larg*.4],cor,forca,40)
    def olhos(s,iris,r=None,branco=0xe6ddd2,gr=1.):
        r=r or .0135*s.kc/1.02
        for c in s.e:
            q=[0]+[z*gr for z in(.12,.165,.2,.34,.4,.44)]+[.52*gr,.9,1.2,1.7];I=rgb(iris);co=[A([.004,.004,.006])]*3+[I*.55,I*1.25,I*.45,rgb(0x1a1412)]+[rgb(branco)]*2+[rgb(0xc09088)]*2;v=[];cl=[];m=18
            for a,k in zip(q,co): p=np.arange(m)/m*2*np.pi;v.append(np.stack([np.cos(p)*np.sin(a),np.sin(p)*np.sin(a),np.full(m,-np.cos(a))],-1)*r+c);cl+=[k*(1+.25*np.sin(j*5)*(.2*gr<=a<.42*gr)) for j in range(m)]
            v=np.concatenate(v);t=[]
            for i in range(len(q)-1):
                for j in range(m): a,b=i*m+j,i*m+(j+1)%m;t+=[[a,b,a+m],[b,b+m,a+m]]
            t=A(t);n=normais(v,t)
            if ((v-c)*n).sum()<0: t=t[:,::-1];n=-n
            s.poe('olho',v,(v-c)/r,t,A(cl),s.fixo(v,'C_Head'));s.bola('olho',c+A([-.0028,.0036,-r*.985]),.0014,A([1,1,1.]),s.fixo(v[:1],'C_Head'),6,4)
    # ───── cabelo ─────
    def couro_cab(s,linha,off=.004,cor=.35): # touca rente à cabeça até a linha do cabelo
        y=s.v[:,1]-s.ey;ang=np.arctan2(np.abs(s.v[:,0]),-(s.v[:,2]-s.J['C_Head'][2]-.01));or_=np.abs(s.v[:,0])>.078*s.kc;m=(s.w[:,5]>.6)&(y>np.interp(ang,*zip(*linha)))&~or_
        # entra também a pele atrás da orelha
        s.casca('cabelo',m,off,lambda p,c:np.full(p.shape,cor)*(1+.25*np.sin(np.arctan2(p[:,0],p[:,2]+.0)*60))[:,None]);s.ml=m
    def rente(s,p,off): # cola um ponto na superfície da cabeça
        d,i=s.arv.query(p,k=6);q=1/(d+1e-3);q/=q.sum(-1,keepdims=True);b=(s.v[i]*q[...,None]).sum(-2);n=(s.n[i]*q[...,None]).sum(-2);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;h=((p-b)*n).sum(-1);return p+n*(off-h)[...,None],n
    def mecha(s,P,larg,esp=.35,tom=1.,m=12,off=None,fim=.12,W=None,k=7,ini=.55):
        P=curva(P,m);ref=None;t=np.linspace(0,1,m)
        if off is not None: # primeiros pontos seguem o crânio
            o=np.broadcast_to(off,m) if np.ndim(off)==0 else np.interp(t,np.linspace(0,1,len(off)),off);Q,n=s.rente(P,np.nan_to_num(o));f=np.isfinite(o);P=np.where(f[:,None],Q,P);ref=n
        else: d=P-A([0,s.ey,s.J['C_Head'][2]]);d[:,1]*=.2;ref=d/(np.linalg.norm(d,axis=1,keepdims=True)+1e-9)
        L=larg*np.minimum(np.interp(t,[0,.15,1],[ini,1,1]),np.interp(t,[0,.55,1],[1,1,fim]));q=np.arange(k)/k*2*np.pi;c=np.stack([np.full(3,tom*(.62+.38*np.sin(a*3+i*.25+tom*9))*(.8+.35*np.sin(np.pi*x))) for i,x in enumerate(t) for a in q])
        n0=s.g['cabelo'][6];s.tubo('cabelo',P,L,A([1,1,1.]),k,s.fixo(P,'C_Head') if W is None else W,esp,ref);s.g['cabelo'][2][-1]=np.clip(c,0,1.4)/1.4
    def carta(s,P,larg,col=0,tom=1.,m=12,off=None,W=None,abre=.0,arq=.22,v0=0.,v1=1.,ref=None,gira=0.):
        """mecha de cabelo: faixa fina com fios pintados. off = distância da pele em cada ponto (nan = solto)"""
        P=curva(P,m);t=np.linspace(0,1,m);hc=A([0,s.ey+.03,s.J['C_Head'][2]+.01])
        if off is not None:
            o=np.interp(t,np.linspace(0,1,len(off)),off);Q,n=s.rente(P,np.nan_to_num(o));f=np.isfinite(o);P=np.where(f[:,None],Q,P)
        T_=np.gradient(P,axis=0);T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9;d=P-hc;d[:,1]*=np.where(P[:,1]>hc[1]-.05,1,.1);d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9
        if ref is not None: d=np.broadcast_to(A(ref,float),P.shape)
        elif off is not None: d=np.where(np.isfinite(o)[:,None],n,d)
        S=np.cross(T_,d);S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9;N=np.cross(S,T_)
        if gira: S=S*np.cos(gira)+N*np.sin(gira);N=np.cross(S,T_)
        L=larg*np.interp(t,[0,.12,.6,1],[.75,1,1,.8+abre]);V=[];U=[];M=[];C=[];x0=(col+.02)*.235;x1=(col+.98)*.235;k=5
        for i in range(m):
            for j in range(k): u=j/(k-1)*2-1;V.append(P[i]+S[i]*u*L[i]-N[i]*u*u*L[i]*arq);U.append([x0+(x1-x0)*j/(k-1),1-(v0+(v1-v0)*t[i])]);M.append(N[i]+S[i]*u*.55);C.append([tom*(.82+.18*np.sin(np.pi*min(1,t[i]*1.3)))*(.8+.2*min(1,t[i]*4+(.0 if off is not None else 1)))]*3)
        V=A(V);M=A(M);M/=np.linalg.norm(M,axis=1,keepdims=True);t_=[]
        for i in range(m-1):
            for j in range(k-1): a=i*k+j;t_+=[[a,a+1,a+k],[a+1,a+k+1,a+k]]
        t_=A(t_);n_=normais(V,t_)
        if (n_*M).sum()<0: t_=t_[:,::-1]
        s.poe('cabelo',V,M,t_,np.clip(A(C)/1.4,0,1),s.fixo(V,'C_Head') if W is None else np.repeat(W,k,0),A(U))
    def solta(s,P,de=.0): # peso de fio comprido: cabeça em cima, ombros embaixo
        f=ss(s.J['C_Neck'][1]+.03+de,s.J['C_Neck'][1]-.14+de,P[:,1]);W=np.zeros((len(P),18));W[:,5]=1-f;W[:,3]=f;return W
    def salva(s):
        o=b''
        for q in GR:
            G=s.g[q]
            if not G[0]: o+=struct.pack('<II',0,0);continue
            v,n,c,W,t,uv=[np.concatenate(x) for x in G[:6]];i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);w/=w.sum(1,keepdims=True)+1e-9;r=np.arange(len(v));assert len(v)<65536
            o+=struct.pack('<II',len(v),len(t)*3)+(v*12000).round().astype('<i2').tobytes()+(b'\0\0' if len(v)*3%2 else b'')+t.astype('<u2').tobytes()+(b'\0\0' if len(t)*3%2 else b'')+(n*127).round().astype('i1').tobytes()+(np.clip(c,0,1)**(1/2.2)*255).round().astype('u1').tobytes()+i.astype('u1').tobytes()+(w*255).round().astype('u1').tobytes()+b'\0'*((-len(v)*14)%4 if 0 else (-(len(v)*3+len(v)*3+len(v)*8))%4)
            if q in('rosto','cabelo'): o+=(uv*65535).round().astype('<u2').tobytes()
        open(f'../mod/g_{s.nome}.bin','wb').write(o);open(f'../mod/g_{s.nome}.json','w').write('{"om":%.4f,"qu":%.4f}'%(s.om,s.qu));print(s.nome,len(o)//1024,'KB',{q:s.g[q][6] for q in GR},'ombro',round(s.om,4),'quadril',round(s.qu,4),'olho',s.e[1].round(3))
