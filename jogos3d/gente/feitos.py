# Os personagens. python3 feitos.py [nomes]
import sys;from veste import *;from pessoas import P
CO,CE,PR=rgb(0x4a2c1a),rgb(0x2a1a12),rgb(0x15100d)
def couro(c,ris=60): # couro gasto: mais claro na quina, escuro no fundo
    c=rgb(c) if np.isscalar(c) else c
    return lambda p,cv:np.clip(c*(1-cv[:,None]*.55)*(.86+.14*np.sin(p[:,0]*ris+np.sin(p[:,1]*43)*2)*np.sin(p[:,1]*ris*.8+p[:,2]*37))[:,None],0,1)
def tecido(c=.8,d=70): return lambda p,cv:np.clip((c*(1-cv*.5)*(.93+.07*np.sin(p[:,0]*d+p[:,2]*d*.6)*np.sin(p[:,1]*d)))[:,None]*A([1,1,1.]),0,1)
def maos(s,luva=None):
    m=(s.w[:,8]+s.w[:,11])>.35
    if luva: s.casca('couro',m&(np.abs(s.v[:,0])<s.J['HandF'][0]+.028),.0022,couro(luva),.001)
    ix=np.where(m)[0];F=T3[m[T3].all(1)];mp=np.full(NB,-1);mp[ix]=np.arange(len(ix));return ix,mp[F]
def pele_corpo(s,m,cor,extra=None):
    F=T3[m[T3].all(1)];ix=np.unique(F);mp=np.full(NB,-1);mp[ix]=np.arange(len(ix));c=rgb(cor)*(1-np.clip(s.cav[ix],0,1)*.6+np.clip(-s.cav[ix],0,1)*.14)[:,None]
    if extra is not None: c=extra(s.v[ix],c)
    s.poe('pele',s.v[ix],s.n[ix],mp[F],c,s.w[ix])
def corpo_nu(s,m,cor,extra): # pele com o dobro de detalhe e músculo marcado
    F=T3[m[T3].all(1)];ix=np.unique(F);mp=np.full(NB,-1);mp[ix]=np.arange(len(ix));F=mp[F];v,n,w,cv=s.v[ix],s.n[ix],s.w[ix],s.cav[ix];E={};nv=[];
    def me(a,b):
        k=(min(a,b),max(a,b))
        if k not in E: E[k]=len(v)+len(nv);nv.append(k)
        return E[k]
    t=[]
    for a,b,c in F: x,y,z=me(a,b),me(b,c),me(c,a);t+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
    k=A(nv);jn=lambda q:np.concatenate([q,(q[k[:,0]]+q[k[:,1]])/2]);cnt={}
    for a,b,c in F:
        for e in((a,b),(b,c),(c,a)): u=(min(e),max(e));cnt[u]=cnt.get(u,0)+1
    bd=np.zeros(len(v)+len(k),bool);[bd.__setitem__([a,b,E[(a,b)]],True) for (a,b),q in cnt.items() if q==1]
    v,n,w,cv=jn(v),jn(n),jn(w),jn(cv);n/=np.linalg.norm(n,axis=1,keepdims=True);X,Y,Z=v.T;ax=np.abs(X);fr=ss(0,-.05,Z)*(w[:,:4].sum(1)>.7);g=lambda a,q:np.exp(-(a/q)**2)
    lim=ss(.075,.06,ax)*ss(1.12,1.16,Y)*ss(1.4,1.37,Y);d=np.zeros(len(v))
    for yy in(1.185,1.25,1.315): d-=g(Y-yy-ax*.12,.0085)*lim*.0065
    d-=g(ax,.007)*ss(1.12,1.16,Y)*ss(1.5,1.46,Y)*.007;d-=g(ax-.071-(Y-1.25)*.12,.010)*ss(1.1,1.16,Y)*ss(1.38,1.33,Y)*.0075;d+=lim*g(ax-.036,.022)*.0045;d-=g(Y-1.392-ax*.12+ .25*np.maximum(0,ax-.1),.012)*ss(.17,.13,ax)*.009
    for i in range(4): d-=g((Y-1.33+i*.035)+(ax-.1)*.55,.007)*ss(.085,.1,ax)*ss(.17,.14,ax)*.006
    bk=ss(.0,.04,Z)*(w[:,:4].sum(1)>.7);d-=bk*g(ax,.012)*ss(1.1,1.16,Y)*.008;d=d*np.where(Z<0,fr,1);d[bd]=0;p=v+n*d[:,None];t=A(t);N2=normais(p,t);N2=np.where(bd[:,None],n,N2);c=rgb(cor)*(1-np.clip(cv,0,1)*.55+np.clip(-cv,0,1)*.12)[:,None]*(1+np.clip(d/.007,-1,.5)*.5)[:,None];s.poe('pele',p,N2,t,extra(v,c),w)
