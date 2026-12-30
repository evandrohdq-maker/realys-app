# Montarias esculpidas: python3 esculpe_mont.py → mod/m_cavalo.bin e mod/montarias.json (ossos). A frente olha para -z.
# Grupos do cavalo: pelo, crina, pano, couro, ferro (armadura nobre), ouro (armadura), metal simples, chifre
import numpy as np, struct, json, esculpe
from esculpe import cap,eli,su,ss,malha,tubo,curva,Peca,A,lis
rgb=lambda h:A([((h>>s&255)/255)**2.2 for s in (16,8,0)]);mix=lambda a,b,k:a+(b-a)*np.asarray(k)[...,None];cl=lambda x:np.clip(x,0,1)
JS={}
def pesa(v,S):
    W=np.zeros((len(v),len(S)))
    for i,(n,a,b,r) in enumerate(S):
        w=np.maximum(cap(v,a,b,r,r)+.06,.012)**-3.4
        if n[-1] in 'ED': w=np.where((v[:,0]>0)==(n[-1]=='D'),w,0)
        W[:,i]=w
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);return i,w/w.sum(1,keepdims=True)
def um(v,S,n): i=np.zeros((len(v),4),int);i[:,0]=[s[0] for s in S].index(n);w=np.zeros((len(v),4));w[:,0]=1;return i,w
class Pv(Peca):
    alvo=None # triângulos no jogo: o miúdo some, a silhueta fica (precisa de fast-simplification)
    def sai(s):
        if not s.v: return struct.pack('<II',0,0)
        n=sum(map(len,s.t))
        if s.alvo and n>s.alvo:
            import fast_simplification as fs; from scipy.spatial import cKDTree
            v,no,c,i,w,t=[np.concatenate(k) for k in (s.v,s.n,s.c,s.i,s.w,s.t)];v2,t2=fs.simplify(v.astype('f4'),t.astype('i4'),target_reduction=1-s.alvo/n,agg=4);l=lis(v2.astype(float),t2)
            _,k=cKDTree(v).query(v2,k=6);m=(no[k]*l[:,None]).sum(-1);j=k[np.arange(len(k)),np.argmax(m-np.arange(6)*.08,1)] # vizinho do mesmo lado da casca
            s.v,s.n,s.c,s.i,s.w,s.t,s.k=[v2.astype(float)],[no[j]],[c[j]],[i[j]],[w[j]],[t2],len(v2)
        return super().sai()
