# As mulheres de cada raça, seguindo as pinturas: corpete de armadura, saia aberta com placas, botas altas e cabelo comprido.
from armadura import *
def corpo_f(**k): return k
def mulher(nome,pele,iris,ACO_,friso='ouro',cou=0x2a1c14,boca=0xa84a48,rubor=.4,sob=0x3a2416,cabelo='solto',omb=(3,1.,0),dec=(1.425,.95),manga=False,barriga=False,marca=None,altura_saia=.34,frente=True,capuz=None,presas=False,pinta_extra=None,colar=True,pan2=.72,joia=0x2f78d8,sardas=False):
    s=Gente(nome,**P[nome]);J=s.J;r=s.r;R_=lambda a,b:a+(b-a)*r.random();hz=J['C_Head'][2]
    def pinta(s):
        y=s.ey;q=np.random.default_rng(4)
        for l in(-1,1):
            s.traco([(l*.0145,y+.0248),(l*.028,y+.0272),(l*.043,y+.0290),(l*.0585,y+.0218)],[.0016,.0034,.0026,.0003],sob,.8,40)
            s.traco([(l*.014,y+.006),(l*.023,y+.0125),(l*.036,y+.0145),(l*.052,y+.0095)],[.0008,.0052,.005,.0006],mix(rgb(pele),rgb(0x5a2c2c),A(.62)),.55);s.traco([(l*.049,y+.003),(l*.056,y+.0075)],[.0022,.0004],0x140a0a,.9)
        olhar(s,0x120808,1.,.0036,.0048,.0068);s.linha_boca(0x5a1c20,.0013,.8);s.traco([(-.009,y-.0665),(0,y-.0672),(.009,y-.0665)],[.0004,.0022,.0004],0xffd8d0,.28);s.traco([(0,y+.002),(.0003,y-.022)],[.0006,.0022],0xffe8d8,.3)
        if sardas:
            for i in range(60): xx=(q.random()-.5)*.1;yy=y-.014-q.random()*.02;s.traco([(xx,yy),(xx+.0006,yy)],.0011,mix(rgb(pele),rgb(0x8a4020),A(.6)),.5,3)
        if marca is not None: # joia pintada na testa
            s.traco([(0,y+.040),(0,y+.056)],[.0005,.0034],marca,.9);s.traco([(0,y+.056),(0,y+.064)],[.0034,.0004],marca,.9)
            for l in(-1,1): s.traco([(l*.006,y+.044),(l*.0095,y+.053),(l*.006,y+.061)],[.0004,.0016,.0004],marca,.85)
        if pinta_extra: pinta_extra(s,y)
    s.rosto(pele,pinta,boca=boca,rubor=rubor,liso=1.);s.olhos(iris,gr=1.28,branco=0xd6cec6)
    x,y,z=s.v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];ny=J['C_Neck'][1];uy=J['UpperArm'][0]
    nu=((T+braco(s)>.5)&(y>(1.08 if barriga else 1.3))&(y<ny+.03))
    if manga: nu&=~((braco(s)>.6)&(ax<J['Hand'][0]-.03)&(ax>uy*1.02))
    ix,_=maos(s);m=np.zeros(NB,bool);m[ix]=1;pele_corpo(s,m|nu|((perna(s)>.5)&(y>.5)&(y<1.02)),pele)
    if manga: s.casca('pano',(braco(s)>.55)&(ax>uy*1.0)&(ax<J['Hand'][0]-.01),.005,tecido(.42),.004,liso=2)
    # roupa de baixo, botas altas de couro
    s.casca('couro',(T+perna(s)>.5)&(y<1.13)&(y>.93)|((perna(s)>.5)&(y>.86)&(y<1.0)),.0055,couro(cou),.004,liso=2);s.casca('couro',(perna(s)>.6)&(y>.2)&(y<.68+.03*np.cos(x*40)),.0065,couro(cou),.006,liso=3)
    for l in(-1,1):
        K=s.corte(1,.675,(x*l>0)&(perna(s)>.8));c=K.mean(0);s.tubo(friso,A([c+A([np.sin(t),0,-np.cos(t)])*(((K-c)@A([np.sin(t),0,-np.cos(t)])).max()+.010)+A([0,.018*np.cos(t),0]) for t in np.linspace(0,6.283,25)]),.0046,A([.95]*3),6)
    # corpete: armadura com decote discreto
    y0=1.24 if barriga else 1.12;peito(s,y0,ny-.05,uy*.80,.0105,ACO_,dec=dec,quilha=.004,liso=3)
    yb=J['C_UpperChest'][1]
    for l in(-1,1):
        linha(s,[(l*.006,dec[0]-.005,-.17),(l*.05,dec[0]+.045,-.15),(l*.095,dec[0]+.09,-.11),(l*uy*.72,dec[0]+.135,-.05)],.0042,.0165,friso);linha(s,[(0,1.335,-.17),(l*.05,1.30,-.17),(l*.1,1.325,-.12),(l*.135,1.38,-.06)],.0036,.0155,friso)
        if not barriga: linha(s,[(0,1.27,-.16),(l*.05,1.24,-.15),(l*.105,1.255,-.09)],.003,.0145,friso);linha(s,[(l*.045,1.30,-.17),(l*.032,1.21,-.15),(l*.05,1.13,-.14)],.0028,.0145,friso)
    if not barriga: linha(s,[(0,1.335,-.17),(0,1.24,-.16),(0,1.13,-.15)],.0028,.0165,friso)
    p=s.rente(A([[0,dec[0]-.012,-.17]]),.022)[0][0];s.bola(friso,p,(.017,.023,.009),A([.95]*3),None,6,5);s.bola('olho',p+A([0,0,-.006]),(.008,.0115,.007),rgb(joia),None,8,6)
    if colar: tira(s,[(-.085,ny+.012,.02),(-.062,ny-.018,-.05),(0,ny-.055,-.12),(.062,ny-.018,-.05),(.085,ny+.012,.02)],.007,friso,0xffffff,.004,esp=.5);p=s.rente(A([[0,ny-.055,-.12]]),.008)[0][0];s.bola(friso,p,(.010,.014,.006),A([.95]*3),None,6,5)
    for l in(-1,1):
        if omb: ombro(s,l,omb[0],omb[1],ACO_,.004,friso,omb[2],a0=1.6)
        punho(s,l,ACO_,.0038,friso,.85);perna_(s,l,ACO_,.0038,friso,k=.9);quadril_(s,l,((1.0,1.75,.9,.03),(.5,1.1,.94,.036)),ACO_*.85,.0038,friso)
    cinto(s,1.12,.05,cor=mix(rgb(cou),rgb(0x5a3420),A(.6)),off=.024,fiv=None,furos=8);cinto(s,1.075,.022,cor=cou,off=.028,fiv=None,furos=0,torto=.03);fivela(s,1.12,1.0,ACO_*.7,friso,.03)
    # saia aberta dos lados: aba na frente e pano comprido atrás
    if frente: aba(s,1.1,altura_saia+.12,-.42,.42,.05,cor2=.85,ponta=.2,k=15,off=.03,onda=.003)
    aba(s,1.1,altura_saia-.08,1.35,2.5,.1,cor2=pan2,ponta=.06,onda=.009,off=.018);aba(s,1.1,altura_saia-.08,-2.5,-1.35,.1,cor2=pan2,ponta=.06,onda=.009,off=.018);aba(s,1.1,altura_saia-.1,2.4,3.88,.1,cor2=pan2*.92,ponta=.04,onda=.009,off=.016)
    bota(s,.3,cou,tiras=1)
    if presas:
        for l in(-1,1): p=A([l*.02,s.ey-.071,0]);q=s.v[(np.abs(s.v[:,0]-p[0])<.005)&(np.abs(s.v[:,1]-p[1])<.005)];zf=q[:,2].min() if len(q) else -.1;s.tubo('olho',curva([(p[0],p[1]-.003,zf+.003),(p[0]*1.05,p[1]+.007,zf-.004),(p[0]*1.1,p[1]+.016,zf-.002)],7),np.linspace(.0038,.0005,7),rgb(0xe8dcbc),7,s.fixo(np.zeros((7,3)),'C_Head'))
    if capuz: # mantinho sobre os ombros
        V=[];k=33;mm=9
        for i in range(mm):
            t=i/(mm-1)
            for a in np.linspace(.42,2*np.pi-.42,k): b=abs(np.sin(a));V.append([np.sin(a)*(.09+.185*t**.75*(.75+.25*b)),ny+.012-.035*t-.14*t**1.8-.012*np.sin(a*11)*t,J['C_Neck'][2]+.01-np.cos(a)*(.085+.105*t**.8)])
        V=A(V);tt=[];[tt.extend([[i*k+j,i*k+j+1,(i+1)*k+j],[i*k+j+1,(i+1)*k+j+1,(i+1)*k+j]]) for i in range(mm-1) for j in range(k-1)];tt=A(tt);n=normais(V,tt)
        if (n*(V-A([0,ny-.1,0]))).sum()<0: tt=tt[:,::-1];n=-n
        W=s.perto(V);c=np.repeat((.55+.45*np.linspace(0,1,mm)),k)[:,None]*(1+.12*np.sin(np.tile(np.linspace(0,70,k),mm)))[:,None]*A([1,1,1.])*.9;s.poe('pano',V,n,tt,c,W);s.poe('pano',V-n*.004,-n,tt[:,::-1],c*.4,W);s.tubo(friso,V[-k:],.0036,A([.9]*3),5,W[-k:]);p=A([0,ny-.055,s.v[(ax<.01)&(np.abs(y-ny+.055)<.012)][:,2].min()-.022]);s.bola(friso,p,(.02,.024,.01),A([.95]*3),s.fixo(p[None],'C_UpperChest'),6,5)
    # ───── cabelo comprido, repartido de lado, com ondas ─────
    s.couro_cab([(0,.069),(.3,.071),(.6,.069),(.9,.057),(1.2,.036),(1.6,.012),(2.2,-.03),(3.15,-.06)],.003,.62);rep=.016;pr=cabelo=='preso'
    lh=lambda a:s.ey+np.interp(abs(a),[0,.2,.5,.8,1.05,1.3],[.066,.069,.069,.061,.045,.03])
    for l in(-1,1):
        for cam in range(4): # do repartido para o lado e para trás
            n=[24,22,20,16][cam];ex=cam*.0045
            for i in range(n):
                u=(i+.5*(cam%2))/(n-1);zt=hz-.092+.165*u;t0=A([rep+l*.003,0,zt]);t0[1]=s.topo+.002-.9*max(0,-(zt-hz)-.055)**1.3-.35*max(0,zt-hz-.03);a=np.interp(u,[0,1],[.78,2.9]);sd=A([l*np.sin(a)*.092,s.ey+(.034-.03*u if not (.22<u<.62) else .062),hz-np.cos(a)*.09]);w=R_(-.02,.02);L=R_(1.17,1.32)
                if pr: q=[t0,(t0+sd)/2+A([l*.016,.024,-.004]),sd+A([l*.004,-.004,.004]),A([l*.05,s.ey+.0,hz+.112]),A([l*.018,s.ey-.012,hz+.135])];of=[.002,.011+ex,.012+ex,.014+ex,.02]
                else:
                    f=u<.34;q=[t0,(t0+sd)/2+A([l*.018,.024,-.004]),sd+A([l*.008,-.004,0]),A([l*(.09+.012*u),ny+.03,hz-.055+.03*u if f else hz+.075+.03*u]),A([l*(.118+.02*u)+w*.5,1.47,(-.12+.02*u) if f else .05+.07*u]),A([l*(.105+.05*u)-w,1.36,(-.165 if f else .115)]),A([l*(.12+.04*u)+w,L-.02,(-.165 if f else .125)])];of=[.002,.011+ex,.012+ex,np.nan,np.nan,np.nan,np.nan]
                s.carta(q,R_(.0125,.0175),int(r.integers(0,3)),R_(.85,1.2),22 if not pr else 14,off=of,W=s.solta(curva(q,22)) if not pr else None,abre=.15,arq=.24,gira=0,v1=.95 if not pr else .7)
    if pr or cabelo=='trancas':
        for l in(-1,1): tranca_(s,[(l*.078,s.ey-.02,hz-.012),(l*.1,ny+.0,-.03),(l*.115,1.46,-.13),(l*.1,1.32,-.178),(l*.105,1.2,-.172)],.0135,voltas=40);p=A([l*.104,1.225,-.176]);s.tubo(friso,A([p+A([0,.012,0]),p-A([0,.012,0])]),.0165,A([.92]*3),9,np.repeat(s.solta(p[None]),2,0))
    if pr:
        for i in range(44): t=i*2.4;k=.012+.02*(i/44);b=A([np.cos(t)*k,s.ey-.01+np.sin(t)*k,hz+.14]);w=R_(-.03,.03);q=[b,b+A([0,-.05,.05]),b+A([w,-.2,.08]),b+A([w*1.4,-.33-R_(0,.08),.075])];s.carta(q,R_(.018,.025),int(r.integers(0,4)),R_(.8,1.2),14,W=s.solta(curva(q,14)),abre=.2,arq=.3,gira=R_(-.7,.7))
    s.salva()