def perna(s): return s.w[:,12:18].sum(1)
def braco(s): return s.w[:,6:12].sum(1)
def tronco(s): return s.w[:,:4].sum(1)
def cinto(s,y,alt,g='couro',cor=0x3a2214,off=.018,fiv=0x9a7a3a,furos=8,torto=0.): # faixa em volta do quadril
    a=np.linspace(0,2*np.pi,41);pts=[]
    for t in a: d=A([np.sin(t),0,-np.cos(t)]);c=A([0,y+torto*np.sin(t),s.J['C_Hips'][2]]);k=s.corte(1,c[1],braco(s)<.3)-c;pts.append(c+d*((k@d).max()+off))
    pts=A(pts);dr=pts-A([0,0,s.J['C_Hips'][2]]);dr[:,1]=0;dr/=np.linalg.norm(dr,axis=1,keepdims=True);W=s.fixo(pts,'C_Hips','C_Spine')
    s.tubo(g,pts,alt/2,rgb(cor),6,W,.32,dr*1.)
    if fiv: p=pts[0]+A([0,0,-.012]);s.bola('ouro',p,(alt*.62,alt*.62,.012),A([.9,.9,.9]),s.fixo(p[None],'C_Hips','C_Spine'),12,6);s.bola('metal',p+A([0,0,-.008]),(alt*.3,alt*.3,.012),A([.5,.5,.5]),s.fixo(p[None],'C_Hips','C_Spine'),4,4)
    for i in range(furos): p=pts[3+i*35//max(1,furos)]+dr[3+i*35//max(1,furos)]*alt*.16;s.bola('metal',p,.0065,A([.7,.7,.7]),s.fixo(p[None],'C_Hips','C_Spine'),6,4)
    return pts
def tira(s,P,larg,g='couro',cor=0x3a2214,off=.02,W=None,m=26,esp=.22): # correia colada no corpo
    P=curva(P,m);Q,n=s.rente(P,off);s.tubo(g,Q,larg/2,rgb(cor),6,W,esp,n);return Q,n
def saia(s,y0,y1,a0,a1,abre,g,cor,m=9,k=7,off=.012,onda=.0,dentro=None,ponta=0,pes=1.): # aba de tecido/couro do quadril para baixo; ângulo 0 = frente
    V=[];C=[];W=[];an=np.linspace(a0,a1,k);cz=s.J['C_Hips'][2]
    for i in range(m):
        t=i/(m-1)
        for j,a in enumerate(an):
            d=A([np.sin(a),0,-np.cos(a)]);c=A([0,y0,cz]);q=s.corte(1,y0,braco(s)<.3)-c;r=(q@d).max()+off+abre*t**1.25+onda*t*np.sin(a*9+i*.3);u=(j/(k-1)-.5)*2;y=y0-(y0-y1)*t*(1-ponta*u*u);V.append([d[0]*r,y,cz+d[2]*r]);co=rgb(cor) if not callable(cor) else cor(u,t);C.append(co*(.75+.25*np.cos(u*7)*t+.0)*(1-.25*t));w=np.zeros(18);f=min(1,t*1.5)*.62*pes;l=12 if d[0]<0 else 15;b=min(1,abs(d[0])*3);w[0]=1-f;w[l]=f*(.5+.5*b);w[27-l]=f*(.5-.5*b);W.append(w)
    V=A(V);t=[]
    for i in range(m-1):
        for j in range(k-1): a=i*k+j;t+=[[a,a+1,a+k],[a+1,a+k+1,a+k]]
    t=A(t);n=normais(V,t);dn=V-A([0,0,cz]);dn[:,1]=0
    if (n*dn).sum()<0: t=t[:,::-1];n=-n
    s.poe(g,V,n,t,A(C),A(W));s.poe(g if dentro is None else dentro,V-n*.003,-n,t[:,::-1],A(C)*.45,A(W))
def gola(s,alt,abre,g,cor,a0=.5,base=None,tras=1.4,esp=.004,ry=.105,rz=.1,cy=.0): # gola em pé, aberta na frente
    m=6;k=25;an=np.linspace(a0,2*np.pi-a0,k);c=A([0,(base or s.J['C_Neck'][1]-.03)+cy,s.J['C_Neck'][2]+.008]);V=[]
    for i in range(m):
        t=i/(m-1)
        for a in an: b=.5-.5*np.cos(a);V.append(c+A([np.sin(a)*(ry+abre*t*t),alt*t*(.55+.45*b*tras)-.03*(1-b),-np.cos(a)*(rz+abre*t*t)]))
    V=A(V);t=[]
    for i in range(m-1):
        for j in range(k-1): a=i*k+j;t+=[[a,a+1,a+k],[a+1,a+k+1,a+k]]
    t=A(t);n=normais(V,t)
    if (n*(V-c)*A([1,0,1])).sum()<0: t=t[:,::-1];n=-n
    co=np.broadcast_to(rgb(cor),V.shape)*(.7+.3*np.linspace(0,1,m).repeat(k))[:,None];W=s.fixo(V,'C_UpperChest');s.poe(g,V,n,t,co,W);s.poe(g,V-n*esp,-n,t[:,::-1],co*.55,W);return V.reshape(m,k,3)
def cap_(p,a,b,r1,r2): a=A(a,float);b=A(b,float);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r1+(r2-r1)*t)
def su_(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def barra(s,y,off,larg,g='couro',cor=0x3a2214,chato=.5): # debrum em volta do pescoço
    K=s.corte(1,y,(s.w[:,3]+s.w[:,4]+s.w[:,5]>.6));c=K.mean(0);t=np.linspace(0,2*np.pi,29);D_=[A([np.sin(a),0,-np.cos(a)]) for a in t];q=A([c+d*(((K-c)@d).max()+off) for d in D_]);s.tubo(g,q,larg/2,rgb(cor),6,s.fixo(q,'C_Neck','C_UpperChest'),chato,D_)
eli=lambda p,c,r:(lambda k,k2:k*(k-1)/k2)(np.linalg.norm((p-A(c))/A(r),axis=-1),np.linalg.norm((p-A(c))/A(r)**2,axis=-1)+1e-9)
def ombreira(s,l,n,r,cor,g='couro',borda='ouro',h=.0125,passo=.05,desce=.045,ponta=.35,ergue=.012):
    o=s.J['UpperArm'];b=('L' if l<0 else 'R')+'_UpperArm'
    for i in range(n):
        c=A([l*(o[0]+.012+i*passo*.72),o[1]-.008-i*desce*.35+ergue,o[2]]);R=A([r*(1.05-i*.08),r*(.92-i*.05),r*(1.12-i*.09)]);W=s.fixo(c[None],b,'C_UpperChest') if i==0 else s.fixo(c[None],b)
        f=lambda p:np.maximum(np.maximum(eli(p,c,R),-eli(p,c,R-.022)),(c[1]-.012-ponta*np.maximum(0,(p[...,0]-c[0])*l)*np.exp(-((p[...,2]-c[2])/.05)**2))-p[...,1])
        s.solido(g,f,c-R-.03,c+R+.03,h,lambda v,n_:rgb(cor)*(.7+.3*np.clip((v[:,1]-c[1])/R[1]+.2,0,1))[:,None]*(1+.12*np.sin(v[:,2]*90))[:,None],W)
        if borda:
            a=np.linspace(-np.pi*.98,np.pi*.98,28);y=c[1]-.012;q=[]
            for t in a: x=np.cos(t)*R[0]*.995;z=np.sin(t)*R[2]*.995;q.append([c[0]+l*x,y-ponta*max(0,x)*np.exp(-(z/.05)**2),c[2]+z])
            s.tubo(borda,A(q),.0048,A([.85,.85,.85]),5,np.repeat(W,28,0))
def bota(s,topo,cor,sola=0x120c08,off=.009,dobra=None,tiras=3,ctira=0x1c110a,fiv=True):
    m=(s.w[:,[13,14,16,17]].sum(1)>.5)&(s.v[:,1]<topo)&(s.v[:,1]>.075);pe=lambda p:off+.004*ss(.12,.04,p[:,1])
    s.casca('couro',m,pe,couro(cor),.006,liso=5)
    for l in(-1,1): # pé de bota: sem dedos, com sola
        P_=s.v[(s.w[:,14 if l<0 else 17]>.6)&(s.v[:,1]<.09)];x0=(P_[:,0].min()+P_[:,0].max())/2;z0,z1=P_[:,2].min(),P_[:,2].max();la=(P_[:,0].max()-P_[:,0].min())/2;tz=np.array([s.J['Foot'][2]]);an=s.J['Foot'][0]*l
        def pe_(p):
            d=cap_(p,(an,.125,s.J['Foot'][2]+.004),(an,.055,z1-.05),.052,.044);d=su_(d,cap_(p,(an,.1,s.J['Foot'][2]-.02),(x0,.05,z0+.075),.05,la*.92),.03);d=su_(d,eli(p,(x0,.04,z0+.055),(la*1.02,.05,.068)),.03);d=np.maximum(d,.012-p[...,1]);so=np.maximum(np.maximum(d-.007,p[...,1]-.022),-p[...,1]);return np.minimum(d,so)
        s.solido('couro',pe_,A([x0-.1,-.01,z0-.03]),A([x0+.1,.2,z1+.03]),.0125,lambda v,n:np.where((v[:,1]<.023)[:,None],rgb(sola),rgb(cor)*(.72+.28*np.clip(n[:,1:2]+.4,0,1))),s.fixo(A([[0,0,0]]),('L' if l<0 else 'R')+'_Foot'))
    for l in(-1,1):
        w=s.w[:,13 if l<0 else 16]
        for i in range(tiras):
            y=.17+i*(topo-.24)/max(1,tiras-1);K=s.corte(1,y,(s.v[:,0]*l>0)&(perna(s)>.8));c=K.mean(0);a=np.linspace(0,2*np.pi,19);q=[]
            for t in a: d=A([np.sin(t),0,-np.cos(t)]);q.append(c+d*(((K-c)@d).max()+off+.004)+A([0,.012*np.cos(t),0]))
            s.tubo('couro',A(q),.0115,rgb(ctira),6,None,.3,[A([np.sin(t),0,-np.cos(t)]) for t in a])
            if fiv: p=c+A([l*1.,0,0])*(((K-c)@A([l,0,0])).max()+off+.008);s.bola('ouro',p,(.006,.011,.011),A([.8,.8,.8]))
        if dobra:
            K=s.corte(1,topo,(s.v[:,0]*l>0)&(perna(s)>.8));c=K.mean(0);V=[];a=np.linspace(0,2*np.pi,25);m2=5
            for i in range(m2):
                for t in a: d=A([np.sin(t),0,-np.cos(t)]);u=i/(m2-1);f=np.cos(t)*.5+.5;V.append(c+d*(((K-c)@d).max()+off+.004+.016*np.sin(u*2.2))+A([0,dobra*(1-u)*(.5+.5*f**2)-.012-u*.028,0]))
            V=A(V);t=[[i*25+j,i*25+j+1,(i+1)*25+j] for i in range(m2-1) for j in range(24)]+[[i*25+j+1,(i+1)*25+j+1,(i+1)*25+j] for i in range(m2-1) for j in range(24)];t=A(t);n=normais(V,t)
            if (n*(V-c)*A([1,0,1])).sum()<0: t=t[:,::-1];n=-n
            s.poe('couro',V,n,t,rgb(cor)*1.25*np.ones_like(V),s.perto(V));s.poe('couro',V-n*.003,-n,t[:,::-1],rgb(cor)*.5*np.ones_like(V),s.perto(V))
def bracadeira(s,cor,a=.2,b=.95,off=.009,g='couro',lac=6,clac=0x1c110a,borda='ouro'):
    x0,x1=s.J['LowerArm'][0],s.J['Hand'][0];X=np.abs(s.v[:,0]);t=(X-x0)/(x1-x0);m=(t>a)&(t<b)&(braco(s)>.9);s.casca(g,m,lambda p:off+.004*ss(.5,0,(np.abs(p[:,0])-x0)/(x1-x0)),couro(cor),.004,liso=3)
    for l in(-1,1):
        for u in ([a+.02,b-.02] if borda else []):
            x=x0+(x1-x0)*u;K=s.corte(0,l*x,braco(s)>.9);c=K.mean(0);an=np.linspace(0,2*np.pi,21);s.tubo(borda,A([c+A([0,np.cos(t),np.sin(t)])*(((K-c)@A([0,np.cos(t),np.sin(t)])).max()+off+.004) for t in an]),.0055,A([.85,.85,.85]),6)
        for i in range(lac):
            x=x0+(x1-x0)*(a+.08+(b-a-.16)*i/max(1,lac-1));K=s.corte(0,l*x,braco(s)>.9);c=K.mean(0);an=np.linspace(-.9,.9,7)+(np.pi if 0 else 0);s.tubo('couro',A([c+A([0,np.sin(t),0])*0+A([l*(.012 if i%2 else -.012)*np.sin(t),np.cos(t),-np.sin(t)])*(((K-c)@A([0,np.cos(t),-np.sin(t)])).max()+off+.003) for t in an]),.0035,rgb(clac),4)
def sobrancelha(s,esp,cor,forca=.95,ang=.0,y=.021,x0=.0125,x1=.053,n=150,larg=.0011):
    r=np.random.default_rng(5)
    for l in(-1,1):
        for i in range(n):
            u=r.random();x=x0+(x1-x0)*u;yc=s.ey+y+(.0075*np.sin(u*2.5))-ang*(1-u)*.012-.004*u*u;h=esp*np.interp(u,[0,.12,.6,1],[.55,1,.8,.12]);yy=yc+(r.random()-.5)*h;L=.0095*(.7+r.random()*.5);a=np.interp(u,[0,.25,1],[1.15,.55,-.25]);s.traco([(l*x,yy),(l*(x+np.cos(a)*L*.5),yy+np.sin(a)*L*.55),(l*(x+np.cos(a)*L),yy+np.sin(a)*L*.8)],[larg,larg*.9,.0003],cor,forca*(.6+.4*r.random()),5)
def olhar(s,cor=0x140c0a,forca=.8,larg=.0022,gato=.0,abre=.0065):
    for l,e in((-1,s.e[0]),(1,s.e[1])): x=abs(e[0]);s.traco([(l*(x-.0145),e[1]-.002),(l*(x-.006),e[1]+abre),(l*(x+.005),e[1]+abre+.0005),(l*(x+.0155+gato),e[1]+.0008+gato*.6)],[larg*.4,larg,larg,larg*.6],cor,forca);s.traco([(l*(x-.012),e[1]-.0055),(l*x,e[1]-.008),(l*(x+.014),e[1]-.004)],.0012,cor,forca*.45)
def ouro_borda(s,V,m,k): # fio dourado na barra da aba
    pass
def aba(s,y0,y1,a0,a1,abre,cor2=.7,m=22,k=17,off=.012,onda=.006,ponta=0,des=True): # aba de tecido com barra bordada
    def c(u,t):
        b=max(abs(u),0);e=min((1-b)*(a1-a0 if a1>a0 else a0-a1)*.09,(1-t)*(y0-y1)*(1 if ponta==0 else .9))
        if des and e<.011: return A([1,1,1.])*1.35
        if des and .017<e<.0215: return A([1,1,1.])*1.2
        return A([1,1,1.])*cor2
    saia(s,y0,y1,a0,a1,abre,'pano',c,m=m,k=k,off=off,onda=onda,ponta=ponta)
def elfa():
    s=Gente('elfa',**P['elfa']);pele=0xe6bfa4
    def pinta(s):
        sobrancelha(s,.0055,0x8a6640,.85,.7,y=.0205,n=110,larg=.0009);olhar(s,0x1c0f0c,.95,.0032,.004,.0072);y=s.ey
        for l in(-1,1): s.traco([(l*.02,y+.013),(l*.033,y+.0165),(l*.047,y+.012)],.0045,0x9a5a3c,.28)
        s.traco([(.001,y-.0585),(-.011,y-.058),(-.0215,y-.0597)],.001,0x4a1a18,.6);s.traco([(.001,y-.0585),(.011,y-.058),(.0215,y-.0597)],.001,0x4a1a18,.6)
    s.rosto(pele,pinta,boca=0xb04a48,rubor=.45);s.olhos(0x6ab04a)
    v=s.v;x,y,z=v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];ix,_=maos(s);m=np.zeros(NB,bool);m[ix]=1;m|=(ax>s.J['Hand'][0]-.03)|((braco(s)>.9)&(ax>.26)&(ax<s.J['LowerArm'][0]+.06));pele_corpo(s,m,pele)
    s.casca('couro',(perna(s)>.3)&(y<1.16)&(y>.3)|((T>.5)&(y<1.16)&(y>1.0)),.004,couro(0x34321a,90))
    malha_=lambda p,cv:(.34+.3*(np.sin(p[:,1]*420)*np.sin(p[:,0]*420+p[:,2]*300)>0))[:,None]*A([1,1,1.]) # malha de anéis
    s.casca('metal',(T+braco(s)>.5)&(y>1.0)&(y<s.J['C_Neck'][1]+.0)&(ax<.285),.006,malha_,.004);barra(s,s.J['C_Neck'][1]-.006,.008,.022,'ouro',0xffffff)
    s.casca('pano',(braco(s)>.6)&(ax>.255)&(ax<.292),.0095,tecido(.55),.005)
    pl=(T>.75)&(y>1.285)&(y<1.53)&(ax<.135)&~((z>0)&(ax<.0));s.casca('metal',pl,.0125,lambda p,cv:(rgb(0xe8e0cc)*(1-cv[:,None]*.3)),.007,liso=6)
    s.casca('couro',(T>.6)&(y>1.12)&(y<1.32+.03*np.cos(x*30))&(braco(s)<.2),.0135,lambda p,cv:rgb(0x4c5420)*(.55+.55*np.abs(np.sin(p[:,1]*95+np.abs(np.sin(np.arctan2(p[:,0],p[:,2])*9))*1.6)))[:,None],.006,liso=3)
    for l in(-1,1):
        for q in([(l*.0,1.475,-.15),(l*.03,1.445,-.15),(l*.02,1.41,-.15),(0,1.385,-.15)],[(0,1.5,-.15),(l*.018,1.485,-.15),(l*.034,1.49,-.15)],[(l*.128,1.5,-.06),(l*.09,1.39,-.12),(l*.05,1.325,-.13),(0,1.305,-.13)]): Q,n=tira(s,q,.007,'ouro',0xffffff,.0155,esp=.35)
    g=gola(s,.095,.022,'couro',0x3c2416,.35,ry=.075,rz=.075,tras=1.1);s.tubo('ouro',g[-1],.0035,A([.8]*3),5)
    for l in(-1,1): tira(s,[(l*.0,1.57,-.1),(l*.08,1.565,-.075),(l*.14,1.565,.0),(l*.09,1.575,.07),(0,1.57,.09)],.06,cor=0x4a2c1a,off=.016)
    ombreira(s,1,3,.083,0xd8d0bc,'metal');ombreira(s,-1,2,.076,0x4a2c1a)
    bracadeira(s,0x5a3820,a=.12,lac=9);cinto(s,1.15,.05,cor=0x3c2416);cinto(s,1.095,.026,cor=0x6a4426,off=.02,torto=.035,fiv=None,furos=0)
    for p,q in((( -.13,1.09,-.06),(.03,.04,.028)),((-.15,1.08,.02),(.03,.036,.03))): s.bola('couro',s.rente(A([p]),.034)[0][0],q,rgb(0x7a4e28),None,9,7)
    vd=lambda u,t:A([1,1,1.])*(.8 if abs(u)<.84 else .4);mar=lambda u,t:rgb(0xd8cdb2)*(1 if t<.8 else .55)
    saia(s,1.14,.79,-.55,.55,.07,'couro',mar,k=9,off=.034,ponta=-.25)
    for l in(-1,1): saia(s,1.13,.84,l*.5,l*1.5,.09,'pano',vd,off=.018,onda=.004);saia(s,1.13,.8,l*1.45,l*3.14,.1,'pano',vd,off=.018,onda=.005)
    saia(s,1.12,.9,-1.4,1.4,.055,'metal',lambda u,t:A([1,1,1.])*(.3+.25*(np.sin(u*160)*np.sin(t*90)>0)),k=25,m=11,off=.008)
    bota(s,.56,0x4a2416,dobra=.11,tiras=4)
    # aljava nas costas com flechas
    a0,a1=A([-.1,1.6,.16]),A([.1,1.2,.13]);W=s.fixo(a0[None],'C_UpperChest');s.tubo('couro',curva([a0,(a0+a1)/2+A([0,0,.012]),a1],8),[.045,.046,.045,.043,.041,.038,.035,.02],rgb(0x4a2c1a),12,np.repeat(W,8,0));d=(a0-a1)/np.linalg.norm(a0-a1);s.tubo('ouro',a0+A([[np.cos(t)*.046,np.sin(t)*.022,np.sin(t)*.042] for t in np.linspace(0,6.283,17)]),.004,A([.8]*3),5,np.repeat(W,17,0))
    for i in range(8):
        o=A([(s.r.random()-.5)*.055,0,(s.r.random()-.5)*.055]);p=a0+o;s.tubo('couro',A([p-d*.05,p+d*.13]),.003,rgb(0x9a7a4a),5,np.repeat(W,2,0))
        for t in(0,2.1,4.2): e=A([np.cos(t),0,np.sin(t)])*.013;s.poe('couro',A([p+d*.06,p+d*.12,p+d*.135+e,p+d*.07+e]),np.tile(A([[0,0,1.]]),(4,1)),[[0,1,2],[0,2,3],[0,2,1],[0,3,2]],rgb(0xb87070),np.repeat(W,4,0))
    # cabelo comprido repartido ao meio e correntinha na testa
    s.couro_cab([(0,.077),(.5,.07),(.95,.046),(1.3,.025),(1.6,.01),(2.2,-.03),(3.15,-.06)],.004,.62);hz=s.J['C_Head'][2];r=s.r
    for l in(-1,1):
        for i in range(48):
            u=i/47;zt=hz-.1+u*.18;t0=A([l*.002,s.topo-.0+0*u,zt]);a=np.interp(u,[0,1],[.75,2.95]);sd=A([l*np.sin(a)*.09,s.ey+.03-.02*u,hz-np.cos(a)*.085]);or_=.55<a<1.75;nk=s.J['C_Neck'][1]
            fr=u<.3;L=.62-.1*abs(u-.5)+r.random()*.08
            if fr: q=[t0,(t0+sd)/2+A([l*.012,.022,-.008]),sd+A([l*.008,-.01,-.0]),A([l*(.1),nk-.0,-.02-.04*(1-u*3)]),A([l*(.085+u*.12),1.45,-.13]),A([l*(.075+u*.13),1.2-r.random()*.08,-.15-r.random()*.015])]
            else: q=[t0,(t0+sd)/2+A([l*.016,.02,.006]),sd+A([l*.012,0,.004]),A([sd[0]*1.25,nk,max(sd[2],hz+.05)+.03]),A([sd[0]*1.6,1.4,max(sd[2],.05)+.09]),A([sd[0]*1.7+(r.random()-.5)*.03,1.72-L-.02,.17+r.random()*.03])]
            s.mecha(q,.0155,.32,.8+r.random()*.35,17,off=[.004,.0085,.011,np.nan,np.nan,np.nan],fim=.15,W=s.solta(curva(q,17)))
    P_,n=s.rente(A([[np.sin(t)*.09,s.ey+.052+.012*(1-np.cos(t)),hz-np.cos(t)*.09] for t in np.linspace(-2.2,2.2,46)]),.0135);s.tubo('ouro',P_+np.stack([np.zeros(46),np.sin(np.arange(46)*2.6)*.0016,np.zeros(46)],-1),.0024,A([.9]*3),5,s.fixo(P_,'C_Head'));p=s.rente(A([[0,s.ey+.045,-.12]]),.009)[0][0];s.bola('ouro',p,(.006,.01,.004),A([.9]*3),s.fixo(p[None],'C_Head'),8,6)
    s.salva()