def grava(nome,ps,S,pais):
    o=b''.join(p.sai() for p in ps);open(f'mod/m_{nome}.bin','wb').write(o);nm=[s[0] for s in S];JS[nome]=[[s[0],[round(float(q),3) for q in s[1]],nm.index(pais[s[0]]) if s[0] in pais else -1] for s in S];print(nome,len(o)//1024,'KB vert',[p.k for p in ps],'tri',[sum(map(len,p.t)) for p in ps],'max',max(abs(np.concatenate(p.v)).max() for p in ps if p.v))
R=np.random.default_rng(7)
def fita(P,pts,larg,lado,lum,iw,m=9,curvo=.35):
    c=curva(pts,m);T=np.gradient(c,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9;L=A(lado,float);V=[];C=[]
    for i in range(m):
        u=i/(m-1);w=larg*(.55+.75*np.sin(min(1,u*1.5+.12)*np.pi*.62))*(1-.45*u);b=L-T[i]*(L@T[i]);b/=np.linalg.norm(b)+1e-9;nn=np.cross(T[i],b)
        for g in (0,.5,1): V.append(c[i]+b*(g-.5)*2*w+nn*(1-abs(g-.5)*2)*w*curvo);C.append((lum*(.62+.5*u),g,u))
    V=A(V);t=[]
    for i in range(m-1):
        for j in range(2): o=i*3+j;t+=[[o,o+1,o+3],[o+1,o+4,o+3]]
    t=A(t);n=lis(V,t);P.poe(V,n,t,A(C),iw(V) if callable(iw) else iw)
def cavalo():
    S=[('peito',(0,1.2,-.05),(0,1.25,-.5),.27),('quadril',(0,1.24,.2),(0,1.24,.62),.27),('pesc1',(0,1.38,-.6),(0,1.68,-.83),.17),('pesc2',(0,1.7,-.84),(0,1.95,-.99),.12),('cabeca',(0,1.98,-1.03),(0,1.66,-1.36),.09)]
    for l,s in (('E',-1),('D',1)):
        x=.165*s;S+=[('fc'+l,(x,1.06,-.46),(x,.64,-.45),.09),('fb'+l,(x,.58,-.46),(x,.24,-.45),.045),('fp'+l,(x,.19,-.45),(x,.03,-.53),.05),('tc'+l,(x,1.12,.56),(x*1.05,.86,.5),.14),('tb'+l,(x*1.05,.82,.5),(x,.58,.75),.08),('tm'+l,(x,.54,.76),(x,.24,.71),.045),('tp'+l,(x,.19,.7),(x,.03,.62),.05)]
    S+=[('rabo1',(0,1.4,.88),(0,1.1,1.08),.05),('rabo2',(0,1.05,1.1),(0,.6,1.12),.05)]
    PE,CR,PA,CO,FE,OU,MT,CH,GU=[Pv() for _ in range(9)]
    for P,q in ((PE,21000),(PA,7000),(CO,8000),(FE,6000),(OU,3600)): P.alvo=q
    def tronco(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
        d=eli(p,(0,1.17,.06),(.312,.345,.63));d=su(d,eli(p,(0,1.17,-.44),(.3,.36,.335)),.1);d=su(d,eli(p,(0,1.42,-.33),(.1,.13,.32)),.12);d=su(d,eli(p,(0,1.26,.56),(.305,.325,.36)),.1)
        d=su(d,eli(q,(.12,1.38,.55),(.15,.14,.26)),.05);d=su(d,eli(q,(.105,1.13,-.66),(.115,.17,.11)),.04) # garupa em dois montes e peito
        w=p*A([1.5,1,1.]);d=su(d,cap(w,(0,1.3,-.55),(0,1.66,-.82),.315,.245),.1);d=su(d,cap(w,(0,1.66,-.82),(0,1.95,-1.0),.245,.165),.06);d=su(d,cap(p,(0,1.5,-.5),(0,2.02,-.93),.075,.06),.05)
        return d,q
    def perna(q):
        X=.165;f=cap(q,(X,1.05,-.47),(X,.63,-.455),.13,.078);f=su(f,eli(q,(X+.012,.88,-.43),(.068,.15,.095)),.03);f=su(f,eli(q,(X,.585,-.465),(.063,.076,.067)),.025);f=su(f,cap(q,(X,.55,-.455),(X,.22,-.45),.046,.042),.03);f=su(f,cap(q,(X,.52,-.425),(X,.22,-.42),.017,.019),.012);f=su(f,eli(q,(X,.195,-.445),(.058,.052,.06)),.02);f=su(f,cap(q,(X,.17,-.455),(X,.09,-.495),.048,.055),.02)
        t=cap(q,(X*.95,1.14,.6),(X*1.1,.86,.48),.21,.15);t=su(t,eli(q,(X*1.08,1.05,.68),(.1,.24,.16)),.05);t=su(t,cap(q,(X*1.1,.86,.5),(X,.58,.745),.132,.064),.05);t=su(t,eli(q,(X*1.03,.79,.62),(.06,.13,.075)),.03);t=su(t,cap(q,(X,.72,.75),(X,.6,.79),.022,.026),.03);t=su(t,eli(q,(X,.565,.765),(.055,.078,.07)),.025);t=su(t,cap(q,(X,.53,.755),(X,.22,.71),.05,.045),.03);t=su(t,eli(q,(X,.195,.705),(.06,.054,.062)),.02);t=su(t,cap(q,(X,.17,.695),(X,.09,.65),.05,.057),.02);return f,t
    def musc(d,q):
        d=su(d,eli(q,(.17,1.17,-.5),(.095,.27,.13)),.03);d=su(d,eli(q,(.19,1.02,-.36),(.08,.13,.13)),.03) # espádua e tríceps
        d=ss(d,cap(q,(.325,1.42,-.3),(.325,1.0,-.29),.012,.014),.045);d=ss(d,cap(q,(.29,1.32,.3),(.3,.95,.32),.014,.016),.06);d=ss(d,cap(q,(.225,1.56,-.56),(.285,1.26,-.66),.008,.01),.04);d=ss(d,cap(q,(.152,1.8,-1.0),(.232,1.4,-.72),.007,.01),.03);d=ss(d,cap(q,(0,1.3,-.86),(0,1.0,-.84),.014,.014),.04)
        for i in range(5): d=ss(d,cap(q,(.336,1.2,-.12+i*.085),(.275,.95,-.06+i*.085),.006,.006),.028)
        return d
    def f(p):
        d,q=tronco(p);a,b=perna(q);d=su(d,a,.055);d=su(d,b,.05);d=musc(d,q);return d
    v,n,t,ao=malha(f,(-.44,.06,-1.2),(.44,2.1,1.02),.021)
    pelo=lambda v:A([1,1,1.])*(1-.5*cl((1.02-v[:,1])/.25)*(np.abs(v[:,0])<.12)*0)[:,None]
    def cor(v): # r = claro/escuro, g = pernas escuras/focinho, b = barriga clara
        y=v[:,1];g=cl((.62-y)/.22);b=cl((1.02-y)/.16)*cl((y-.8)/.1);s=.88+.12*np.sin(v[:,0]*19+np.sin(v[:,2]*11)*2)*np.sin(v[:,1]*13+v[:,2]*9);return np.stack([s,g,b],-1)
    c=cor(v);c[:,0]*=cl(ao)**1.15;PE.poe(v,n,t,c,pesa(v,S))
    U=A([0,1.99,-1.07])
    def cab(p):
        w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);x,y,z=w[...,0],w[...,1],w[...,2]
        d=eli(p,(0,1.99,-1.08),(.094,.105,.14));q=p*A([1.0,1,1]);d=su(d,cap(q,(0,1.965,-1.15),(0,1.68,-1.4),.088,.066),.035) # crânio e chanfro reto
        d=su(d,cap(w,(.03,1.99,-1.21),(.026,1.7,-1.445),.035,.03),.02);d=su(d,eli(w,(.05,1.865,-1.1),(.052,.14,.13)),.018) # osso do nariz e queixada quadrada
        d=su(d,cap(p,(0,1.83,-1.14),(0,1.6,-1.335),.066,.05),.03);d=su(d,eli(w,(.02,1.625,-1.41),(.058,.072,.062)),.025) # maxilar e focinho largo
        d=su(d,eli(p,(0,1.585,-1.435),(.05,.034,.042)),.015);d=su(d,eli(p,(0,1.553,-1.375),(.044,.03,.045)),.012);d=su(d,eli(p,(0,1.54,-1.345),(.03,.024,.03)),.012) # beiços e queixo
        d=su(d,cap(w,(.088,1.965,-1.2),(.066,1.80,-1.31),.013,.008),.014);d=su(d,cap(w,(.09,1.965,-1.09),(.098,1.95,-1.2),.017,.012),.012) # osso da face
        d=su(d,cap(w,(.066,2.035,-1.12),(.092,2.013,-1.2),.021,.014),.014);d=su(d,cap(w,(.098,1.952,-1.145),(.094,1.956,-1.2),.011,.008),.008) # pálpebras
        for a,b in (((.09,1.9,-1.2),(.074,1.84,-1.27)),((.074,1.84,-1.27),(.07,1.77,-1.29)),((.083,1.87,-1.23),(.085,1.8,-1.22))): d=su(d,cap(w,a,b,.0045,.0035),.006) # veias
        d=ss(d,eli(w,(.102,1.985,-1.172),(.022,.021,.03)),.008);d=ss(d,eli(w,(.09,1.835,-1.235),(.016,.055,.03)),.025);d=ss(d,eli(w,(.1,1.78,-1.13),(.02,.03,.05)),.02);d=ss(d,eli(w,(.062,2.06,-1.09),(.016,.022,.025)),.014)
        d=su(d,eli(w,(.05,1.655,-1.452),(.026,.034,.024)),.012);d=ss(d,eli(w,(.056,1.653,-1.47),(.015,.024,.02)),.006);d=ss(d,cap(w,(.045,1.675,-1.43),(.066,1.69,-1.41),.006,.004),.008) # narina aberta
        d=ss(d,cap(w,(0,1.572,-1.475),(.05,1.585,-1.4),.0055,.005),.005);d=ss(d,cap(w,(.05,1.585,-1.4),(.066,1.625,-1.33),.005,.0035),.005) # boca
        o=cap(w,(.05,2.075,-1.03),(.068,2.18,-1.02),.036,.026);o=su(o,cap(w,(.068,2.18,-1.02),(.056,2.275,-1.045),.026,.003),.014);o=ss(o,cap(w,(.058,2.095,-1.08),(.068,2.225,-1.058),.021,.013),.006);return su(d,o,.018)
    v,n,t,ao=malha(cab,(-.17,1.48,-1.54),(.17,2.32,-.9),.0088);w=v-U;x=np.abs(v[:,0]);foc=cl((1.71-v[:,1])/.1);ol=cl(1-np.linalg.norm((np.stack([x,v[:,1],v[:,2]],-1)-A([.1,1.985,-1.17]))/.05,axis=1));c=np.stack([.95*cl(ao)**1.1*(1-.6*cl(ol*1.8)),np.maximum(foc,0),0*x],-1);PE.poe(v,n,t,c,um(v,S,'cabeca'))
    def bola(P,c,r,cor,o,k=10,m=8):
        L=np.linspace(-1,1,m);v,n,t=tubo(np.stack([L*0+c[0],L*0+c[1],c[2]+L*r],-1),np.sqrt(np.maximum(1-L**2,0))*r+.0003,k);P.poe(v,n,t,cor,um(v,S,o))
    for s in (-1,1): bola(MT,(s*.0885,1.984,-1.17),.0215,(.012,.006,.004),'cabeca',12,10)
    # cascos
    for s,l in ((-1,'E'),(1,'D')):
        for pr,z in (('f',-.5),('t',.645)):
            P=[(s*.165,.115,z),(s*.165,.105,z-.004),(s*.165,.05,z-.022),(s*.165,.004,z-.036),(s*.165,.002,z-.036)];v,n,t=tubo(P,[.03,.062,.075,.088,.001],16);MT.poe(v,n,t,rgb(0x2c221a)*(.7+.6*np.repeat([1,1,.8,.6,.6],16))[:,None],um(v,S,pr+'p'+l))
            for i in range(22): # pelo comprido em cima do casco
                a=i*2.4;d=A([np.cos(a),0,np.sin(a)]);p=A([s*.165,.25-.06*R.random(),z+.05])+d*.046;L=.16+.08*R.random();fita(CR,[p,p+d*.034+A([0,-L*.4,0]),p+d*.05+A([0,-L*.75,0]),p+d*.045+A([0,-L,0])],.03,np.cross(d,A([0,1,0])),.7+.4*R.random(),lambda v,o=pr+'p'+l:um(v,S,o),5)
    # crina: fitas de fios em três camadas, uma por cima da outra, caindo para os lados; topete e rabo
    topo=curva([(0,2.12,-1.0),(0,2.05,-.86),(0,1.84,-.68),(0,1.63,-.5),(0,1.54,-.33)],60)
    nuca=lambda p:(lambda v:pesa(np.stack([v[:,0]*0,p[1]+0*v[:,1]-.05,p[2]+0*v[:,2]-.03],-1),S))
    for cam,(N,comp,sai) in enumerate(((46,.5,.05),(46,.42,.075),(40,.3,.095))):
        for i in range(N):
            u=(i+R.random()*.9)/N;p=topo[min(59,int(u*59))]+R.normal(0,.006,3);lado=1 if (i%5) else -1;L=comp*(.75+.45*np.sin(u*3.1))*(.8+.35*R.random());o=sai*(.9+.3*R.random());cz=.05+.05*R.random()
            fita(CR,[p-A([lado*.008,.03,0]),p+A([lado*o*.55,.028,.012]),p+A([lado*(o+.05),-L*.3,.03+cz*.3]),p+A([lado*(o+.075+u*.04),-L*.65,.05+cz]),p+A([lado*(o+.06+u*.05),-L,.07+cz*1.5])],.052,(0,.35,1),(.62,.82,1.02)[cam]*(.85+.3*R.random()),nuca(p))
    for i in range(12): a=R.normal(0,.03);L=.22+.1*R.random();fita(CR,[(a*.4,2.13,-.99),(a,2.145,-1.08),(a*1.5,2.05,-1.19),(a*1.8,1.94,-1.245),(a*2,2.1-L,-1.27)],.03,(1,0,0),.8+.3*R.random(),lambda v:um(v,S,'cabeca'),7)
    for i in range(54):
        a=i*2.4;q=(R.random())**.5;e=.8+.3*R.random();cs,sn=np.cos(a)*q,np.sin(a)*q;fita(CR,[(cs*.02,1.42,.84),(cs*.04,1.43+.02*sn,.97),(cs*.09,1.16,1.1+sn*.06),(cs*.14,.82,1.14+sn*.1),(cs*.11,1.1-.78*e,1.12+sn*.08)],.06,(sn+.01,0,-cs),.7+.4*R.random(),lambda v:pesaR(v,S),10)
    # manta de guerra: casca por fora do corpo, com barra bordada e rasgos
    def casca(P,g,lo,hi,h,corf,osso=None,e0=.012,e1=.03):
        fc=lambda p:np.maximum(np.maximum(corpo2(p)-e1,-(corpo2(p)-e0)),g(p));v,n,t,ao=malha(fc,lo,hi,h);P.poe(v,n,t,corf(v,ao),pesa(v,S) if osso is None else um(v,S,osso));return v
    def corpo2(p): d,q=tronco(p);d=su(d,eli(q,(.17,1.17,-.5),(.095,.27,.13)),.05);d=su(d,cap(q,(.157,1.14,.6),(.18,.95,.55),.185,.16),.06);return d
    barra=lambda x:cl((x+.05)/.012)*cl((-.012-x)/.012)
    def gm(p): # manta sob a sela até a garupa
        y,z=p[...,1],p[...,2];on=.02*np.sin(z*26);return np.maximum(np.maximum(1.0+on-.13*cl((z-.25)/.4)-y,z-.86),-.3-z)
    casca(PA,gm,(-.42,.8,-.36),(.42,1.62,.92),.019,lambda v,ao:np.stack([(.75+.25*np.sin(v[:,2]*40+np.sin(v[:,1]*9)))*cl(ao+.15),barra(gm(v)),0*ao],-1),e0=.004,e1=.034)
    # sela esculpida
    def sela(p):
        w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);b=corpo2(p);d=np.maximum(np.maximum(b-.065,-(b-.026)),np.maximum(np.abs(p[...,2]+.02)-.235-.05*cl((p[...,1]-1.3)*4),1.3-p[...,1]));d=su(d,np.maximum(np.maximum(b-.05,-(b-.026)),eli(w,(.3,1.12,.0),(.2,.24,.17))),.02)
        d=su(d,cap(w,(0,1.66,-.25),(.12,1.52,-.23),.03,.035),.04);d=su(d,cap(p,(0,1.64,-.26),(0,1.73,-.3),.024,.03),.02);return su(d,cap(w,(0,1.655,.25),(.15,1.55,.2),.034,.03),.04)
    v,n,t,ao=malha(sela,(-.44,.84,-.36),(.44,1.8,.36),.0165);CO.poe(v,n,t,rgb(0x6a4226)*(cl(ao)**1.4*(.85+.2*np.sin(v[:,2]*31)*np.sin(v[:,1]*27)))[:,None],um(v,S,'peito'))
    def anel(P,cen,rx,ry,r,cor,osso,rot=0,a0=0,a1=2*np.pi,m=28,k=6,incl=0): a=np.linspace(a0,a1,m);x=np.cos(a)*rx;y=np.sin(a)*ry;v,n,t=tubo(A(cen)+np.stack([x,y*np.cos(incl),y*np.sin(incl)],-1),np.full(m,r),k);P.poe(v,n,t,cor,um(v,S,osso))
    # cilha, peitoral, loros e estribos
    def cinta(P,cor,g,lo,hi,e1=.036,osso=None,h=.014,e0=.004): casca(P,g,lo,hi,h,lambda v,ao:np.broadcast_to(cor,v.shape)*(.75+.35*ao)[:,None],osso,e0,e1)
    cc=rgb(0x3a2214);cinta(CO,cc,lambda p:np.abs(p[...,2]+.13)-.035,(-.4,.78,-.2),(.4,1.4,-.06))
    cinta(CO,cc,lambda p:np.maximum(np.abs(p[...,1]-1.2-(p[...,2]+.2)*-.28)-.03,p[...,2]+.2),(-.4,.95,-.98),(.4,1.55,-.18),h=.015,e1=.03)
    for s in (-1,1):
        v,n,t=tubo(curva([(s*.33,1.34,-.08),(s*.385,1.1,-.1),(s*.4,.92,-.12)],7),np.full(7,.014),6);CO.poe(v,n,t,cc,um(v,S,'peito'));a=np.linspace(0,2*np.pi,18);v,n,t=tubo(np.stack([s*.4+np.cos(a)*.062,.84+np.sin(a)*.075,-.12+0*a],-1),np.full(18,.0095),6);MT.poe(v,n,t,rgb(0x8a8c92),um(v,S,'peito'));v,n,t=tubo([(s*.4-.06,.772,-.12),(s*.4+.06,.772,-.12)],[.02,.02],8);MT.poe(v,n,t,rgb(0x6a6c72),um(v,S,'peito'))
        # alforje
        def alf(p,s=s): return su(np.maximum(np.max(np.abs((p-A([s*.4,1.17,.42]))/1)-A([.05,.11,.13]),-1),-9)-.02,eli(p,(s*.42,1.12,.42),(.075,.1,.13)),.03)
        v,n,t,ao=malha(alf,(s*.4-.13,.96,.22),(s*.4+.13,1.36,.62),.017);CO.poe(v,n,t,rgb(0x57361f)*cl(ao)[:,None],um(v,S,'quadril'));bola(MT,(s*.485,1.14,.42),.018,rgb(0xb08a4a),'quadril')
        # cabeçada e rédeas
        for a,b,c in (((s*.045,2.09,-1.07),(s*.108,1.97,-1.09),(s*.066,1.69,-1.35)),): v,n,t=tubo(curva([a,b,((s*.1),1.83,-1.22),c],14),np.full(14,.0075),5);CO.poe(v,n,t,cc,um(v,S,'cabeca'))
        a=np.linspace(0,2*np.pi,14);v,n,t=tubo(np.stack([s*.07+0*a,1.655+np.cos(a)*.025,-1.345+np.sin(a)*.025],-1),np.full(14,.006),5);MT.poe(v,n,t,rgb(0x9a9ca4),um(v,S,'cabeca'))
        P=curva([(s*.07,1.64,-1.33),(s*.14,1.55,-1.02),(s*.15,1.6,-.62),(s*.05,1.72,-.36)],20);v,n,t=tubo(P,np.full(20,.008),5);CO.poe(v,n,t,cc,pesa(v,S))
    def tira(P,g,lo,hi,cor,e=.012): v,n,t,ao=malha(lambda p:np.maximum(np.maximum(cab(p)-e,-(cab(p)+.004)),g(p)),lo,hi,.009);P.poe(v,n,t,np.broadcast_to(cor,v.shape)*(.7+.4*ao)[:,None],um(v,S,'cabeca'))
    ex=A([0,-.78,-.62]);ax=lambda p:(p-A([0,1.98,-1.14]))@ex
    tira(CO,lambda p:np.abs(ax(p)-.27)-.013,(-.14,1.55,-1.46),(.14,1.95,-1.1),cc);tira(CO,lambda p:np.abs(ax(p)+.02)-.012,(-.15,1.8,-1.4),(.15,2.12,-1.0),cc)
    # ── armadura: testeira, pescoceira em lâminas, peitoral e garupa
    AC,DO=rgb(0xa8acb6),rgb(0xc8983a);fer=lambda v,ao:np.broadcast_to(AC,v.shape)*((.55+.5*ao)*(.86+.14*np.sin(v[:,0]*37+v[:,1]*29)))[:,None]
    def gt(p): fr=(p-A([0,1.98,-1.14]))@A([0,.62,-.78]);return np.maximum(np.maximum(np.maximum(.035-fr+.0*p[...,0],ax(p)-.3),-.09-ax(p)),np.abs(p[...,0])-.075+cl(ax(p))*.09)
    v,n,t,ao=malha(lambda p:np.maximum(np.maximum(cab(p)-.022,-(cab(p)-.006)),gt(p)),(-.13,1.65,-1.5),(.13,2.12,-1.1),.0095);FE.poe(v,n,t,fer(v,ao),um(v,S,'cabeca'))
    e=lambda P,p,q,r,o,m=7,k=7:(lambda x:P.poe(*x,DO*(.8+.3*np.repeat(np.linspace(0,1,m),k))[:,None],um(x[0],S,o)))(tubo(np.linspace(p,q,m),np.linspace(r,.002,m),k))
    e(OU,(0,2.02,-1.2),(0,2.17,-1.36),.02,'cabeca');bola(OU,(0,1.99,-1.215),.03,DO,'cabeca')
    for i in range(5): # lâminas no pescoço
        u=.12+i*.185;c=curva([(0,1.32,-.52),(0,1.66,-.8),(0,1.95,-.98)],50)[int(u*49)];d=A([0,.72,-.42])/np.linalg.norm([.72,.42]);g=lambda p:np.maximum(np.abs((p-c)@d)-.052,(p-c)@A([0,-.5,-.86])-.05)
        casca(FE,g,tuple(c-.36),tuple(c+.36),.015,fer,'pesc1' if u<.62 else 'pesc2',.01,.032+.006*(i%2));casca(OU,lambda p:np.maximum(np.abs((p-c)@d+.052)-.007,(p-c)@A([0,-.5,-.86])-.05),tuple(c-.36),tuple(c+.36),.013,lambda v,ao:np.broadcast_to(DO,v.shape),'pesc1' if u<.62 else 'pesc2',.012,.045)
    gp=lambda p:np.maximum(np.maximum(p[...,2]+.42-.0*p[...,1],np.abs(p[...,1]-1.15)-.17+.12*cl(np.abs(p[...,0])*2)),-9);casca(FE,gp,(-.42,.9,-1.0),(.42,1.4,-.38),.017,fer,'peito',.03,.05);casca(OU,lambda p:np.maximum(gp(p),-(gp(p)+.016)),(-.42,.9,-1.0),(.42,1.4,-.38),.014,lambda v,ao:np.broadcast_to(DO,v.shape),'peito',.045,.058);bola(OU,(0,1.17,-.865),.055,DO,'peito',14,10)
    gg=lambda p:np.maximum(np.maximum(.5-p[...,2]-.0,1.18+.05*np.cos(p[...,2]*9)-p[...,1]),-9);casca(FE,gg,(-.44,1.1,.46),(.44,1.7,1.0),.018,fer,'quadril',.032,.05);casca(OU,lambda p:np.maximum(gg(p),-(gg(p)+.018)),(-.44,1.1,.46),(.44,1.7,1.0),.0145,lambda v,ao:np.broadcast_to(DO,v.shape),'quadril',.046,.058)
    # chifre em espiral
    L=np.linspace(0,1,44);P=A([0,2.03,-1.2])+L[:,None]*A([0,.4,-.36]);v,n,t=tubo(P,.03*(1-L)**.9*(1+.16*np.sin(L*60))+.0015,12);CH.poe(v,n,t,np.ones_like(v),um(v,S,'cabeca'))
    # equipamento de guerra: escudo redondo de um lado, duas lanças do outro, manta enrolada atrás
    MA,FR=rgb(0x6a4a2c),rgb(0x787c84);a=np.linspace(0,1,9)
    v,n,t=tubo([(.47+q*.06,1.24,.44) for q in (0,.02,.35,.5,.52)],[.001,.27,.27,.255,.001],30);rr=np.hypot(v[:,1]-1.24,v[:,2]-.44);tab=.72+.28*(np.sin(v[:,2]*70)>-.9);GU.poe(v,n,t,MA*(tab*(.8+.2*np.sin(v[:,1]*60+v[:,2]*9)))[:,None],um(v,S,'quadril'))
    an=np.linspace(0,2*np.pi,30);v,n,t=tubo(np.stack([0*an+.49,1.24+np.cos(an)*.27,.44+np.sin(an)*.27],-1),np.full(30,.017),7);GU.poe(v,n,t,FR,um(v,S,'quadril'));bola(GU,(.505,1.24,.44),.062,FR,'quadril',14,9)
    for i in range(8): q=i*.785;v,n,t=tubo([(.505,1.24+np.cos(q)*.07,.44+np.sin(q)*.07),(.505,1.24+np.cos(q)*.255,.44+np.sin(q)*.255)],[.013,.009],5);GU.poe(v,n,t,FR*.8,um(v,S,'quadril'));bola(GU,(.508,1.24+np.cos(q+.39)*.215,.44+np.sin(q+.39)*.215),.013,FR*1.2,'quadril',6,5)
    for k9 in (0,.07):
        A0,B0=A([-.46-k9*.3,.98+k9,-.62]),A([-.47-k9*.3,1.62+k9,1.35]);D=(B0-A0)/np.linalg.norm(B0-A0);v,n,t=tubo([A0,A0*.5+B0*.5,B0],[.016,.018,.015],8);GU.poe(v,n,t,MA*1.15,um(v,S,'quadril'));sd=np.cross(D,A([1,0,0]))
        for q in (0,1): e=np.cross(D,sd) if q else sd;V=A([B0+e*.012,B0+D*.12+e*.055,B0+D*.36,B0+D*.12-e*.055,B0-e*.012,B0+D*.12+np.cross(D,e)*.016,B0+D*.12-np.cross(D,e)*.016]);t9=A([[0,1,5],[1,2,5],[2,3,5],[3,4,5],[1,0,6],[2,1,6],[3,2,6],[4,3,6]]);GU.poe(V,lis(V,t9),t9,FR*1.3,um(V,S,'quadril')) if not q else None
        for q in (.0,.03,.06): v,n,t=tubo([B0-D*(.02+q),B0-D*(.035+q)],[.022,.022],8);GU.poe(v,n,t,rgb(0x7a1c18),um(v,S,'quadril'))
    v,n,t=tubo([(q,1.66,.36) for q in np.linspace(-.27,.27,12)],[.001]+[.075+.004*(-1)**i for i in range(10)]+[.001],14);GU.poe(v,n,t,rgb(0x5a5038)*(.8+.25*np.sin(np.arctan2(v[:,1]-1.66,v[:,2]-.36)*3+v[:,0]*4))[:,None],um(v,S,'quadril'))
    for q in (-.17,.17): v,n,t=tubo(np.stack([0*an+q,1.66+np.cos(an)*.08,.36+np.sin(an)*.08],-1),np.full(30,.009),5);GU.poe(v,n,t,rgb(0x2a1810),um(v,S,'quadril'))
    grava('cavalo',[PE,CR,PA,CO,FE,OU,MT,CH,GU],S,{'quadril':'peito','pesc1':'peito','pesc2':'pesc1','cabeca':'pesc2','rabo1':'quadril','rabo2':'rabo1',**{a+l:b+l if len(b)==2 else b for l in 'ED' for a,b in (('fc','peito'),('fb','fc'),('fp','fb'),('tc','quadril'),('tb','tc'),('tm','tb'),('tp','tm'))}})
def pesaR(v,S): # o rabo só obedece aos ossos do rabo
    nm=[s[0] for s in S];a,b=nm.index('rabo1'),nm.index('rabo2');k=cl((1.2-v[:,1])/.35);i=np.zeros((len(v),4),int);i[:,0]=a;i[:,1]=b;w=np.zeros((len(v),4));w[:,0]=1-k;w[:,1]=k;return i,w

# ── penas: r = claro/escuro, g = mistura com a segunda cor, b = ponta colorida
def pena(P,S,a,b,w,osso,cima,arco=.06,g=0.,pt=0.,lum=1.):
    a,b=A(a,float),A(b,float);d=b-a;l=np.linalg.norm(d);d/=l;s=np.cross(d,cima);s/=np.linalg.norm(s)+1e-9;up=np.cross(s,d);V=[];C=[]
    for u,k in zip((0,.18,.5,.8,.94,1),(.45,.9,1,.92,.6,.04)):
        c=a+d*l*u-up*arco*l*u*u;V+=[c-s*w*k,c+up*w*.2,c+s*w*k];C+=[(lum*(.62+.5*u)*m,g,pt*cl((u-.62)*4)) for m in (.72,1.2,.86)]
    V=A(V);t=[]
    for i in range(5):
        for j in range(2): o=i*3+j;t+=[[o,o+1,o+4],[o,o+4,o+3]]
    t=A(t);n=lis(V,t)
    if (n@up).sum()<0: t=t[:,::-1];n=-n
    P.poe(V,n,t,A(C),um(V,S,osso))
def asas(P,S,y,z,k,x0=.14,g0=.2,longa=1.): # k = tamanho; três ossos por lado, com três camadas de cobertura
    up=A([0,1.,0]);r=np.random.default_rng(2);ossos=[]
    B=lambda s,x,yy,zz:(s*(x0+x*k),y+yy*k,z+zz*k)
    for l,s in (('E',-1),('D',1)):
        for i in range(60):
            u=(i%30)/29;a=curva([B(s,0,0,0),B(s,.48,.1,-.08),B(s,1.02,.04,.03),B(s,1.42,0,.16)],60)[int(u*56)];h=i>29;a=a+A([0,(.045 if not h else .0)*k*(1-u*.5),-(.03 if not h else .062)*k*(1-u*.55)]);pena(P,S,a,a+A([s*.05*k,(.03 if not h else -.01)*k,(.15 if not h else .13)*k]),.036*k,'asa1'+l if u<.33 else 'asa2'+l if u<.7 else 'asa3'+l,up if not h else A([0,.6,-.8]),.05,.9,0,.8+r.random()*.35)
        pts=[B(s,0,0,0),B(s,.48,.1,-.08),B(s,1.02,.04,.03),B(s,1.42,0,.16)]
        v,n,t=tubo(curva(pts,16),np.linspace(.062,.018,16)*k,9);c=np.stack([.8+0*v[:,0],g0+0*v[:,0],0*v[:,0]],-1);P.poe(v,n,t,c,pesaA(v,s,x0,k,S,l))
        os=lambda u:'asa1'+l if u<.44 else 'asa2'+l
        q=curva(pts,60);em=lambda u:q[int(cl(u)*42)]
        for i in range(11): u=i/10;a=em(.94+u*.06)+A([s*u*.3*k,-.02*k*u,u*.1*k]);g=.14+u*1.16;L=(.86+.3*np.sin(u*3))*k*longa;pena(P,S,a,a+A([s*np.sin(g)*L,(-.03+u*.1)*k,np.cos(g)*L]),.075*k,'asa3'+l,up,.06,.25+.5*u,1)
        for i in range(14): u=i/13;a=em(u*.98);L=(.76+.1*np.sin(u*3.1))*k*longa;pena(P,S,a,a+A([s*(.02+u*.13)*k,-.07*k,L]),.068*k,os(u),up,.05,g0+.18*(i%2),1)
        for f0,L,w,gg in ((0,.5,.062,.45),(.5,.35,.054,.7),(1,.21,.048,1.)):
            for i in range(16): u=i/15;a=em(u)+A([0,.03*k,-.03*k]);pena(P,S,a,a+A([s*.03*k,-.03*k,L*k]),w*k,os(u),up,.05,gg*.9,.0,.85+r.random()*.3)
def pesaA(v,s,x0,k,S,l):
    nm=[q[0] for q in S];x=(v[:,0]*s-x0)/k;i=np.zeros((len(v),4),int);w=np.zeros((len(v),4));a=cl((x-.36)/.24);b=cl((x-.9)/.24);i[:,0],i[:,1],i[:,2]=(nm.index(f'asa{q}'+l) for q in (1,2,3));w[:,0]=1-a;w[:,1]=a*(1-b);w[:,2]=a*b;return i,w
def ossosA(S,y,z,k,x0): 
    for l,s in (('E',-1),('D',1)): B=lambda x,yy,zz:(s*(x0+x*k),y+yy*k,z+zz*k);S+=[('asa1'+l,B(0,0,0),B(.4,.08,-.06),.05),('asa2'+l,B(.48,.1,-.08),B(.95,.05,.02),.04),('asa3'+l,B(1.02,.04,.03),B(1.42,0,.16),.03)]
PAIA={**{f'asa2{l}':f'asa1{l}' for l in 'ED'},**{f'asa3{l}':f'asa2{l}' for l in 'ED'}}
def asacavalo(): # asas do cavalo alado, presas na espádua
    S=[('peito',(0,1.2,-.05),(0,1.25,-.5),.27)];ossosA(S,1.4,-.36,1.35,.2);P=Pv();asas(P,S,1.4,-.36,1.35,.2,.15,.92);P.v=[v*.7 for v in P.v];S=[(a,tuple(A(b)*.7),c,d) for a,b,c,d in S];grava('asacavalo',[P],S,{f'asa1{l}':'peito' for l in 'ED'}|PAIA)
def bolaS(P,c,r,cor,S,o,k=12,m=9):
    L=np.linspace(-1,1,m);v,n,t=tubo(np.stack([L*0+c[0],L*0+c[1],c[2]+L*r],-1),np.sqrt(np.maximum(1-L**2,0))*r+.0003,k);P.poe(v,n,t,cor,um(v,S,o))
def ponta(P,pts,r,S,o,cor,m=8,k=6): v,n,t=tubo(curva(pts,m),np.linspace(r,.001,m),k);P.poe(v,n,t,cor*np.repeat(np.linspace(.75,1.1,m),k)[:,None],um(v,S,o) if isinstance(o,str) else o(v))
def ave(): # grande ave dos elfos: peito largo, pescoço curto e forte, cabeça e bico de águia, crista e cauda comprida de fitas
    S=[('corpo',(0,1.0,.25),(0,1.06,-.2),.17),('pesc1',(0,1.13,-.3),(0,1.2,-.4),.13),('pesc2',(0,1.24,-.44),(0,1.33,-.5),.11),('cabeca',(0,1.42,-.54),(0,1.4,-.76),.12)];ossosA(S,1.13,-.12,1.0,.14)
    for l,s in (('E',-1),('D',1)): S+=[('perna'+l,(s*.1,.88,.1),(s*.11,.62,.06),.05)]
    S+=[('rabo',(0,1.0,.44),(0,.97,.9),.05),('rabo2',(0,.96,1.0),(0,.94,1.7),.05)];P,O,BI,CO=Pv(),Pv(),Pv(),Pv()
    def f(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,1.02,.08),(.18,.18,.44));d=su(d,eli(p,(0,1.07,-.2),(.185,.2,.23)),.08);c=curva([(0,1.1,-.24),(0,1.2,-.38),(0,1.31,-.47),(0,1.41,-.53)],7)
        for i in range(6): d=su(d,cap(p,c[i],c[i+1],.185-.012*i,.173-.012*i),.05)
        return su(d,cap(q,(.09,.93,.12),(.11,.72,.06),.085,.04),.05)
    lo,hi=(-.32,.6,-.75),(.32,1.75,.6);v,n,t,ao=malha(f,lo,hi,.024);P.poe(v,n,t,np.stack([.55*ao,.35+0*ao,0*ao],-1),pesa(v,S))
    fl=lambda p:A([0,-.3,.95]) if p[1]<1.19 else A([0,-.9,.45]) if p[2]>-.5 else A([0,-.95,-.05]);v,n,t,ao=malha(f,lo,hi,.032);ix=R.choice(len(v),min(1500,len(v)),replace=False)
    for i in ix: # plumagem do corpo, uma pena por cima da outra
        p,m=v[i],n[i];F=fl(p);F=F-m*(F@m);F/=np.linalg.norm(F)+1e-9;L=(.15 if p[1]<1.2 else .1)*(.8+.4*R.random());pt=cl((p[1]-1.1)/.22);pena1(P,p-m*.006,F,m,L,.03 if p[1]<1.2 else .022,S,float(cl(.25+.6*pt+R.normal(0,.12))),float((p[2]<-.3)*(R.random()<.05)),.75+.4*R.random())
    KH=1.62;HT=lambda q:(A(q,float)-A([0,1.64,-.66]))*KH+A([0,1.44,-.57])
    def fh(p): return KH*fh0((p-A([0,1.44,-.57]))/KH+A([0,1.64,-.66]))
    def fh0(p): q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,1.632,-.655),(.074,.068,.128));d=su(d,eli(p,(0,1.628,-.735),(.05,.045,.055)),.03);d=su(d,cap(q,(.024,1.654,-.785),(.076,1.681,-.665),.0145,.008),.012);d=su(d,eli(p,(0,1.615,-.61),(.08,.078,.11)),.03);return ss(d,eli(q,(.056,1.648,-.738),(.02,.015,.022)),.008)
    v,n,t,ao=malha(fh,(-.2,1.2,-.84),(.2,1.68,-.28),.017);v0=v;v=(v-A([0,1.44,-.57]))/KH+A([0,1.64,-.66]);P.poe(v0,n,t,np.stack([.95*ao,.9+0*ao,cl(1-np.abs(v[:,1]-1.655)/.02)*(v[:,2]>-.74)*.1],-1),um(v,S,'cabeca'))
    AM,CZ=rgb(0xd09a30),rgb(0x2a241e);b=curva([(0,1.634,-.735),(0,1.641,-.782),(0,1.638,-.828),(0,1.616,-.862),(0,1.562,-.868)],16);v,n,t=tubo(b,A([.036,.037,.0365,.0355,.034,.0325,.031,.0292,.0272,.025,.0222,.019,.0152,.0108,.006,.001]),12);v=v*A([.74,1,1]);AB=rgb(0xf0b428);BI.poe(HT(v),n,t,mix(mix(np.broadcast_to(AB,v.shape),rgb(0xd89a28),cl((-v[:,2]-.79)/.03)),CZ,np.maximum(cl((-v[:,2]-.845)/.02),cl((1.612-v[:,1])/.02)*(v[:,2]<-.8))),um(v,S,'cabeca'));v,n,t=tubo(curva([(0,1.612,-.73),(0,1.608,-.77),(0,1.607,-.805),(0,1.607,-.835)],8),A([.021,.021,.02,.0185,.016,.012,.007,.001]),9);v=v*A([.8,1,1]);BI.poe(HT(v),n,t,mix(np.broadcast_to(AB,v.shape),rgb(0xb07a20),cl((-v[:,2]-.78)/.04)),um(v,S,'cabeca'))
    for s,l in ((-1,'E'),(1,'D')):
        bolaS(BI,HT((s*.0505,1.645,-.74)),.0145*KH,(1.,.42,.02),S,'cabeca');bolaS(BI,HT((s*.0592,1.645,-.7475)),.0072*KH,(.01,.008,.006),S,'cabeca',7,6)
        BR9=rgb(0xff5a18)
        for d0,k in ((-.075,0),(0,-.05),(.075,0),(0,.12)): # dedos grossos com nós e garras compridas em gancho, ponta em brasa
            tr=k>.05;zd=1 if tr else -1;pt=[(s*.11,.72,.06),(s*.11+d0*.5,.62,.03 if not tr else .1),(s*.11+d0*.95,.575,-.06+k if not tr else .19),(s*.11+d0*1.2,.535,-.13+k if not tr else .25)]
            v,n,t9=tubo(curva(pt,12),A([.045,.044,.04,.034,.039,.034,.03,.036,.032,.029,.031,.024]),9);BI.poe(v,n,t9,AM*(.55+.35*np.sin(np.repeat(np.arange(12),9)*1.9)**2)[:,None],um(v,S,'perna'+l))
            e=A(pt[-1]);g9=[e+A([0,.012,-.03*zd*0]),e+A([d0*.2,.012,.075*zd]),e+A([d0*.3,-.05,.135*zd]),e+A([d0*.25,-.135,.125*zd]),e+A([d0*.15,-.19,.075*zd])];c=curva(g9,14);u9=np.linspace(0,1,14);v,n,t9=tubo(c,.034*(1-u9)**.75+.001,8);uu=np.repeat(u9,8);BI.poe(v,n,t9,mix(mix(np.broadcast_to(CZ*.35,v.shape),CZ,cl(1-uu*2)),BR9,cl((uu-.62)/.38)**1.5),um(v,S,'perna'+l))
    for i in range(11): u=(i-5)/5;a=HT([u*.035,1.692-.02*abs(u),-.67+abs(u)*.05]);b=a+A([u*.17,.2-.14*abs(u),.34-.05*abs(u)]);pena(P,S,a,b,.04,'cabeca',A([0,.6,-.8]),-.3,.9,1)
    for i in range(26): # colar de plumas onde a cabeça encontra o pescoço
        a9=i*.2417;a=A([.125*np.sin(a9),1.36+.05*np.cos(a9*2),-.5-.115*np.cos(a9)]);b=a+A([.075*np.sin(a9),-.17,-.05*np.cos(a9)+.05]);pena(P,S,a,b,.036,'pesc2',A([np.sin(a9),.2,-np.cos(a9)]),.1,.75,.9)
    asas(P,S,1.13,-.12,1.0,.14,.2,1.08)
    for i in range(9): u=i/8*2-1;pena(P,S,(u*.07,1.0,.44),(u*.42,.93,1.06-abs(u)*.1),.085,'rabo',A([0,1.,0]),.05,.4,1)
    for u in (-1,-.45,0,.45,1): # fitas compridas da cauda, com olho na ponta
        w9=np.linspace(0,1,14);L=1.55-.3*abs(u);c=np.stack([u*(.05+.34*w9**1.3),1.01-.1*np.sin(w9*3.1)+.02*w9,.46+L*w9],-1);W=np.where(w9<.78,.026,.026+.075*np.sin((w9-.78)/.22*np.pi)*.95)+.002;V=np.concatenate([np.stack([c-A([1,0,0])*W[:,None],c+A([0,.012,0]),c+A([1,0,0])*W[:,None]],1)]).reshape(-1,3);t=[]
        for i in range(13):
            for j in range(2): o=i*3+j;t+=[[o,o+3,o+1],[o+1,o+3,o+4]]
        t=A(t);n=lis(V,t);n=np.where(n[:,1:2]<0,-n,n);uu=np.repeat(w9,3);k=cl((uu-.44)/.3);nm=[q[0] for q in S];iw=np.zeros((len(V),4),int);iw[:,0]=nm.index('rabo');iw[:,1]=nm.index('rabo2');ww=np.zeros((len(V),4));ww[:,0]=1-k;ww[:,1]=k;P.poe(V,n,t,np.stack([.8+.3*uu,.5+.3*uu,cl((uu-.8)*8)],-1),(iw,ww))
    # sela leve de couro com cilha e guia no pescoço
    cp=lambda p:np.minimum(eli(p,(0,1.02,.08),(.18,.18,.44)),eli(p,(0,1.07,-.2),(.185,.2,.23)))
    def sl(p): b=cp(p);d=np.maximum(np.maximum(b-.05,-(b-.015)),np.maximum(np.abs(p[...,2]-.06)-.17,1.08-p[...,1]));d=su(d,cap(p,(0,1.26,-.1),(0,1.33,-.13),.025,.02),.03);return su(d,cap(np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1),(0,1.27,.22),(.08,1.22,.2),.025,.022),.03)
    v,n,t,ao=malha(sl,(-.3,1.0,-.2),(.3,1.4,.3),.014);CO.poe(v,n,t,rgb(0x6a4226)*(cl(ao)**1.3)[:,None],um(v,S,'corpo'));v,n,t,ao=malha(lambda p:np.maximum(np.maximum(cp(p)-.034,-(cp(p)-.01)),np.abs(p[...,2]-.04)-.022),(-.3,.75,-.05),(.3,1.35,.15),.014);CO.poe(v,n,t,rgb(0x3a2214)*ao[:,None],um(v,S,'corpo'))
    bolaS(O,(0,1.0,.1),.01,(1,.5,.1),S,'corpo',6,4)
    P.alvo=None;CO.alvo=2600;grava('ave',[P,O,BI,CO],S,{'pesc1':'corpo','pesc2':'pesc1','cabeca':'pesc2','rabo':'corpo','rabo2':'rabo',**{q+l:'corpo' for l in 'ED' for q in ('asa1','perna')}}|PAIA)