G_=dict(
elfa=dict(pele=0xecc8ae,iris=0x4a9ad8,ACO_=ACO,cou=0x161c30,sob=0x7a5c38,marca=rgb(0x6aa8e8),joia=0x2f78d8),
humanof=dict(pele=0xe0ac8a,iris=0x7a4a22,ACO_=rgb(0x5a5650),cou=0x1c1412,sob=0x1c120e,boca=0xb03a40,manga=False,joia=0xb01a20),
orcf=dict(pele=0x7a9a48,iris=0xd88a18,ACO_=rgb(0x6a5444),friso='ouro',cou=0x2e1e14,sob=0x14120c,boca=0x6a3a30,rubor=.12,barriga=True,presas=True,omb=(2,1.,2),dec=(1.41,1.0),joia=0xb04a18,altura_saia=.62),
anaof=dict(pele=0xecb898,iris=0x4a8a5a,ACO_=rgb(0x8a7a66),cou=0x342218,sob=0x8a3c14,cabelo='trancas',sardas=True,rubor=.6,omb=(3,1.15,0),joia=0x2a9a7a),
pequeninof=dict(pele=0xe8b896,iris=0x6a8a3a,ACO_=rgb(0x5a3c26),cou=0x3a2416,sob=0x5a3820,marca=rgb(0x9ac86a),capuz=1,omb=None,colar=False,altura_saia=.66,joia=0x5aa83a,manga=True,sardas=True),
sombriof=dict(pele=0x8f86ac,iris=0xd02838,ACO_=rgb(0x3e3a58),cou=0x14121e,sob=0xc8c0d8,boca=0x5a2a4a,rubor=.15,marca=rgb(0xb060f0),joia=0x9a3af0))
if __name__=='__main__':
    import sys
    for n in sys.argv[1:] or G_: mulher(n,**G_[n])