def orc():
    s=Gente('orc',**P['orc']);pele=0x4b5638;TT=0x14180f
    def pinta(s):
        sobrancelha(s,.011,0x14120e,.95,1.5,y=.0165,n=190,larg=.0013);olhar(s,0x0c0a08,.85,.0024);y=s.ey
        for l in(-1,1): # tatuagem nossa: garras subindo da mandíbula e chifres na testa
            s.traco([(l*.066,y-.075),(l*.066,y-.045),(l*.056,y-.02)],[.0055,.0042,.0004],TT,.8);s.traco([(l*.052,y-.088),(l*.053,y-.06),(l*.044,y-.036)],[.005,.0036,.0004],TT,.8)
            s.traco([(l*.012,y+.034),(l*.024,y+.05),(l*.042,y+.054),(l*.055,y+.07)],[.0004,.0045,.005,.0004],TT,.78)
        s.traco([(0,y-.094),(0,y-.075)],[.005,.0006],TT,.75)
        s.traco([(-.05,y+.05),(-.042,y+.02),(-.04,y-.012),(-.034,y-.035)],[.0006,.0024,.0022,.0004],0x9a9a78,.75);s.traco([(-.0495,y+.05),(-.0412,y+.02),(-.039,y-.012),(-.0335,y-.035)],[.0003,.0009,.0009,.0003],0x4a3a30,.7)
        s.traco([(0,y-.069),(-.014,y-.0675),(-.028,y-.0705)],.0014,0x1a100c,.75);s.traco([(0,y-.069),(.014,y-.0675),(.028,y-.0705)],.0014,0x1a100c,.75)
    s.rosto(pele,pinta,boca=0x5a4038,rubor=.12);s.olhos(0xd89020,branco=0xd8cfae)
    v=s.v;x,y,z=v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4]
    def tat(p,c): # tatuagem do peito e do braço esquerdo, cicatrizes
        X,Y,Z=p.T;f=np.zeros(len(p));L=X<0;a=np.hypot(X+.12,Y-1.44);
        for q in(.05,.085,.12): f=np.maximum(f,(np.abs(a-q-.01*np.sin(np.arctan2(Y-1.44,X+.12)*5))<.0085)*(Z<.02)*(X>-.2)*(Y>1.3)*L)
        b=(-X-.24);f=np.maximum(f,L*(np.abs(((b+Z*.35)%.052)-.026)<.0085)*(b>0)*(b<.14));k=mix(c,rgb(TT),f*.85)
        ci=((np.abs(Y-1.32-(X-.05)*.9)<.004)*(X>.0)*(X<.13)*(Z<-.05));return mix(k,rgb(0x94946e),ci*.7)
    corpo_nu(s,((T+braco(s)>.5)&(y>1.08)&(y<s.J['C_Neck'][1]+.03)),pele,tat);s.tatu=1
    # presas pequenas
    for l in(-1,1): p=A([l*.0225,s.ey-.071,0]);q=s.v[(np.abs(s.v[:,0]-p[0])<.004)&(np.abs(s.v[:,1]-p[1])<.004)];zf=q[:,2].min() if len(q) else -.11;s.tubo('olho',curva([(p[0],p[1]-.004,zf+.003),(p[0]*1.06,p[1]+.008,zf-.005),(p[0]*1.1,p[1]+.018,zf-.003)],7),np.linspace(.0044,.0006,7),rgb(0xe8dcbc),7,s.fixo(np.zeros((7,3)),'C_Head'))
    # calça de couro cru, faixas e botas de pele
    s.casca('couro',(perna(s)>.25)&(y<1.13)&(y>.25)|((T>.5)&(y<1.13)&(y>1.0)),.007,couro(0x3a2a1c,50),liso=2)
    cinto(s,1.12,.1,cor=0x2a1a10,off=.02,fiv=0x9a7a3a,furos=10);cinto(s,1.075,.035,g='metal',cor=0x9a9a9a,off=.026,fiv=None,furos=0,torto=.02)
    for a0,a1,y1 in((-.42,.42,.66),(2.6,3.68,.62)): saia(s,1.1,y1,a0,a1,.05,'pano',lambda u,t:A([1,1,1.])*(.7 if abs(u)<.8 else .3),k=9,off=.03,ponta=-.15,onda=.004)
    for l in(-1,1): saia(s,1.1,.8,l*.55,l*1.5,.055,'couro',0x4a3220,m=6,off=.024,ponta=.25);saia(s,1.1,.78,l*1.5,l*2.5,.055,'couro',0x3c281a,m=6,off=.024,ponta=.25)
    bota(s,.4,0x33231a,tiras=0);r=s.r
    for l in(-1,1):
        k=(s.v[:,0]*l>0)&(perna(s)>.8)
        for i in range(9): yy=.12+i*.034;q=s.corte(1,yy,k);c=q.mean(0);s.tubo('couro',A([c+A([np.sin(t),0,-np.cos(t)])*(((q-c)@A([np.sin(t),0,-np.cos(t)])).max()+.012)+A([0,.011*np.sin(t+i),0]) for t in np.linspace(0,6.283,17)]),.0205,rgb(0x6e6048)*(.7+.3*(i%2)),6,None,.22,[A([np.sin(t),.25,-np.cos(t)]) for t in np.linspace(0,6.283,17)])
        q=s.corte(1,.42,k);c=q.mean(0)
        for i in range(46): t=r.random()*6.283;d=A([np.sin(t),0,-np.cos(t)]);b=c+d*(((q-c)@d).max()+.006)+A([0,r.random()*.03,0]);s.tubo('couro',curva([b,b+d*.03+A([0,.005,0]),b+d*.034+A([0,-.055,0])],4),[.012,.012,.009,.001],rgb(0x6a5a48)*(.6+r.random()*.7),4,None,.5)
    bracadeira(s,0x33231a,a=.18,b=.92,lac=5,borda='metal',off=.011)
    for l in(1,): # argola no braço
        K=s.corte(0,l*(s.J['UpperArm'][0]+.13),braco(s)>.9);c=K.mean(0);[s.tubo('metal',A([c+A([dx,np.cos(t),np.sin(t)])*A([1,1,1])*(1)+0 if 0 else c+A([dx,0,0])+A([0,np.cos(t),np.sin(t)])*(((K-c)@A([0,np.cos(t),np.sin(t)])).max()+.004) for t in np.linspace(0,6.283,19)]),.007,A([.55]*3),6) for dx in(-.012,.006)]
    # pele de lobo no ombro direito + correia no peito
    o=s.J['UpperArm'];tira(s,[(.17,1.58,-.03),(.09,1.47,-.15),(-.02,1.32,-.14),(-.13,1.17,-.07)],.05,cor=0x2a1a10,off=.014);tira(s,[(.17,1.58,.03),(.1,1.46,.12),(0,1.32,.12),(-.13,1.17,.05)],.05,cor=0x2a1a10,off=.014)
    for i in range(330):
        u,t=r.random(),(r.random()-.5)*3.4;p=A([o[0]*.55+u*.21,1.62-abs(t)*.02,o[2]+np.sin(t)*.1]);p[1]=o[1]+np.cos(t)*.09;q,n=s.rente(p[None],.006);q,n=q[0],n[0];f=A([.55,-.75,np.sin(t)*.35])*(.9+.5*r.random());L=.075*(.7+r.random()*.7);w=s.perto(q[None]);w=w*.5+s.fixo(q[None],'R_UpperArm','C_UpperChest')*.5;s.tubo('couro',curva([q,q+n*.025+f*L*.45,q+n*.016+f*L],4),[.011,.013,.0085,.0006],mix(rgb(0x4c4a48),rgb(0xa8a29a),r.random()**1.6)*(.7+.4*r.random()),4,np.repeat(w,4,0),.45,np.repeat(n[None],4,0))
    # cabelo: lados raspados e tranças grossas rentes
    hz=s.J['C_Head'][2];s.couro_cab([(0,.07),(.35,.074),(.6,.078),(1.2,.075),(2.2,.055),(3.15,.0)],.0018,.3)
    for j in range(5):
        u=(j-2)/2;pts=[(u*.034,s.ey+.069-.004*u*u,-.12),(u*.046,s.topo+.01,hz-.02),(u*.044,s.topo-.01,hz+.06),(u*.03,s.ey+.02,hz+.11),(u*.026,s.ey-.04,hz+.105)]
        for k in range(3):
            t=np.linspace(0,1,34);Q,n=s.rente(curva(pts,34),.008);sd=np.cross(np.gradient(Q,axis=0),n);sd/=np.linalg.norm(sd,axis=1,keepdims=True)+1e-9;f=t*42+k*2.094;Q=Q+sd*(np.sin(f)*.0068)[:,None]+n*(np.cos(f*2)*.0025)[:,None];s.tubo('cabelo',Q,.0066,np.repeat((.7+.25*np.cos(f))[:,None],3,1),6,s.fixo(Q,'C_Head'))
        b=A([u*.026,s.ey-.045,hz+.112]);q=[b,b+A([u*.02,-.08,.035]),b+A([u*.045,-.2,.075]),b+A([u*.055,-.36-.03*(j%2),.08])]
        for k in range(3): t=np.linspace(0,1,30);Q=curva(q,30);f=t*36+k*2.094;Q=Q+np.stack([np.sin(f)*.0078,t*0,np.cos(f*2)*.004],-1)*(1-.3*t)[:,None];s.tubo('cabelo',Q,.0075*(1-.35*t),np.repeat((.7+.25*np.cos(f))[:,None],3,1),6,s.solta(Q))
        e=A(q[-1]);s.tubo('ouro',A([e+A([0,.045,0]),e+A([0,.02,0])]),.0125,A([.85]*3),8,s.solta(A([e,e])));s.tubo('ouro',A([A(q[0])+A([0,.012,0]),A(q[0])-A([0,.012,.004])]),.0135,A([.85]*3),8,s.fixo(np.zeros((2,3)),'C_Head'))
    for l in(-1,1): i=np.argmax(np.where((s.w[:,5]>.6)&(v[:,1]<s.ey-.012)&(v[:,1]>s.ey-.05),x*l,-9));c=v[i]+A([0,-.006,0]);s.tubo('ouro',A([c+A([0,np.cos(t)*.011,np.sin(t)*.011]) for t in np.linspace(0,6.283,13)]),.0018,A([.9]*3),5,s.fixo(np.zeros((13,3)),'C_Head'))
    s.salva()
F=dict(elfa=elfa,orc=orc) # o elfo está em elfo.py
if __name__=='__main__':
    for n in(sys.argv[1:] or F): F[n]()