def pena1(P,p,F,m,L,w,S,g,pt,lum):
    s=np.cross(F,m);V=A([p-s*w*.6,p+m*w*.3,p+s*w*.6,p+F*L*.6-s*w+m*.018,p+F*L*.6+m*(.018+w*.35),p+F*L*.6+s*w+m*.018,p+F*L+m*.012]);t=A([[0,1,4],[0,4,3],[1,2,5],[1,5,4],[3,4,6],[4,5,6]]);n=np.broadcast_to(m,V.shape)+0;n[[0,3]]-=s*.35;n[[2,5]]+=s*.35;n/=np.linalg.norm(n,axis=1,keepdims=True);k=lis(V,t)
    if (k@m).sum()<0: t=t[:,::-1]
    P.poe(V,n,t,A([(lum*q,g,pt*(j>2)) for j,q in enumerate((.5,.62,.5,.9,1.15,.9,1.2))]),pesaC(V*0+p,S))
def pesaC(v,S): k=[s for s in S if s[0][:3]!='asa'];i,w=pesa(v,k);nm=[s[0] for s in S];mp=A([nm.index(s[0]) for s in k]);return mp[i],w

def dragao(): # dragão morto-vivo: esqueleto inteiro, couro seco rasgado, asas furadas. Grupos: osso, couro, asa, luz, sela, ferro
    S=[('corpo',(0,1.06,.3),(0,1.12,-.25),.2),('pesc1',(0,1.2,-.42),(0,1.42,-.66),.1),('pesc2',(0,1.46,-.7),(0,1.7,-.86),.08),('cabeca',(0,1.76,-.92),(0,1.68,-1.4),.09),('boca',(0,1.64,-.98),(0,1.56,-1.36),.05)]
    for l,s in (('E',-1),('D',1)): S+=[('asa1'+l,(s*.16,1.2,-.2),(s*.55,1.42,-.05),.05),('asa2'+l,(s*.6,1.45,-.04),(s*1.1,1.52,-.3),.045),('asa3'+l,(s*1.15,1.52,-.32),(s*2.0,1.4,.2),.03),('perna'+l,(s*.16,.98,.36),(s*.2,.7,.5),.06),('mao'+l,(s*.16,1.0,-.22),(s*.17,.76,-.2),.05)]
    S+=[('rabo1',(0,1.05,.55),(0,1.0,.95),.07),('rabo2',(0,1.0,1.02),(0,1.0,1.45),.05),('rabo3',(0,1.0,1.5),(0,1.06,2.05),.035)];OS9,PL,AS,LZ,CO,FE=[Pv() for _ in range(6)];OS9.alvo,PL.alvo=24000,30000
    OC,OE,MO=rgb(0xcfc09a),rgb(0x5a4830),rgb(0x4a5a30)
    def oss(v,ao,k=1): m=np.sin(v[:,0]*31+np.sin(v[:,1]*17)*2)*np.sin(v[:,2]*23+v[:,1]*9)*.5+.5;return mix(mix(np.broadcast_to(OC,v.shape),OE,cl(m*.7+(1-ao)*.8)),MO,cl((m-.75)*2)*.5)*(cl(ao+.1)*k)[:,None]
    def nT(v,s=''): return pesaC(v,S) # sem osso de asa
    esp=curva([(0,1.5,-.72) if 0 else (0,1.74,-.9),(0,1.62,-.84),(0,1.44,-.68),(0,1.28,-.5),(0,1.2,-.25),(0,1.2,.05),(0,1.14,.38),(0,1.06,.7),(0,1.0,1.05),(0,1.0,1.5),(0,1.06,2.08)],120);L=np.linspace(0,1,120);grossa=.03+.045*np.exp(-((L-.42)/.2)**2)+.0*L;grossa*=1-.72*cl((L-.6)/.4)
    n9=np.abs(np.sin(L*np.pi*46));v,n,t=tubo(curva([tuple(e) for e in esp[::3]],240),np.interp(np.linspace(0,1,240),L,grossa)*(.55+.62*np.abs(np.sin(np.linspace(0,1,240)*np.pi*46))),9);OS9.poe(v,n,t,oss(v,np.repeat(.4+.6*np.abs(np.sin(np.linspace(0,1,240)*np.pi*46)),9)),nT(v))
    for i in range(46): # espinhos e abas de cada vértebra
        u=(i+.5)/46;j=int(u*119);p=esp[j];d=esp[min(j+1,119)]-esp[max(j-1,0)];d/=np.linalg.norm(d);up=np.cross(d,A([1.,0,0]));up=-up if up[1]<0 else up;g=grossa[j];h=(.1+.12*np.exp(-((u-.3)/.22)**2))*(1-.6*cl((u-.55)/.45));h*=.35 if .36<u<.5 else 1
        ponta(OS9,[p+up*g*.6,p+up*(g+h*.5)+d*h*.25,p+up*(g+h)+d*h*.7],g*.42+.008,S,nT,OC*.95,7,6)
        for s in (-1,1): ponta(OS9,[p,p+A([s*(g+.02),0,0]),p+A([s*(g*2.1+.02),-.01,0])+d*.03],g*.34+.004,S,nT,OC*.75,5,5)
    for i in range(10): # costelas
        u=i/9;z=-.3+u*.66;y=np.interp(z,[-.5,-.25,.05,.38],[1.28,1.2,1.2,1.14]);w=.25*np.sin(.6+u*1.9)+.03;h=.42*np.sin(.75+u*1.7)
        for s in (-1,1):
            P=curva([(s*.02,y,z),(s*w*.8,y+.03,z+.02),(s*w*1.08,y-h*.42,z-.02),(s*w*.72,y-h*.85,z-.07),(s*w*(.16 if i<7 else .5),y-h*(1.02 if i<7 else .95),z-.11)],16);rr=np.interp(np.linspace(0,1,16),[0,.2,.7,1],[.024,.027,.021,.011]);v,n,t=tubo(P,rr,7);OS9.poe(v,n,t,oss(v,.85+0*v[:,0]),um(v,S,'corpo'))
    v,n,t=tubo(curva([(0,.86,-.42),(0,.8,-.25),(0,.79,.0),(0,.84,.18)],12),A([.02,.04,.045,.045,.043,.042,.04,.036,.032,.026,.018,.004]),8);OS9.poe(v,n,t,oss(v,.8+0*v[:,0]),um(v,S,'corpo'))
    def quad(p): q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);b=su(eli(q,(.1,1.12,.42),(.05,.12,.15)),cap(q,(0,1.12,.4),(.15,1.0,.37),.035,.05),.04);b=ss(b,eli(q,(.14,1.12,.42),(.04,.06,.075)),.02);e=su(eli(q,(.15,1.18,-.22),(.03,.13,.1)),cap(q,(.02,.92,-.4),(.16,1.2,-.26),.018,.024),.03);return np.minimum(b,e) # bacia, espáduas e clavícula
    v,n,t,ao=malha(quad,(-.3,.8,-.5),(.3,1.4,.65),.016);OS9.poe(v,n,t,oss(v,ao),um(v,S,'corpo'))
    # crânio
    def cr(p):
        w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,1.77,-.97),(.115,.09,.15));d=su(d,cap(p*A([1.1,1,1]),(0,1.745,-1.08),(0,1.68,-1.4),.078,.05),.04);d=su(d,eli(w,(.035,1.695,-1.41),(.04,.034,.05)),.02);d=su(d,cap(w,(.04,1.84,-1.1),(.115,1.845,-.95),.026,.034),.02);d=su(d,cap(w,(.115,1.73,-.98),(.09,1.68,-1.12),.022,.02),.02);d=su(d,cap(w,(.11,1.8,-.92),(.13,1.66,-.92),.03,.018),.02)
        d=su(d,cap(p,(0,1.8,-1.12),(0,1.74,-1.36),.014,.018),.015);d=ss(d,eli(w,(.088,1.785,-1.045),(.045,.036,.055)),.012);d=ss(d,eli(w,(.03,1.715,-1.42),(.016,.02,.03)),.008);d=ss(d,eli(w,(.105,1.745,-.93),(.035,.03,.045)),.012);d=ss(d,cap(w,(.075,1.72,-1.16),(.052,1.7,-1.3),.012,.009),.012);return ss(d,eli(p,(0,1.63,-1.12),(.06,.05,.24)),.02)
    v,n,t,ao=malha(cr,(-.2,1.55,-1.5),(.2,1.93,-.76),.0115);OS9.poe(v,n,t,oss(v,ao,1.12),um(v,S,'cabeca'))
    def jw(p): w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=cap(w,(.108,1.65,-.94),(.07,1.585,-1.12),.03,.024);d=su(d,cap(w,(.07,1.585,-1.12),(.03,1.575,-1.36),.024,.022),.02);return su(d,eli(p,(0,1.572,-1.36),(.042,.024,.04)),.02)
    v,n,t,ao=malha(jw,(-.16,1.5,-1.44),(.16,1.72,-.88),.012);OS9.poe(v,n,t,oss(v,ao,1.05),um(v,S,'boca'))
    ru9=lambda p,l:np.sin(p[...,0]*(33+l)+l)*np.sin(p[...,1]*29+p[...,2]*13)+.7*np.sin(p[...,2]*31+np.sin(p[...,1]*23+l)*1.5)+.4*np.sin(p[...,0]*61+p[...,2]*53+p[...,1]*47)
    def ro(p):
        w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=cr(p)-.011;d=su(d,cap(w,(.075,1.735,-1.0),(.06,1.72,-1.16),.052,.036),.03);d=su(d,cap(p*A([1,1,1]),(0,1.765,-1.1),(0,1.715,-1.4),.05,.042),.02)
        d=su(d,cap(w,(.045,1.862,-1.13),(.128,1.872,-.96),.026,.036),.014);d=su(d,eli(w,(.036,1.732,-1.425),(.034,.03,.04)),.014);d=ss(d,cap(w,(.04,1.735,-1.455),(.05,1.745,-1.42),.013,.01),.006) # sobrancelha e narina com borda
        for i in range(5): d=su(d,cap(p,(-.035+.004*i,1.782-i*.012,-1.16-i*.05),(.035-.004*i,1.782-i*.012,-1.16-i*.05),.012,.012),.008) # rugas do focinho
        d=ss(d,eli(w,(.098,1.79,-1.05),(.034,.024,.042)),.008);return d
    def pr(p): d=ro(p);lin=1.683+.012*np.sin(p[...,2]*37)-.02*cl((-1.33-p[...,2])/.1);return np.maximum(np.maximum(d,-(d+.012)),np.maximum(lin-p[...,1],(ru9(p,1)-1.15)*.02+np.where(p[...,0]>0,(ru9(p,4)-.55)*.02*0+.0,0)-.0*p[...,0]-.004))
    v,n,t,ao=malha(pr,(-.24,1.6,-1.52),(.24,1.98,-.74),.0088);PL.poe(v,n,t,np.ones_like(v)*(cl(ao)**1.2)[:,None],um(v,S,'cabeca'))
    def qj(p): w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=jw(p)-.012;d=su(d,cap(w,(.1,1.66,-.93),(.06,1.57,-1.15),.034,.022),.02);d=su(d,eli(p,(0,1.565,-1.2),(.055,.02,.17)),.02);return np.maximum(np.maximum(d,-(d+.011)),np.maximum(p[...,1]-1.6+.35*(p[...,2]+1.15)*0-.06*cl((p[...,2]+1.02)*8),(ru9(p,2)-1.1)*.02))
    v,n,t,ao=malha(qj,(-.18,1.48,-1.46),(.18,1.74,-.86),.0092);PL.poe(v,n,t,np.ones_like(v)*(cl(ao)**1.2)[:,None],um(v,S,'boca'))
    GE=rgb(0x5a1c1c)
    for s in (-1,1):
        for (y,o,k) in ((1.671,'cabeca',1),(1.594,'boca',.92)): c=curva([(s*.076*k,y,-1.1),(s*.06*k,y-.004,-1.24),(s*.044*k,y-.006,-1.37),(s*.012,y-.006,-1.435)],16);v,n,t=tubo(c,.0135+.003*np.sin(np.arange(16)*2.2),7);PL.poe(v,n,t,(3.,.5,.4),um(v,S,o)) if 0 else FE.poe(v,n,t,GE*(.7+.4*np.repeat(np.abs(np.sin(np.arange(16)*2.2)),7))[:,None],um(v,S,o))
        for fil,(N9,dx,k0) in enumerate(((13,1.,1.),(9,.72,.6))): # duas fileiras em cima e embaixo, com presas grandes na frente
            for i in range(N9):
                u=(i+.5*(fil))/(N9-1+fil*.5);c=curva([(s*.077,1.668,-1.1),(s*.061,1.664,-1.24),(s*.046,1.662,-1.36),(s*.014,1.66,-1.44)],50)[int(cl(u)*49)]*A([dx if fil else 1,1,1]);g=k0*(1.75 if (i in (9,5) and not fil) else 1+.25*np.sin(i*2.1));L9=.05*g;ponta(OS9,[c+A([0,.008,0]),c+A([s*.006*g,-L9*.5,-.003]),c+A([s*.002,-L9,.012*g])],.0092*g**.6,S,'cabeca',rgb(0xe6d8ac),7,7)
                c=curva([(s*.07,1.598,-1.11),(s*.055,1.596,-1.24),(s*.041,1.594,-1.35),(s*.012,1.592,-1.41)],50)[int(cl(u+.03)*49)]*A([dx if fil else 1,1,1]);g=k0*(1.6 if (i in (11,7) and not fil) else .9+.2*np.sin(i*1.7+1));L9=.043*g;ponta(OS9,[c-A([0,.006,0]),c+A([s*.006*g,L9*.5,-.004]),c+A([0,L9,.008*g])],.0085*g**.6,S,'boca',rgb(0xe0d2a4),7,7)
        # orelha em leque: quatro espinhos com couro entre eles
        b0=A([s*.118,1.8,-.9]);tp=[b0+A([s*x,y,z]) for x,y,z in ((.1,.19,.1),(.17,.12,.17),(.19,.02,.2),(.14,-.08,.17))];cs=[curva([b0+A([0,.02-.02*k,0]),b0+(e-b0)*.55+A([s*.02,.012,-.01]),e],10) for k,e in enumerate(tp)]
        for c in cs: v,n,t=tubo(c,np.linspace(.011,.002,10),6);OS9.poe(v,n,t,oss(v,.9+0*v[:,0]),um(v,S,'cabeca'))
        for k in range(3):
            V=[];M=7
            for a in range(10):
                for e in range(M): u=e/(M-1);f=1-.22*4*u*(1-u)*(a/9);c1=cs[k][0]+(cs[k][a]-cs[k][0])*f;c2=cs[k+1][0]+(cs[k+1][a]-cs[k+1][0])*f;V.append(c1*(1-u)+c2*u)
            V=A(V);t=[]
            for a in range(9):
                for e in range(M-1): o=a*M+e;t+=[[o,o+1,o+M],[o+1,o+M+1,o+M]]
            t=A(t);n=lis(V,t);k9=np.repeat(np.arange(10)/9,M);AS.poe(V,n,t,np.stack([.5+.4*np.sin(V[:,2]*60)*.3,k9**2*.8,0*k9],-1),um(V,S,'cabeca'))
        for i in range(0): u=i/8;a=A([s*(.075-.035*u),1.665-.012*np.sin(u*3),-1.14-.28*u]);L9=.05+.035*(i in (6,2));ponta(OS9,[a,a+A([0,-L9*.6,-.004]),a+A([0,-L9,.008])],.0115,S,'cabeca',rgb(0xe8dcb8),6,6)
        P=curva([(s*.07,1.84,-.92),(s*.13,1.93,-.78),(s*.17,1.95,-.58),(s*.15,1.99,-.38),(s*.11,2.1,-.24)],22);v,n,t=tubo(P,.04*(1-np.linspace(0,1,22)**1.6)*(1+.12*np.sin(np.linspace(0,60,22)))+.002,9);OS9.poe(v,n,t,mix(np.broadcast_to(rgb(0x3a3024),v.shape),rgb(0xb8a888),np.repeat(np.linspace(0,1,22),9)),um(v,S,'cabeca'))
        for a,b,c in (((s*.115,1.78,-.88),(s*.19,1.79,-.78),(s*.22,1.82,-.66)),((s*.115,1.7,-.92),(s*.17,1.67,-.84),(s*.19,1.66,-.74))): ponta(OS9,[a,b,c],.022,S,'cabeca',rgb(0x9a8a6a),8,7)
        bolaS(LZ,(s*.082,1.782,-1.05),.021,(1,1,1),S,'cabeca')
    c=curva([(0,1.6,-1.0),(0,1.612,-1.15),(0,1.602,-1.3),(0,1.63,-1.42)],12);v,n,t=tubo(c,A([.03,.031,.031,.03,.028,.026,.023,.02,.016,.012,.008,.002]),9);v[:,1]=(v[:,1]-np.repeat(c[:,1],9))*.45+np.repeat(c[:,1],9);FE.poe(v,n,t,rgb(0x4a2024),um(v,S,'boca'))
    # asas: ossos compridos, dedos e pano de couro rasgado
    for l,s in (('E',-1),('D',1)):
        om,co,pu=A([s*.16,1.2,-.2]),A([s*.58,1.45,-.02]),A([s*1.13,1.53,-.31]);nm=[q[0] for q in S]
        for a,b,r0,o in ((om,co,.042,'asa1'+l),(co,pu,.036,'asa2'+l)): L=np.linspace(0,1,12);v,n,t=tubo(a+(b-a)*L[:,None],r0*(.62+.55*np.abs(L*2-1)**3),8);OS9.poe(v,n,t,oss(v,.9+0*v[:,0]),um(v,S,o))
        ponta(OS9,[pu,pu+A([s*.03,.09,-.08]),pu+A([s*.06,.08,-.2])],.028,S,'asa3'+l,rgb(0x9a8a6a))
        pt=[A([s*2.2,1.46,-.12]),A([s*2.08,1.4,.42]),A([s*1.72,1.34,.82]),A([s*1.2,1.28,1.02])];ded=[]
        for e in pt:
            m=pu+(e-pu)*.45+A([0,.1,-.05]);c=curva([pu,m,pu+(e-pu)*.78+A([0,.055,0]),e],20);ded.append(c);L=np.linspace(0,1,20);v,n,t=tubo(c,(.021-.015*L)*(1+.7*np.exp(-((L-.45)/.05)**2)),6);OS9.poe(v,n,t,oss(v,.9+0*v[:,0]),um(v,S,'asa3'+l))
        def pano9(c1,c2,oa,ob,sem,arco): # entre dois ossos, da raiz à ponta, com barra comida e furos
            N,M=22,12;V=[];fr=[]
            for i in range(N):
                for j in range(M):
                    k=j/(M-1);u=i/(N-1);p=c1[min(int(u*(len(c1)-1)),len(c1)-1)]*(1-k)+c2[min(int(u*(len(c2)-1)),len(c2)-1)]*k;x=u*(len(c1)-1);q0=int(min(x,len(c1)-2));f=x-q0;p=(c1[q0]*(1-f)+c1[q0+1]*f)*(1-k)+(c2[q0]*(1-f)+c2[q0+1]*f)*k;V.append(p-A([0,.1*np.sin(np.pi*k)*u,0]));fr.append(u*(1+arco*4*k*(1-k)))
            V=A(V);fr=A(fr);t=[]
            ru=np.sin(V[:,0]*23+sem)*np.sin(V[:,2]*19+sem*2)+.6*np.sin(V[:,0]*47+V[:,2]*41+sem)
            for i in range(N-1):
                for j in range(M-1):
                    for tr in ((0,1,M),(1,M+1,M)):
                        q=[i*M+j+z for z in tr]
                        if fr[q].mean()+.11*ru[q].mean()>1.0 or (ru[q].mean()>1.2 and .3<fr[q].mean()): continue
                        t.append(q)
            t=A(t);n=lis(V,t);n=np.where(n[:,1:2]<0,-n,n);sj=np.abs(np.sin(V[:,0]*9+np.sin(V[:,2]*7)*2));c=np.stack([.35+.5*sj,cl((fr-.55)/.45)**1.5,0*fr],-1);kk=np.tile(np.linspace(0,1,M),N);iw=np.zeros((len(V),4),int);iw[:,0]=nm.index(oa);iw[:,1]=nm.index(ob);w=np.zeros((len(V),4));w[:,0]=1-kk;w[:,1]=kk;AS.poe(V,n,t,c,(iw,w))
        for i in range(3): pano9(ded[i],ded[i+1],'asa3'+l,'asa3'+l,i*2.3+1,-.2)
        c3=curva([co,co+A([s*.1,-.06,.45]),A([s*.72,1.22,1.0])],20);c4=curva([om,A([s*.14,1.17,.15]),A([s*.16,1.12,.62])],20);ln=lambda a,b:a+(b-a)*np.linspace(0,1,20)[:,None]
        pano9(ded[3],c3,'asa3'+l,'asa2'+l,5.1,-.22);pano9(c3,c4,'asa2'+l,'asa1'+l,7.7,-.2);v,n,t=tubo(c3,np.linspace(.014,.003,20),5);OS9.poe(v,n,t,oss(v,.8+0*v[:,0]),um(v,S,'asa2'+l))
        # pernas e mãos de osso, recolhidas
        for a,b,c,o,r0 in ((A([s*.16,1.02,.38]),A([s*.23,.8,.24]),A([s*.21,.68,.55]),'perna'+l,.036),(A([s*.16,1.06,-.24]),A([s*.21,.88,-.1]),A([s*.2,.78,-.32]),'mao'+l,.028)):
            for p,q in ((a,b),(b,c)): L=np.linspace(0,1,9);v,n,t=tubo(p+(q-p)*L[:,None],r0*(.6+.55*np.abs(L*2-1)**3),7);OS9.poe(v,n,t,oss(v,.9+0*v[:,0]),um(v,S,o))
            for d in (-.05,-.017,.017,.05): ponta(OS9,[c,c+A([d,-.05,-.05 if o[0]=='m' else .06]),c+A([d*1.5,-.13,-.06 if o[0]=='m' else .08])],.015,S,o,rgb(0x8a7a5a))
    # couro seco que sobrou, com rombos por onde se vê o osso
    def cou(p):
        w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);b=eli(p,(0,1.02,-.02),(.297,.27,.48));b=su(b,eli(p,(0,1.08,.38),(.19,.18,.28)),.08);b=su(b,cap(w,(.1,1.2,-.24),(.2,1.1,-.12),.09,.07),.05);b=su(b,cap(w,(.08,1.13,.42),(.2,.98,.36),.09,.06),.05)
        c=esp[8:46:5]
        for i in range(len(c)-1): b=su(b,cap(p,c[i]-A([0,.03,0]),c[i+1]-A([0,.03,0]),.074+.011*i,.085+.011*i),.04)
        c=esp[74:112:6]
        for i in range(len(c)-1): b=su(b,cap(p,c[i]-A([0,.015,0]),c[i+1]-A([0,.015,0]),.1-.0135*i,.087-.0135*i),.03)
        ru=np.sin(p[...,0]*13+1)*np.sin(p[...,1]*15+p[...,2]*7)+.7*np.sin(p[...,2]*17+np.sin(p[...,1]*11)*1.5)+.35*np.sin(p[...,0]*31+p[...,2]*37+p[...,1]*29);return np.maximum(np.maximum(b,-(b+.013)),(ru-1.02-.5*cl((p[...,1]-1.24)*4))*.05)
    v,n,t,ao=malha(cou,(-.36,.7,-.95),(.36,1.75,1.95),.016);PL.poe(v,n,t,np.ones_like(v)*(cl(ao)**1.1)[:,None],pesaC(v,S))
    # braços das asas, pernas e mãos com músculo seco
    for l,s in (('E',-1),('D',1)):
        for a,b,r0,o in (((s*.16,1.2,-.2),(s*.58,1.45,-.02),.062,'asa1'+l),((s*.58,1.45,-.02),(s*1.13,1.53,-.31),.05,'asa2'+l),((s*.16,1.02,.38),(s*.23,.8,.24),.062,'perna'+l),((s*.23,.8,.24),(s*.21,.68,.55),.043,'perna'+l),((s*.16,1.06,-.24),(s*.21,.88,-.1),.05,'mao'+l),((s*.21,.88,-.1),(s*.2,.78,-.32),.036,'mao'+l)):
            a,b=A(a),A(b);f9=lambda p:(lambda d:np.maximum(np.maximum(d,-(d+.012)),(np.sin(p[...,0]*27+s)*np.sin(p[...,1]*31+p[...,2]*17)+.6*np.sin(p[...,2]*37+p[...,0]*19)-.75)*.03))(su(cap(p,a,b,r0,r0*.62),eli(p,a*.72+b*.28,A([r0*1.25]*3)),.03))
            lo,hi=np.minimum(a,b)-.11,np.maximum(a,b)+.11;v,n,t,ao=malha(f9,tuple(lo),tuple(hi),.013)
            if len(v): PL.poe(v,n,t,np.ones_like(v)*(cl(ao)**1.1)[:,None],um(v,S,o))
    # cauda: lâmina de couro na ponta e espinhos dos lados
    e0=esp[-1];bd=[(e0+A([0,.0,-.12]),e0+A([s*.02,.0,-.1]),e0+A([s*.24,.02,.12]),e0+A([s*.13,.03,.3]),e0+A([0,.05,.52])) for s in (-1,1)]
    for s,pts in zip((-1,1),bd):
        c=curva(pts[1:],14);v,n,t=tubo(c,np.linspace(.013,.004,14),6);OS9.poe(v,n,t,oss(v,.9+0*v[:,0]),um(v,S,'rabo3'));m=np.linspace(0,1,14)[:,None]*A([0,.05,.62])+e0+A([0,0,-.1]);V=np.stack([c,c*.5+m*.5+A([0,.012,0]),m],1).reshape(-1,3);t=[]
        for i in range(13):
            for k in range(2): o=i*3+k;t+=[[o,o+1,o+3],[o+1,o+4,o+3]]
        t=A(t);n=lis(V,t);n=np.where(n[:,1:2]<0,-n,n);AS.poe(V,n,t,np.stack([.6+0*V[:,0],np.tile([.8,.3,0.],14),0*V[:,0]],-1),um(V,S,'rabo3'))
    for i in range(9): u=.72+i*.03;j=int(u*119);p=esp[j];[ponta(OS9,[p,p+A([s*.07,.01,.03]),p+A([s*(.17-.008*i),.02,.1])],.017,S,pesaC if 0 else (lambda v:pesaC(v,S)),rgb(0xb8a880),7,6) for s in (-1,1)]
    # chama da alma dentro das costelas
    v,n,t,ao=malha(lambda p:su(eli(p,(0,1.0,-.08),(.13,.14,.24)),eli(p,(0,1.04,.16),(.08,.09,.16)),.08),(-.2,.8,-.4),(.2,1.25,.4),.03);LZ.poe(v,n,t,np.broadcast_to(A([.55,.55,.55]),v.shape),um(v,S,'corpo'))
    # sela de osso e couro com correntes
    def sl(p): b=eli(p,(0,1.04,.0),(.3,.27,.48));w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=np.maximum(np.maximum(b-.045,-(b-.012)),np.maximum(np.abs(p[...,2]-.03)-.19,1.1-p[...,1]));d=su(d,cap(p,(0,1.32,-.14),(0,1.43,-.2),.032,.026),.03);return su(d,cap(w,(0,1.38,.23),(.12,1.29,.2),.032,.028),.03)
    v,n,t,ao=malha(sl,(-.38,1.0,-.3),(.38,1.5,.34),.015);CO.poe(v,n,t,rgb(0x3a241a)*(cl(ao)**1.2)[:,None],um(v,S,'corpo'));CO.alvo=3000
    for z in (-.1,.14): a=np.linspace(-.35,np.pi+.35,26)+np.pi;v,n,t=tubo(np.stack([np.cos(a)*.31,1.06+np.sin(a)*.29,z+0*a],-1),.013*(1+.5*np.abs(np.sin(np.arange(26)*1.57))),6);FE.poe(v,n,t,rgb(0x6a6c74),um(v,S,'corpo'))
    grava('dragao',[OS9,PL,AS,LZ,CO,FE],S,{'pesc1':'corpo','pesc2':'pesc1','cabeca':'pesc2','boca':'cabeca','rabo1':'corpo','rabo2':'rabo1','rabo3':'rabo2',**{q+l:'corpo' for l in 'ED' for q in ('asa1','perna','mao')}}|PAIA)

def cervo(nome,som): # cervo de grande porte (som = o irmão sombrio). Grupos: pelo, pelos longos, galhada, luz, arreio, cascos/olhos
    S=[('peito',(0,1.3,-.05),(0,1.34,-.45),.22),('quadril',(0,1.33,.2),(0,1.33,.56),.22),('pesc1',(0,1.46,-.52),(0,1.8,-.72),.15),('pesc2',(0,1.82,-.73),(0,2.12,-.82),.11),('cabeca',(0,2.17,-.86),(0,2.02,-1.2),.08)]
    for l,s in (('E',-1),('D',1)):
        x=.25*s;S+=[('fc'+l,(x,1.16,-.41),(x,.76,-.4),.075),('fb'+l,(x,.7,-.41),(x,.26,-.4),.035),('fp'+l,(x,.2,-.4),(x,.03,-.47),.035),('tc'+l,(x,1.2,.5),(x*1.05,.95,.42),.12),('tb'+l,(x*1.05,.9,.42),(x,.68,.7),.065),('tm'+l,(x,.63,.71),(x,.26,.65),.035),('tp'+l,(x,.2,.64),(x,.03,.56),.035)]
    S+=[('rabo1',(0,1.44,.76),(0,1.33,.9),.05),('rabo2',(0,1.3,.92),(0,1.18,.98),.04)]
    PE,CR,GA,LZ,AR,CO=[Pv() for _ in range(6)];PE.alvo,GA.alvo=24000,None;CP=Pv();CP.alvo=25000;X=.25
    def tronco(p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,1.3,.08),(.36,.34,.56));d=su(d,eli(p,(0,1.29,-.34),(.37,.43,.36)),.1);d=su(d,eli(q,(.3,1.4,-.31),(.17,.33,.22)),.04);d=su(d,eli(q,(.33,1.2,-.42),(.12,.2,.15)),.03);d=su(d,eli(q,(.16,1.17,-.63),(.17,.23,.17)),.025);d=su(d,eli(p,(0,1.74,-.24),(.17,.17,.34)),.12);d=su(d,eli(p,(0,1.4,.5),(.34,.31,.34)),.09);d=su(d,eli(q,(.19,1.48,.54),(.18,.2,.27)),.035)
        w=p*A([1.15,1,1]);c=curva([(0,1.36,-.48),(0,1.6,-.66),(0,1.86,-.75),(0,2.12,-.84)],6);r=[.45,.41,.35,.295,.25,.2]
        for i in range(5): d=su(d,cap(w,c[i],c[i+1],r[i],r[i+1]),.07)
        d=ss(d,eli(p,(0,.9,.32),(.34,.12,.24)),.1);return d,q
    def f(p):
        d,q=tronco(p);a=cap(q,(X+.03,1.18,-.4),(X,.76,-.4),.21,.115);a=su(a,eli(q,(X+.09,1.0,-.35),(.095,.21,.13)),.02);a=su(a,eli(q,(X-.02,.98,-.5),(.1,.19,.09)),.02);a=su(a,eli(q,(X+.07,.87,-.44),(.06,.14,.08)),.02);a=su(a,eli(q,(X,.7,-.42),(.08,.085,.08)),.02);a=su(a,cap(q,(X,.67,-.41),(X,.24,-.4),.066,.057),.025);a=su(a,cap(q,(X,.62,-.35),(X,.25,-.345),.026,.026),.012);a=su(a,eli(q,(X,.2,-.395),(.07,.06,.074)),.015);a=su(a,cap(q,(X,.17,-.405),(X,.1,-.44),.056,.064),.015)
        b=cap(q,(X*.9,1.3,.48),(X*1.1,.98,.4),.27,.22);b=su(b,eli(q,(X*1.25,1.17,.63),(.13,.29,.2)),.025);b=su(b,eli(q,(X*1.38,1.13,.36),(.11,.25,.16)),.022);b=su(b,cap(q,(X*1.1,.97,.42),(X,.68,.695),.185,.092),.045);b=su(b,eli(q,(X*1.24,.86,.56),(.09,.17,.11)),.02);b=su(b,eli(q,(X*.85,.86,.6),(.08,.16,.1)),.02);b=su(b,cap(q,(X,.86,.72),(X,.7,.77),.03,.036),.025);b=su(b,eli(q,(X,.66,.712),(.072,.085,.082)),.02);b=su(b,cap(q,(X,.62,.705),(X,.24,.65),.07,.06),.025);b=su(b,eli(q,(X,.2,.645),(.07,.06,.074)),.015);b=su(b,cap(q,(X,.17,.64),(X,.1,.6),.057,.064),.015)
        d=su(d,a,.035);d=su(d,b,.035)
        for a,b,r1,r2,k in (((.46,1.62,-.13),(.49,1.02,-.17),.022,.03,.055),((.49,1.42,-.44),(.45,1.08,-.55),.018,.022,.04),((.36,1.5,.2),(.5,1.02,.22),.022,.026,.05),((.49,1.4,.49),(.5,.92,.5),.02,.024,.04),((0,1.42,-.82),(0,1.0,-.74),.018,.024,.05),((.36,1.72,-.38),(.25,2.0,-.74),.022,.014,.055),((X+.17,1.06,-.47),(X+.12,.8,-.47),.012,.008,.03),((X+.19,.98,.66),(X+.12,.76,.64),.016,.01,.03),((.0,1.62,.4),(.0,1.5,.8),.012,.016,.05)): d=ss(d,cap(q,a,b,r1,r2),k)
        for i in range(7): d=ss(d,cap(q,(.4 if not som else .37,1.42,-.1+i*.065),(.35 if not som else .32,1.08,-.04+i*.065),.006 if not som else .03,.006 if not som else .034),.026 if not som else .018)
        return d
    v,n,t,ao=malha(f,(-.62,.03,-1.2),(.62,2.36,1.02),.0225);y=v[:,1];PE.poe(v,n,t,np.stack([cl(ao)**1.15*(.9+.1*np.sin(v[:,2]*21)*np.sin(y*17)),cl((.6-y)/.3),cl((1.14-y)/.14)*cl((y-.9)/.1)],-1),pesa(v,S))
    U=A([0,2.17,-.9])
    KC=1.62;CC=A([0,2.17,-.88]);maior=lambda q:(A(q)-CC)*KC+CC
    def cab(p): return KC*cab0((p-CC)/KC+CC)
    def cab0(p):
        w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);d=eli(p,(0,2.19,-.92),(.084,.088,.115));d=su(d,eli(w,(.05,2.1,-.93),(.04,.075,.07)),.025);d=su(d,cap(p,(0,2.165,-.98),(0,2.05,-1.165),.07,.05),.035);d=su(d,eli(p,(0,2.05,-1.18),(.05,.045,.045)),.02);d=su(d,eli(w,(.03,2.11,-.95),(.04,.075,.09)),.02);d=su(d,cap(p,(0,2.09,-.98),(0,2.005,-1.14),.052,.038),.025);d=su(d,eli(p,(0,2.046,-1.206),(.034,.026,.022)),.016);d=su(d,eli(p,(0,1.992,-1.165),(.03,.02,.034)),.012)
        d=su(d,cap(w,(.05,2.225,-.96),(.076,2.205,-1.02),.02,.014),.012);d=ss(d,eli(w,(.083,2.177,-1.006),(.016,.016,.029)),.009);d=su(d,cap(w,(.071,2.2,-.965),(.069,2.196,-1.035),.0095,.007),.009);d=ss(d,eli(w,(.07,2.13,-1.045),(.01,.026,.018)),.01);d=ss(d,eli(w,(.018,2.044,-1.238),(.009,.011,.011)),.005);d=ss(d,cap(w,(0,2.008,-1.215),(.046,2.012,-1.11),.0034,.0025),.004)
        d=su(d,cap(w,(.04,2.26,-.9),(.05,2.3,-.89),.026,.026),.012) # base da galhada
        o=cap(w,(.07,2.21,-.86),(.17,2.27,-.83),.022,.036);o=su(o,cap(w,(.17,2.27,-.83),(.275,2.305,-.82),.036,.004),.02);o=ss(o,cap(w,(.1,2.235,-.885),(.25,2.305,-.855),.014,.012),.008);return su(d,o,.016)
    v,n,t,ao=malha(cab,(-.52,1.78,-1.58),(.52,2.5,-.68),.0135);v0,v=v,(v-CC)/KC+CC;y=v[:,1];PE.poe(v0,n,t,np.stack([cl(ao)**1.2,np.maximum(cl((-1.212-v[:,2])/.012)*cl((y-2.03)/.012)*(np.abs(v[:,0])<.03),.45*cl((-1.13-v[:,2])/.06)),cl((2.05-y)/.05)*.5],-1),um(v,S,'cabeca'))
    for s in (-1,1): bolaS(LZ,maior((s*.0668,2.18,-1.0)),.0275,(1,1,1),S,'cabeca',12,9)
    corpo2=lambda p:tronco(p)[0];OU=rgb(0xffc654);OC=rgb(0xffe08a);OE=rgb(0x8a5a1c);BR=rgb(0xf6f2ec) if not som else rgb(0x8a5a22)
    kb=lambda p:(lambda v:pesa(np.stack([v[:,0]*0+p[0]*.6,p[1]+0*v[:,1],p[2]+0*v[:,2]],-1),S));um1=lambda o:(lambda v:um(v,S,o))
    def folha(P,pts,w,e,lado,cor,iw,m=12,qg=None): # lâmina de quatro faces: larga no meio, ponta fina, com aresta
        c=curva(pts,m);T9=np.gradient(c,axis=0);T9/=np.linalg.norm(T9,axis=1,keepdims=True)+1e-9;u=np.linspace(0,1,m);b=A(lado,float)-T9*(T9@A(lado,float))[:,None];b/=np.linalg.norm(b,axis=1,keepdims=True)+1e-9;n9=np.cross(T9,b);W=w(u)[:,None];E=(w(u)*e+.0015)[:,None];q=[c+b*W,c+n9*E,c-b*W,c-n9*E]
        for a in range(4):
            v=np.concatenate([q[a],q[(a+1)%4]]);t=A([x for i in range(m-1) for x in ([i,i+1,i+m],[i+1,i+m+1,i+m])]);nn=lis(v,t);ce=np.concatenate([c,c])
            if ((v-ce)*nn).sum()<0: t=t[:,::-1];nn=-nn
            uu=np.concatenate([u,u]);P.poe(v,nn,t,cor(uu,a),iw(v))
    gl=lambda b0:(lambda u,a:np.stack([.72+.28*u+.08*(a%2),cl(b0+(1-b0)*u**.8),0*u],-1))
    # galhada larga em lâminas: a viga abre para os lados e cai na ponta, com crescentes para cima e ganchos para baixo
    pt9=[];RG=np.random.default_rng(11)
    def galho9(vg,m,r0,r1,on=.012): # caminho orgânico: afina sem ser reto, com leve ondulação
        c=curva(vg,m);u=np.linspace(0,1,m);f=RG.random(3)*6;c=c+np.stack([on*np.sin(u*9+f[0]),on*.6*np.sin(u*7+f[1]),on*np.sin(u*8+f[2])],-1)*(u*(1-u)*4)[:,None];return c,r0+(r1-r0)*u**.85
    viga,rv=galho9([(.075,2.38,-.9),(.3,2.55,-.82),(.72,2.63,-.66),(1.16,2.78,-.52),(1.53,3.1,-.46),(1.74,3.52,-.52),(1.76,3.96,-.68)],34,.098,.012,.02);rv=rv*(1+.1*np.sin(np.arange(34)*1.7))+.022*np.exp(-((np.linspace(0,1,34)-.6)/.18)**2)
    rs=[(viga,rv,.0)]
    def sai(u,d1,d2,d3,L,r,garfo=0): # ponta: nasce na viga, sai de lado e termina curvada para cima
        q=viga[int(u*33)];P9=[q,q+A(d1)*L*.35,q+(A(d1)*.35+A(d2)*.4)*L,q+(A(d1)*.35+A(d2)*.4+A(d3)*.45)*L];c,ra=galho9(P9,11,r,.007,.008);rs.append((c,ra,1.));pt9.append(c[-1])
        if garfo: g=c[int(garfo*10)];w=A(d2)*.4+A(d3)*.3;w=w/np.linalg.norm(w);l=np.cross(w,A([.3,.2,1.]));l/=np.linalg.norm(l);c2,r2=galho9([g,g+w*L*.14+l*L*.12,g+w*L*.34+l*L*.2],7,ra[int(garfo*10)]*.8,.006,.004);rs.append((c2,r2,1.));pt9.append(c2[-1])
    sai(.05,(.25,.1,-1),(.1,.55,-.8),(-.1,1,-.05),.62,.052);sai(.14,(.35,.25,-.9),(.2,.8,-.5),(-.05,1,.1),.5,.046)
    sai(.29,(.1,.75,-.65),(.12,1,-.15),(-.15,1,.15),.72,.054,.55);sai(.4,(.0,.8,.5),(.1,1,.2),(-.2,1,-.05),.6,.048);sai(.5,(-.15,.9,-.4),(-.1,1,.0),(-.3,.9,.1),.86,.056,.6)
    sai(.6,(.45,.35,.5),(.5,.9,.1),(.05,1,-.1),.56,.046);sai(.64,(-.55,.7,-.2),(-.35,1,.0),(-.1,1,.1),.72,.052,.5);sai(.75,(.6,.4,-.25),(.4,1,-.05),(-.05,1,.05),.52,.042);sai(.78,(-.75,.45,.15),(-.4,.95,-.05),(-.05,1,-.1),.56,.044);sai(.88,(.45,.6,.3),(.2,1,.1),(-.1,1,.0),.36,.034)
    SG=[(c[k],c[k+1],r9[k],r9[k+1],e) for c,r9,e in rs for k in range(len(c)-1)]
    a9=A([q[0] for q in SG]);b9=A([q[1] for q in SG]);ra9=A([q[2] for q in SG]);rb9=A([q[3] for q in SG]);dd9=b9-a9;q2=(dd9**2).sum(1);hz=np.abs(dd9/np.sqrt(q2)[:,None])
    def gd(p):
        sh=p.shape[:-1];p=p.reshape(-1,3).astype(np.float64);o=np.full(len(p),9.)
        for k in range(0,len(p),60000):
            x=p[k:k+60000];w=x[:,None]-a9;tt=cl((w*dd9).sum(-1)/q2);d=np.linalg.norm(w-tt[...,None]*dd9,axis=-1)-(ra9+(rb9-ra9)*tt);mn=d.min(1);o[k:k+60000]=mn-.014*np.log(np.exp(-(d-mn[:,None])/.014).sum(1)*.55+.45)*(mn<.12) # junção macia, sem emenda
        # sulcos e pérolas: fortes na base, lisos na ponta
        ba=np.exp(-((p-A([.075,2.4,-.9]))**2).sum(1)/.05);o-=.0045*np.sin(p[:,0]*61+p[:,2]*23)*np.sin(p[:,1]*57+p[:,2]*31)*(.35+1.3*ba);return o.reshape(sh)
    # só mede perto dos ramos (o resto é ar)
    def gd9(p):
        if p.ndim!=4: return gd(p)
        o=np.full(p.shape[:-1],.3);f=p[::5,::5,::5].reshape(-1,3);from_=np.concatenate([c for c,_,_ in rs]);from scipy.spatial import cKDTree as KT;D,_=KT(from_).query(p.reshape(-1,3),distance_upper_bound=.2);m=np.isfinite(D).reshape(o.shape);o[m]=gd(p[m]);return o
    v0,n0,t0,ao0=malha(gd9,(-.08,2.25,-1.72),(2.25,4.7,.25),.0145)
    from scipy.spatial import cKDTree as KT
    cc9=np.concatenate([(c[:-1]+c[1:])/2 for c,_,_ in rs]);_,ix=KT(cc9).query(v0);uk=np.concatenate([np.linspace(0,.35,len(c)-1) if e==0 else np.linspace(.15,1,len(c)-1)**1.3 for c,_,e in rs])[ix];uk=np.maximum(uk,cl((v0[:,1]-3.75)/.3));co9=np.stack([cl(ao0)**1.2,uk,cl(hz[ix][:,0]*1.2)],-1)
    GB=Pv();GB.alvo=9000;GB.poe(v0,n0,t0,co9,um(v0,S,'cabeca'));GB.sai()
    for s in (-1,1):
        v,n,t9,c,ii,ww=GB.v[0]*A([s,1,1]),GB.n[0]*A([s,1,1]),GB.t[0],GB.c[0],GB.i[0],GB.w[0]
        if s<0: v=v+A([0,1.,0])*(.03*np.sin(v[:,0]*3))[:,None]+A([0,0,1.])*(.05*np.sin(v[:,0]*2.2+1)-.05*np.sin(1))[:,None]*cl(-v[:,0])[:,None]
        GA.poe(v,n,t9 if s>0 else t9[:,::-1],c,(ii,ww))
        for k in range(16): a=k*.393;bolaS(GA,(s*(.075+.092*np.cos(a)*.8),2.385+.02*np.sin(k*5)+.05*np.cos(a)*s*0,-.9+.092*np.sin(a)),.026+.008*np.sin(k*7),(.75,.0,.3),S,'cabeca',7,5)
    pt9=[q*A([s,1,1]) for q in pt9 for s in (-1,1)]
    # corredeira de energia: fitas de luz que saem das pontas (r baixo = fita viva no jogo)
    def fumo(p,d,L,w,iw,la=(0,0,1)): p=A(p);d=A(d,float);d/=np.linalg.norm(d);x=np.cross(d,A([.3,1,.2]));fita(LZ,[p,p+d*L*.3+x*L*.16,p+d*L*.6-x*L*.12,p+d*L+x*L*.2],w,la,.3,iw,12,.1)
    for i,q in enumerate(pt9[::2]+pt9[1::4] if som else pt9[::4]+pt9[1::6]): fumo(q-A([0,.06,0]),(np.sign(q[0])*.35,.35,1),.62 if som else .42,.07 if som else .03,um1('cabeca'),(0,1,.2))
    # juba densa: mechas que nascem na pele do pescoço, em volta toda
    nk=curva([(0,2.26,-.86),(0,2.06,-.82),(0,1.84,-.72),(0,1.6,-.6),(0,1.44,-.5)],40);NM=330
    for i in range(NM):
        u=(i+R.random())/NM;j=min(38,int(u*39));tg=nk[j+1]-nk[j];tg/=np.linalg.norm(tg);fr=np.cross(tg,A([1.,0,0]));fr*=-1 if fr[2]>0 else 1;a=(R.random()*2-1)*(np.pi if u<.72 else 1.9);dd=fr*np.cos(a)+A([1.,0,0])*np.sin(a);rr=np.linspace(.06,.75,60);P9=nk[j]+dd*rr[:,None];D9=corpo2(P9);h=np.argmax(D9>0)
        if D9[h]<=0: continue
        p=P9[max(0,h-1)];L=(.24+.17*np.sin(u*3))*(.75+.5*R.random());lt=np.cross(tg,dd);sw=lt*(R.random()-.5)*.12;fita(CR,[p-dd*.01,p+dd*.05+tg*L*.25,p+dd*.075+tg*L*.6+sw,p+dd*.03+tg*L+sw*2],.052+.02*R.random(),lt,.55+.5*R.random(),kb(p),7,.5)
    for i in range(46): # crista no alto do pescoço
        u=i/46;q=curva([(0,2.42,-.8),(0,2.24,-.56),(0,2.08,-.4),(0,1.96,-.26)],46)[i];s=1 if i%2 else -1;L=.24+.1*R.random();fita(CR,[q-A([0,.05,0]),q+A([s*.02,.07,.06]),q+A([s*.07,.05,.16]),q+A([s*.12,-L*.5,.2])],.045,(0,.4,1),.7+.4*R.random(),kb(q-A([0,.12,.05])),7,.5)
    # rabo cheio, que arrasta luz
    for i in range(92): a=i*2.4;q=R.random()**.5;cs,sn=np.cos(a)*q,np.sin(a)*q;L=.55+.4*R.random();fita(CR,[(cs*.05,1.52,.78),(cs*.11,1.58+sn*.05,.95),(cs*.17,1.36+sn*.09,1.18),(cs*.15,1.3-L*.55+sn*.1,1.3+sn*.05),(cs*.08,1.3-L+sn*.05,1.36+sn*.12)],.055,(sn+.01,0,-cs),.55+.5*R.random(),lambda v:pesaR(np.stack([v[:,0]*.4,v[:,1]-.12,v[:,2]*.6+.33],-1),S),9,.4)
    for i in range(9 if som else 6): a=i*2.4;fumo((np.cos(a)*.12,1.25-.06*i,1.2+.03*np.sin(a)),(np.cos(a)*.5,-.35+.13*i,1),.6,.075 if som else .035,lambda v:pesaR(v*0+A([0,1.15,.98]),S),(1,.2,0))
    # tufos: cotovelo, coxa e quartela
    for s,l in ((-1,'E'),(1,'D')):
        for i in range(16): u=i/16;p=A([s*(X+.02+.05*np.sin(i*2.1)),1.02-u*.28,-.27+.02*u]);fita(CR,[p,p+A([0,-.06,.05]),p+A([0,-.15,.07])],.034,(1,0,0),.6+.4*R.random(),um1('fc'+l),5,.4)
        for i in range(14): u=i/14;p=A([s*(X+.05*np.sin(i*2.1)),.98-u*.26,.6+.13*u]);fita(CR,[p,p+A([0,-.05,.06]),p+A([0,-.15,.09])],.034,(1,0,0),.6+.4*R.random(),um1('tb'+l),5,.4)
        for pr,z,zp in (('f',-.44,-.4),('t',.6,.65)):
            for k in (-1,1): 
                v,n,t=tubo([(s*X+k*.036,.13,z+.02),(s*X+k*.039,.1,z+.01),(s*X+k*.045,.045,z-.018),(s*X+k*.03,.004,z-.045),(s*X+k*.03,.002,z-.045)],[.026,.055,.064,.052,.001],10);CO.poe(v,n,t,OC if not som else rgb(0x2a1440),um(v,S,pr+'p'+l))
                if som: # veios de cristal no casco
                    for h in (-.02,.018): folha(LZ,[(s*X+k*(.09+abs(h)),.1,z+h),(s*X+k*(.107+abs(h)),.05,z-.02+h),(s*X+k*(.088+abs(h)),.012,z-.05+h)],lambda x:.011*np.sin(x*3.1)+.002,.3,(0,0,1),lambda u,a:np.stack([.9+0*u,0*u,0*u],-1),um1(pr+'p'+l),5)
            for i in range(26): a=i*2.4;d=A([np.cos(a),0,np.sin(a)]);p=A([s*X,.24-.04*R.random(),zp])+d*.058;L=.13+.1*R.random();fita(CR,[p,p+d*.026+A([0,-L*.35,.0]),p+d*.045+A([0,-L*.7,.01]),p+d*.05+A([0,-L,.02])],.034,np.cross(d,A([0,1.,0])),.6+.4*R.random(),um1(pr+('b' if pr=='f' else 'm')+l),6)
    # ── armadura: placas de contorno pontudo, que acompanham o corpo, com friso alto de ouro claro
    def pol(P): # distância com sinal até o contorno (2D)
        P=A(P,float)
        def g(x,y):
            d=np.full(x.shape,1e9);se=np.ones(x.shape)
            for i in range(len(P)):
                a,b=P[i],P[i-1];e=b-a;wx,wy=x-a[0],y-a[1];h=cl((wx*e[0]+wy*e[1])/(e@e));d=np.minimum(d,(wx-e[0]*h)**2+(wy-e[1]*h)**2);c1=y>=a[1];c2=y<b[1];c3=e[0]*wy>e[1]*wx;se=np.where((c1&c2&c3)|(~c1&~c2&~c3),-se,se)
            return se*np.sqrt(d)
        return g
    def placa(P,co,g,lo,hi,h,osso=None,e0=.008,e1=.034,fr=.026,dentro=None,so=None):
        def F(p): m=g(p);b=cl((m+fr)/.008);c=co(p);return np.maximum(np.maximum(c-e1-.02*b,e0-c),m)
        v,n,t,ao=malha(F,lo,hi,h);m=g(v);b=cl((m+fr+.004)/.006);cc=mix(np.broadcast_to(BR if dentro is None else dentro,v.shape),OU,b)*(.45+.6*ao)[:,None];P9=pesa(v,S) if osso is None else um(v,S,osso);P.poe(v,n,t,cc,P9)
        return v,n,t,cc,P9
    # peitoral em V com pedra
    G1=pol([(-.3,1.5),(0,1.5),(.17,1.6),(.3,1.8),(.44,1.98),(.6,1.78),(.5,1.56),(.4,1.4),(.3,1.28),(.17,1.08),(0,.84),(-.3,.84)]);placa(CP,corpo2,lambda p:np.maximum(G1(np.where(p[...,0]<0,-1,1)*np.arctan2(p[...,0],-(p[...,2]+.3))*.43,p[...,1]),p[...,2]+.3),(-.64,.8,-1.2),(.64,2.02,-.28),.0125,'peito',.03,.062)
    G2=pol([(-.3,1.22),(0,1.22),(.1,1.36),(.2,1.42),(.13,1.2),(0,.98),(-.3,.98)]);placa(CP,lambda p:corpo2(p)-.05,lambda p:np.maximum(G2(np.abs(p[...,0]),p[...,1]),p[...,2]+.45),(-.3,.94,-1.2),(.3,1.46,-.6),.0105,'peito',.0,.045,.02,rgb(0xc88420))
    zf=lambda x,y,e=0:next((z for z in np.arange(-1.3,-.3,.006) if corpo2(A([x,y,z],float))<e),-.8)
    z0=zf(0,1.3)-.1
    for k9,e9,PP,cc in ((.13,.5,CO,OC),(.088,.75,LZ,(1,1,1))): V=A([(0,1.3+k9*1.45,z0),(k9,1.3,z0),(0,1.3-k9*1.45,z0),(-k9,1.3,z0),(0,1.3,z0-k9*e9-(.03 if PP is LZ else 0))]);t=A([[0,1,4],[1,2,4],[2,3,4],[3,0,4]]);V2=V[t].reshape(-1,3);t2=np.arange(12).reshape(-1,3);n=lis(V2,t2);n=np.where((n[:,2]>0)[:,None],-n,n);PP.poe(V2,n,t2,(cc if not som else rgb(0x3a1260)) if PP is CO else A([[.55+.15*(i//3) for _ in range(3)] for i in range(12)]),um(V2,S,'peito'))
    # ombreiras em duas camadas, lombo e anca
    lado9=lambda G,lim=.12:(lambda p:np.maximum(G(p[...,2],p[...,1]),lim-np.abs(p[...,0])))
    placa(CP,corpo2,lado9(pol([(-.78,1.9),(-.56,1.98),(-.3,2.1),(-.04,2.02),(.04,2.14),(.04,1.82),(-.02,1.62),(-.14,1.5),(-.3,1.56),(-.5,1.66)])),(-.6,1.44,-.84),(.6,2.18,.08),.0135,'peito',.022,.052)
    placa(CP,lambda p:corpo2(p)-.0,lado9(pol([(-.52,1.6),(-.34,1.54),(-.14,1.5),(-.02,1.44),(-.04,1.2),(-.1,1.06),(-.13,1.3),(-.24,1.38),(-.3,1.24),(-.34,1.4)])),(-.64,1.02,-.56),(.64,1.64,.02),.012,'peito',.006,.03,.018)
    placa(CP,corpo2,lado9(pol([(.4,1.9),(.62,1.92),(.86,1.96),(.92,1.62),(1.0,1.36),(.86,1.42),(.8,1.2),(.7,1.02),(.66,1.24),(.58,1.42),(.44,1.5)]),.05),(-.62,.98,.36),(.62,2.0,1.02),.0135,'quadril',.012,.04)
    # sela com encosto e asas de ouro
    def sl(p): w=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);b=corpo2(p);return np.maximum(np.maximum(b-.07,-(b-.02)),np.maximum(np.abs(p[...,2]-.17)-.25,1.5-p[...,1]))
    v,n,t,ao=malha(sl,(-.5,1.44,-.12),(.5,2.1,.46),.0165);AR.alvo=9000;AR.poe(v,n,t,np.stack([.55*cl(ao)**1.2,cl((1.535-v[:,1])/.012),0*ao],-1),um(v,S,'peito'))
    yt=lambda z,x=0:next((y for y in np.arange(2.3,1.2,-.006) if corpo2(A([x,y,z],float))<0),1.6)
    a0,a1=yt(-.06),yt(.42)
    for s in (-1,1):
        folha(CO,[(s*.02,a1-.02,.42),(s*.16,a1+.14,.5),(s*.2,a1+.3,.62),(s*.13,a1+.42,.8)],lambda x:.1*(1-x)**.7,.3,(1,0,.2),lambda u,a:mix(np.broadcast_to(OE,(len(u),3)),OC,cl(u*1.4)),um1('peito'));folha(CO,[(s*.22,a1-.08,.42),(s*.36,a1+.02,.52),(s*.4,a1+.12,.7)],lambda x:.07*(1-x)**.7,.3,(1,.2,.2),lambda u,a:mix(np.broadcast_to(OE,(len(u),3)),OC,cl(u*1.4)),um1('peito'))
        folha(CO,[(s*.02,a0-.03,-.08),(s*.07,a0+.1,-.12),(s*.06,a0+.2,-.22)],lambda x:.05*(1-x)**.7,.5,(1,0,0),lambda u,a:mix(np.broadcast_to(OE,(len(u),3)),OC,cl(u*1.4)),um1('peito'))
        for i in range(3): z=.6+i*.13;y=yt(z,.12*s);folha(CO,[(s*.12,y,z),(s*.17,y+.09,z+.06),(s*.16,y+.15,z+.17)],lambda x:.045*(1-x)**.7,.35,(1,0,0),lambda u,a:mix(np.broadcast_to(OE,(len(u),3)),OC,cl(u*1.4)),um1('quadril'))
    # caneleiras: sobem em ponta na frente, com pedra
    def perna(pr):
        ax=(lambda y:-.405) if pr=='f' else (lambda y:.65+(y-.24)*.145);cor=lambda p:np.sqrt((p[...,0]-X)**2+(p[...,2]-ax(p[...,1]))**2)-(.082+.03*cl((p[...,1]-.44)/.2)+.012*np.sin(p[...,1]*40)**2*0)
        def g(p): w=cl((ax(p[...,1])-p[...,2])/.09+.0);tp=.56+.2*w**1.5+.05*np.abs(p[...,0]-X)/.1*0;ba=.25-.0*w+.05*np.cos((p[...,0]-X)*28)*0;return np.maximum(p[...,1]-tp,ba-p[...,1])
        return cor,g,ax
    for pr,o in (('f','fb'),('t','tm')):
        cor,g,ax=perna(pr);Q=Pv();lo=(X-.19,.22,ax(.24)-.2);hi=(X+.19,.8,ax(.7)+.2)
        def F(p): m=g(p);b=cl((m+.03)/.01);c=cor(p);fx=.016*cl((np.sin((p[...,1]-.16*cl((ax(p[...,1])-p[...,2])/.08))*46)-.55)/.2);return np.maximum(np.maximum(c-.026-.018*b-fx,.002-c),m)
        v,n,t,ao=malha(F,lo,hi,.0115);b=cl((g(v)+.034)/.006);fx=cl((np.sin((v[:,1]-.16*cl((ax(v[:,1])-v[:,2])/.08))*46)-.5)/.2);cc=mix(np.broadcast_to(BR,v.shape),OU,np.maximum(b,fx))*(.45+.6*ao)[:,None]
        for s,l in ((-1,'E'),(1,'D')):
            M=A([s,1,1]);CP.poe(v*M,n*M,t if s>0 else t[:,::-1],cc,um(v,S,o+l));zf9=ax(.5)-.17
            V=A([(s*X,.6,zf9+.03),(s*X+.045,.5,zf9+.03),(s*X,.39,zf9+.03),(s*X-.045,.5,zf9+.03),(s*X,.5,zf9-.025)]);t9=A([[0,1,4],[1,2,4],[2,3,4],[3,0,4]]);V2=V[t9].reshape(-1,3);n2=lis(V2,np.arange(12).reshape(-1,3));LZ.poe(V2,n2,np.arange(12).reshape(-1,3),A([[.55+.13*(i//3)]*3 for i in range(12)]),um(V2,S,o+l))
            for k in (-1,1): folha(CO,[(s*X+k*.09,.52,ax(.5)-.02),(s*X+k*.14,.64,ax(.6)-.01),(s*X+k*.13,.8,ax(.7)+.03)],lambda x:.034*(1-x)**.7,.35,(0,0,1),lambda u,a:mix(np.broadcast_to(OU,(len(u),3)),OC,u),um1(o+l),7)
    xs=lambda y,z,cp=None:next((x for x in np.arange(.75,.05,-.005) if (cp or f)(A([x,y,z],float))<0),.3)
    def traco(pts,w,m=26,cp=None,osso=None,P=None,lum=1.25): # risco de luz colado no corpo, dos dois lados
        c=curva([(0,y,z) for z,y in pts],m)
        for s in (-1,1):
            q=A([(s*(xs(y,z,cp)+.012),y,z) for _,y,z in c]);T9=np.gradient(q,axis=0);T9/=np.linalg.norm(T9,axis=1,keepdims=True)+1e-9;b=np.cross(T9,A([s*1.,0,0]));b/=np.linalg.norm(b,axis=1,keepdims=True)+1e-9;u=np.linspace(0,1,m);W=(w*np.sin(np.pi*(u*.86+.1))**.8)[:,None];v=np.concatenate([q+b*W,q-b*W]);t=A([x for i in range(m-1) for x in ([i,i+1,i+m],[i+1,i+m+1,i+m])]);LZ.poe(v,lis(v,t),t,(.95,.95,.95),pesa(v,S) if osso is None else um(v,S,osso))
    if som: # marcas acesas no ombro, na coxa e na perna
        for cz,cy,k,b9 in ((-.36,1.27,1,[(-.2,1.02),(-.3,.86)]),(.62,1.24,1,[(.72,1.0),(.62,.84),(.5,.74)])):
            es=[(cz+k*(.03+.028*a)*np.cos(a*1.25+1),cy+(.03+.034*a)*np.sin(a*1.25+1)) for a in np.linspace(0,4.4,9)];traco(es+b9,.028,40)
            traco([(cz-.13,cy+.13),(cz-.19,cy-.02),(cz-.1,cy-.2),(cz-.13,cy-.36)],.02,20);traco([(cz+.13,cy-.08),(cz+.08,cy-.22),(cz+.02,cy-.32)],.016,16)
        for z in (-.02,.3): # correntes com pingentes de pedra
            c=[(xs(y,z+.1*(1.6-y),corpo2)+.03,y,z+.1*(1.6-y)) for y in np.linspace(1.66,1.1,8)]
            for s in (-1,1):
                q=curva([(s*x,y,zz) for x,y,zz in c],26);v,n,t=tubo(q,.011+.008*(np.arange(26)%2),6);CO.poe(v,n,t,OU,um(v,S,'peito'));e=q[13];V=A([e+A([s*.03,.1,0]),e+A([s*.03,0,.055]),e+A([s*.03,-.1,0]),e+A([s*.03,0,-.055]),e+A([s*.075,0,0])]);t9=A([[0,1,4],[1,2,4],[2,3,4],[3,0,4]])
                for kk,PP in ((1.5,CO),(1,LZ)): V3=(V-e)*A([1 if kk==1 else .6,kk,kk])+e;V2=V3[t9].reshape(-1,3);n2=lis(V2,np.arange(12).reshape(-1,3));n2=np.where((n2[:,0]*s<0)[:,None],-n2,n2);PP.poe(V2,n2,np.arange(12).reshape(-1,3),OC if PP is CO else A([[.55+.13*(i//3)]*3 for i in range(12)]),um(V2,S,'peito'))
    else: # manto que cai em ponta, com friso e a runa
        zz=np.linspace(-.02,.4,15);nl=22
        for s in (-1,1):
            V=[];C=[]
            for j in range(nl):
                k=j/(nl-1)
                for z in zz: e=abs(z-.19)/.21;y=1.72-k*(1.72-(.74+.26*e**1.2));x=xs(max(y,1.32),z,corpo2)+.045+.05*cl(1.32-y)-.02*cl(1.1-y);V.append((s*x,y,z));bo=min(.21-abs(z-.19),y-(.74+.26*e**1.2)*1.0);C.append((.8+.2*np.sin(z*40+y*6),1. if bo<.03 else 0.,0))
            w=len(zz);t=A([x for j in range(nl-1) for i in range(w-1) for x in ([j*w+i,j*w+i+1,j*w+i+w],[j*w+i+1,j*w+i+w+1,j*w+i+w])]);V=A(V);n=lis(V,t)
            if (n[:,0]*s).sum()<0: t=t[:,::-1];n=-n
            AR.poe(V,n,t,A(C),um(V,S,'peito'))
        man=lambda p:np.abs(p[...,0])-(.0)
        for pts in ([(.19,1.4),(.19,1.2),(.19,.96)],[(.09,1.38),(.08,1.24),(.13,1.13),(.19,1.1)],[(.29,1.38),(.3,1.24),(.25,1.13),(.19,1.1)],[(.13,1.0),(.19,.93),(.25,1.0)]):
            c=curva([(0,y,z) for z,y in pts],14)
            for s in (-1,1): q=A([(s*(xs(max(y,1.32),z,corpo2)+.057+.05*cl(1.32-y)-.02*cl(1.1-y)),y,z) for _,y,z in c]);T9=np.gradient(q,axis=0);T9/=np.linalg.norm(T9,axis=1,keepdims=True)+1e-9;b=np.cross(T9,A([s*1.,0,0]));W=(.017*np.sin(np.pi*(np.linspace(0,1,14)*.8+.1)))[:,None];v=np.concatenate([q+b*W,q-b*W]);t=A([x for i in range(13) for x in ([i,i+1,i+14],[i+1,i+15,i+14])]);LZ.poe(v,lis(v,t),t,(1,1,1),um(v,S,'peito'))
        # diadema com pedra na testa
        q0=maior((0,2.262,-.985));CO.poe(*(lambda V2:(V2,(lambda n:np.where((n[:,2]>0)[:,None],-n,n))(lis(V2,np.arange(12).reshape(-1,3))),np.arange(12).reshape(-1,3)))(A([q0+A([0,.17,.05]),q0+A([.075,.02,.03]),q0+A([0,-.12,-.03]),q0+A([-.075,.02,.03]),q0+A([0,.03,-.055])])[A([[0,1,4],[1,2,4],[2,3,4],[3,0,4]])].reshape(-1,3)),OC,um(np.zeros((12,3)),S,'cabeca'));bolaS(LZ,q0+A([0,.02,-.04]),.034,(1,1,1),S,'cabeca',6,4)
        for s in (-1,1): folha(CO,[q0+A([s*.03,.05,.03]),q0+A([s*.1,.1,.07]),q0+A([s*.12,.22,.12])],lambda x:.03*(1-x)**.7,.4,(1,0,0),lambda u,a:mix(np.broadcast_to(OU,(len(u),3)),OC,u),um1('cabeca'),7)
        for s in (-1,1): # ventos de luz nas patas
            for zp,o in ((-.42,'fp'),(.62,'tp')): fumo((s*(X+.09),.12,zp),(s*.4,.5,1),.42,.03,um1(o+('D' if s>0 else 'E')),(0,1,0))
    CP.sai();CO.poe(CP.v[0],CP.n[0],CP.t[0],CP.c[0],(CP.i[0],CP.w[0]))
    for P in (PE,CR,GA,LZ,AR,CO): P.v=[v*.6 for v in P.v] # cabe na medida do arquivo; o jogo devolve o tamanho
    S=[(a,tuple(A(b)*.6),c,d) for a,b,c,d in S]
    grava(nome,[PE,CR,GA,LZ,AR,CO],S,{'quadril':'peito','pesc1':'peito','pesc2':'pesc1','cabeca':'pesc2','rabo1':'quadril','rabo2':'rabo1',**{a+l:b+l if len(b)==2 else b for l in 'ED' for a,b in (('fc','peito'),('fb','fc'),('fp','fb'),('tc','quadril'),('tb','tc'),('tm','tb'),('tp','tm'))}})
if __name__=='__main__':
    import sys;so=sys.argv[1:]
    if so: JS.update(json.load(open('mod/montarias.json')))
    for n,f in (('cavalo',cavalo),('asacavalo',asacavalo),('ave',ave),('dragao',dragao),('cervo',lambda:cervo('cervo',False)),('sombrio',lambda:cervo('sombrio',True))):
        if not so or n in so: f()
    json.dump(JS,open('mod/montarias.json','w'))
