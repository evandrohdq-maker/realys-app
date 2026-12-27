# Humano, Pequenino e Sombrio homens (as duas primeiras seguem as pinturas do Evandro).
from armadura import *
def ponto(s,t,f): # ponto na cabeça: t = quanto desce do topo, f = volta (0 = frente, + = direita)
    c=A([0,s.ey+.03,s.J['C_Head'][2]+.004]);return c+A([np.sin(t)*np.sin(f)*.09,np.cos(t)*.105,-np.sin(t)*np.cos(f)*.1])
FIM=lambda f,k:np.interp(abs(f),[0,.45,.9,1.3,1.75,2.3,3.15],k)
def curto(s,comp=.85,camadas=6,fim=(.052,.05,.03,-.012,-.03,-.07,-.085),cach=0.,volta=.35,alto=.010,larg=.0125,linha_=None,seed=5,sobe=.016,tom=(.8,1.25)):
    """cabelo curto em camadas: cada mecha nasce no alto, acompanha a cabeça e solta a ponta. cach = tamanho do cacho"""
    r=np.random.default_rng(seed);R_=lambda a,b:a+(b-a)*r.random();ini=ponto(s,.32,.5);ini=A([.018,ini[1],ini[2]]) # redemoinho
    s.couro_cab(linha_ or [(0,.066),(.35,.066),(.7,.063),(1.,.045),(1.35,.02),(1.7,.0),(2.2,-.04),(3.15,-.07)],.003,.5)
    for cam in range(camadas):
        t0=[.18,.42,.7,.95,1.2,1.45,1.6][cam];n=int([16,24,32,38,38,34,30][cam])
        for i in range(n):
            f=((i+R_(-.35,.35))/n-.5)*2*np.pi;yl=s.ey+FIM(f,fim)+R_(-.012,.012);b=ponto(s,t0+R_(-.07,.07),f)
            if b[1]<yl+.012: continue
            tt=t0+0.;L=min(comp*R_(.8,1.15),np.arccos(np.clip((yl-s.ey-.03)/.105,-1,1))-tt)
            if L<.22: continue
            k=np.linspace(0,1,14);g=volta*np.sign(np.sin(f)+.35)*(k**1.4)*R_(.5,1.3)
            q=A([ponto(s,t0+L*u,f+gg) for u,gg in zip(k,g)]);o=.003+alto*np.sin(np.minimum(1,k*1.6)*np.pi/2)*R_(.7,1.3)+sobe*k**3*R_(.1,1.2);Q,nn=s.rente(q,o)
            if cach:
                T_=np.gradient(Q,axis=0);T_/=np.linalg.norm(T_,axis=1,keepdims=True)+1e-9;S=np.cross(T_,nn);w=k*R_(11,17)+R_(0,6);a=cach*np.minimum(1,k*2.5)*R_(.7,1.25);Q=Q+S*(np.sin(w)*a)[:,None]+nn*((np.cos(w)*.75+.75)*a)[:,None]
            Q[:,1]=np.where((np.abs(Q[:,0])<.075)&(Q[:,2]<s.J['C_Head'][2]-.03),np.maximum(Q[:,1],yl-.006),Q[:,1])
            s.carta(Q,larg*R_(.75,1.2),int(r.integers(0,3)),R_(*tom),14,ref=nn,arq=.25,gira=R_(-.3,.3),v0=.0 if cam>2 else .15,v1=1.)
def manto(s,dobra=1.,desce=.17,larg=.2,friso=None,tom=.62,nove=9,aberto=.32): # capa curta nos ombros com gola de pano enrolada
    ny=s.J['C_Neck'][1];cz=s.J['C_Neck'][2];uy=s.J['UpperArm'][0];k=45;V=[];an=np.linspace(aberto,2*np.pi-aberto,k)
    for i in range(nove):
        t=i/(nove-1)
        for a in an:
            b=abs(np.sin(a));tr=max(0,-np.cos(a));V.append([np.sin(a)*(.088+(uy*.98+.055-.088)*t**.7*(.8+.2*b)),ny+.03-.03*t-(desce+.05*tr)*t**1.9*(1-.25*b)+.004*np.sin(a*13)*t,cz+.012-np.cos(a)*(.088+(.105+.035*tr)*t**.75)])
    V=A(V);d,_=s.arv.query(V);Q,n0=s.rente(V,.03);h=((V-Q)*n0).sum(1);V=np.where((h<0)[:,None],Q,V) # nunca entra no corpo
    tt=A([q for i in range(nove-1) for j in range(k-1) for q in([i*k+j,i*k+j+1,(i+1)*k+j],[i*k+j+1,(i+1)*k+j+1,(i+1)*k+j])]);n=normais(V,tt)
    if (n*(V-A([0,ny-.1,cz]))).sum()<0: tt=tt[:,::-1];n=-n
    W=s.perto(V,8);W=W*.4+s.fixo(V,'C_UpperChest')*.6;c=np.repeat(tom*(.75+.4*np.linspace(0,1,nove)),k)[:,None]*(1+.16*np.sin(np.tile(an*13,nove)))[:,None]*A([1,1,1.]);s.poe('pano',V,n,tt,c,W);s.poe('pano',V-n*.005,-n,tt[:,::-1],c*.35,W)
    if friso: s.tubo(friso,V[-k:],.0036,A([.9]*3),5,W[-k:])
    r=s.r
    for i in range(5): # rolos de pano em volta do pescoço
        a=np.linspace(0,2*np.pi,37);f=r.random()*6;q=A([[np.sin(x)*(.082+.011*i),ny+.036-.017*i+.01*np.sin(x*2+f)-.022*max(0,np.cos(x))*(i*.35+.4),cz+.012-np.cos(x)*(.083+.013*i)] for x in a]);s.tubo('pano',q,(.017+.003*np.sin(a*3+f))*dobra,np.stack([tom*(.8+.25*np.sin(a*5+f+i))]*3,-1),8,s.fixo(q,'C_Neck','C_UpperChest','C_UpperChest'),.8)
    return V.reshape(nove,k,3)
def broche(s,x,y,r_,joia,g='ouro'): # broche redondo com raios (desenho nosso)
    p,n=s.rente(A([[x,y,-.16]]),.05);p,n=p[0],A([n[0][0]*.4,.1,-1.]);n/=np.linalg.norm(n);W=s.fixo(p[None],'C_UpperChest');u=np.cross(n,[0,1,0]);u/=np.linalg.norm(u);v=np.cross(u,n);C=lambda a,q:p+(u*np.cos(a)+v*np.sin(a))*q;t=np.linspace(0,6.283,25)
    s.tubo(g,A([C(a,r_) for a in t]),r_*.14,A([.95]*3),6,np.repeat(W,25,0));s.tubo(g,A([C(a,r_*.55) for a in t])+n*.004,r_*.09,A([.95]*3),6,np.repeat(W,25,0));s.bola('metal',p-n*.004,(r_*.95,r_*.95,.006),A([.3,.3,.33]),W,16,5);s.bola('olho',p+n*.004,(r_*.36,r_*.36,.009),rgb(joia),W,10,6)
    for i in range(8): a=i*np.pi/4;s.tubo(g,A([C(a,r_*.5)+n*.004,C(a+.12,r_*.8)+n*.006,C(a,r_*(1.32 if i%2==0 else 1.05))]),[r_*.1,r_*.11,.0006],A([.95]*3),5,np.repeat(W,3,0))
def barba_rala(s,cor,forca,n=900,bigode=True): # barba por fazer pintada
    q=np.random.default_rng(8);y=s.ey
    for i in range(n):
        x=(q.random()-.5)*.13;h=y-.045-q.random()*.075
        if abs(x)>.028 and h>y-.066+(.066-abs(x))*-.55+.02: continue
        if abs(x)<.024 and y-.078<h<y-.054: continue
        s.traco([(x,h),(x*1.01,h-.004)],[.0008,.0003],cor,forca*(.5+.5*q.random()),3)
    if bigode:
        for i in range(90): x=(q.random()-.5)*.046;s.traco([(x,y-.0465-abs(x)*.12-q.random()*.006),(x*1.08,y-.0515-abs(x)*.12)],[.0008,.0003],cor,forca,3)
def humano():
    s=Gente('humano',**P['humano']);pele=0xd8a482;J=s.J;AC=rgb(0x7c828e);PT=rgb(0xb8bcc6)
    def pinta(s):
        y=s.ey
        for l in(-1,1):
            s.traco([(l*.0105,y+.0115),(l*.026,y+.0165),(l*.043,y+.0225),(l*.06,y+.017)],[.0045,.0078,.0058,.0005],0x1a1210,.92,40);s.traco([(l*.012,y+.004),(l*.0165,y+.010),(l*.03,y+.0125),(l*.046,y+.009)],[.0006,.003,.0026,.0004],0x6a3e2c,.5);s.traco([(l*.018,y-.012),(l*.032,y-.016),(l*.047,y-.011)],[.0004,.0018,.0004],0x8a5440,.4)
        olhar(s,0x120a08,1.,.0032,.003,.006);s.linha_boca(0x4a221c,.0017,.85);s.traco([(-.013,y-.081),(0,y-.083),(.013,y-.081)],[.0004,.0022,.0004],0x90543e,.4);barba_rala(s,0x2a1a14,.5);s.traco([(.041,y-.018),(.05,y-.036)],[.0003,.0012],0xf0c4a8,.6)
    s.rosto(pele,pinta,boca=0xa86050,rubor=.3,liso=.85);s.olhos(0x6a4424,gr=1.18,branco=0xd0c8be)
    x,y,z=s.v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];ix,_=maos(s);m=np.zeros(NB,bool);m[ix]=1;m|=(ax>J['Hand'][0]-.03);pele_corpo(s,m,pele)
    s.casca('pano',((T+braco(s)>.5)&(y<J['C_Neck'][1])&(y>1.05)&(ax<J['Hand'][0]-.01)),.006,tecido(.3),.003,liso=2);s.casca('couro',(perna(s)>.3)&(y<1.16)&(y>.3)|((T>.5)&(y<1.16)&(y>1.0)),.0045,couro(0x17161a,90))
    peito(s,1.12,J['C_Neck'][1]-.03,J['UpperArm'][0]*.84,.013,0x25242a,g='couro',liso=5)
    for l in(-1,1): # costuras do colete, ombreiras gravadas, braços e pernas
        linha(s,[(l*.03,1.52,-.15),(l*.055,1.36,-.16),(l*.05,1.14,-.13)],.0032,.0175,'metal',(.8,.8,.84));linha(s,[(l*.17,1.44,-.06),(l*.11,1.3,-.13),(l*.12,1.14,-.1)],.0032,.0175,'metal',(.8,.8,.84))
        ombro(s,l,5,1.2,AC,.0046,'metal',a0=1.8);punho(s,l,AC,.0044,'metal',1.1);perna_(s,l,AC*.9,.0044,'metal',k=1.1);quadril_(s,l,((.95,1.8,.84,.03),(.42,1.1,.88,.036)),AC*.8,.0044,'metal')
    tira(s,[(-.17,1.56,-.02),(-.1,1.45,-.16),(.02,1.29,-.17),(.14,1.15,-.09)],.05,cor=0x3c2718,off=.024);tira(s,[(-.17,1.56,.03),(-.1,1.44,.13),(.02,1.29,.13),(.14,1.15,.08)],.05,cor=0x3c2718,off=.02)
    for u in((-.055,1.385,-.17),(.055,1.25,-.17)): p=s.rente(A([u]),.034)[0][0];s.bola('ouro',p,(.02,.017,.007),A([.8]*3),None,4,4)
    manto(s,1.15,.15);broche(s,-.095,1.475,.036,0x35507a)
    for l in(-1,1): aba(s,1.12,.36,l*.45,l*1.4,.08,cor2=.8,ponta=.1,onda=.007,off=.016,des=False);aba(s,1.12,.25,l*1.3,l*2.3,.1,cor2=.72,ponta=.06,onda=.009,off=.014,des=False);aba(s,1.12,.22,l*2.2,l*3.14,.1,cor2=.66,ponta=.05,onda=.009,off=.012,des=False)
    aba(s,1.1,.62,-.3,.3,.04,cor2=.62,ponta=.2,k=15,off=.024,onda=.002,des=False);cinto(s,1.13,.07,cor=0x3a2416,off=.028,fiv=None,furos=10);fivela(s,1.13,1.05,PT*.5,'metal',.036);cinto(s,1.075,.03,cor=0x2a1a10,off=.03,fiv=None,furos=0,torto=.03)
    for p,q in(((-.15,1.06,-.06),(.032,.042,.028)),((.16,1.05,.0),(.03,.04,.032))): s.bola('couro',s.rente(A([p]),.045)[0][0],q,rgb(0x4a2f1c),None,9,7)
    bota(s,.36,0x1c1714,tiras=2,ctira=0x3a2416)
    curto(s,comp=.95,camadas=7,volta=.45,alto=.013,larg=.0135,sobe=.022,fim=(.058,.046,.02,-.03,-.045,-.085,-.105));s.salva()
def pequenino():
    s=Gente('pequenino',**P['pequenino']);pele=0xe4ae8c;J=s.J
    def pinta(s):
        y=s.ey
        for l in(-1,1):
            s.traco([(l*.012,y+.0165),(l*.027,y+.0215),(l*.043,y+.0245),(l*.058,y+.018)],[.0032,.0062,.0046,.0004],0x4e2e18,.88,40);s.traco([(l*.012,y+.004),(l*.0165,y+.0115),(l*.03,y+.0145),(l*.046,y+.0095)],[.0006,.0026,.0024,.0004],0x8a5238,.45)
        olhar(s,0x160c08,1.,.003,.002,.0072);s.linha_boca(0x5a2a20,.0016,.8);s.traco([(-.012,y-.081),(0,y-.083),(.012,y-.081)],[.0004,.002,.0004],0xa0644a,.35);q=np.random.default_rng(4)
        for i in range(46): xx=(q.random()-.5)*.09;yy=y-.014-q.random()*.018;s.traco([(xx,yy),(xx+.0006,yy)],.001,0xa86a44,.45,3)
        for l in(-1,1): s.traco([(l*.064,y-.02),(l*.066,y-.045),(l*.062,y-.062)],[.0004,.006,.0006],0x5a3418,.55) # costeleta
    s.rosto(pele,pinta,boca=0xb86a58,rubor=.65,liso=1.);s.olhos(0x5a6a34,gr=1.22,branco=0xd6cec4)
    x,y,z=s.v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];ix,_=maos(s);m=np.zeros(NB,bool);m[ix]=1;m|=(ax>J['Hand'][0]-.03);pele_corpo(s,m,pele)
    s.casca('couro',((T+braco(s)>.5)&(y<J['C_Neck'][1])&(y>1.05)&(ax<J['Hand'][0]-.02)),.008,couro(0x6a4426,60),.004,liso=4);s.casca('couro',(perna(s)>.3)&(y<1.16)&(y>.25)|((T>.5)&(y<1.16)&(y>1.0)),.006,couro(0x4a3524,60),liso=2)
    peito(s,1.12,J['C_Neck'][1]-.02,J['UpperArm'][0]*.8,.014,0x4c5a26,g='couro',liso=5)
    for i in range(6): p=s.rente(A([[0,1.18+i*.052,-.16]]),.019)[0][0];s.bola('ouro',p,(.0075,.0075,.005),A([.9]*3),None,8,4)
    for l in(-1,1):
        linha(s,[(l*.014,1.52,-.15),(l*.014,1.33,-.16),(l*.014,1.14,-.14)],.0028,.018);linha(s,[(l*.05,1.5,-.14),(l*.08,1.4,-.14),(l*.06,1.3,-.15),(l*.09,1.2,-.12)],.0024,.018)
        ombreira(s,l,2,.078,0x5a3a20,borda='ouro',h=.0125);bracadeira(s,0x5a3820,a=.18,b=.93,lac=6)
    tira(s,[(.16,1.56,-.02),(.09,1.44,-.16),(-.03,1.29,-.17),(-.14,1.15,-.08)],.04,cor=0x3c2414,off=.027);tira(s,[(.16,1.56,.03),(.09,1.44,.13),(-.03,1.29,.13),(-.14,1.15,.08)],.04,cor=0x3c2414,off=.022)
    V=manto(s,1.05,.2,friso='ouro',tom=.95);broche(s,.075,1.5,.024,0x7ac060)
    for l in(-1,1): aba(s,1.12,.7,l*.4,l*1.5,.075,cor2=.9,ponta=.1,onda=.006,off=.018);aba(s,1.12,.62,l*1.45,l*3.14,.09,cor2=.8,ponta=.06,onda=.007,off=.016)
    cinto(s,1.12,.075,cor=0x4a2c16,off=.03,fiv=None,furos=8);fivela(s,1.12,1.15,rgb(0x8a6a34),'ouro',.04)
    for p,q in(((-.16,1.05,-.05),(.04,.05,.034)),((.13,1.05,-.09),(.032,.04,.028)),((.17,1.05,.02),(.034,.044,.036))): c=s.rente(A([p]),.05)[0][0];s.bola('couro',c,q,rgb(0x6a4424),None,9,7);s.bola('ouro',c+A([0,.004,-q[2]]),(.007,.007,.005),A([.9]*3),None,7,4)
    bota(s,.34,0x4a2e1a,tiras=3,ctira=0x2a180c)
    curto(s,comp=.8,camadas=7,cach=.0085,volta=.3,alto=.015,larg=.0125,sobe=.024,seed=9,fim=(.07,.062,.036,-.03,-.055,-.085,-.095),tom=(.75,1.35));curto(s,comp=.6,camadas=6,cach=.011,volta=-.4,alto=.027,larg=.0115,sobe=.022,seed=21,fim=(.068,.058,.03,-.035,-.06,-.085,-.095),tom=(.8,1.4));s.salva()
def sombrio():
    s=Gente('sombrio',**P['sombrio']);pele=0x82789e;J=s.J;AC=rgb(0x4a4668);r=s.r;R_=lambda a,b:a+(b-a)*r.random();hz=J['C_Head'][2]
    def pinta(s):
        y=s.ey
        for l in(-1,1):
            s.traco([(l*.0105,y+.0105),(l*.027,y+.0185),(l*.045,y+.027),(l*.062,y+.0255)],[.0036,.0064,.0046,.0004],0xd0c8dc,.9,40);s.traco([(l*.012,y+.004),(l*.0165,y+.0105),(l*.03,y+.0135),(l*.05,y+.011)],[.0008,.005,.005,.0006],0x2a1c3c,.65)
            s.traco([(l*.034,y-.012),(l*.036,y-.034),(l*.031,y-.056)],[.0018,.0042,.0003],0xa01c38,.85);s.traco([(l*.045,y-.012),(l*.048,y-.026)],[.0014,.0003],0xa01c38,.8);s.traco([(l*.058,y-.022),(l*.047,y-.045),(l*.034,y-.064)],[.0004,.005,.0006],0x4a4064,.45)
        olhar(s,0x0c0612,1.,.0038,.006,.0056);s.linha_boca(0x2a1428,.0018,.9);s.traco([(0,y+.036),(0,y+.054)],[.0004,.0034],0xa040e0,.9);s.traco([(0,y+.054),(0,y+.066)],[.0034,.0003],0xa040e0,.9)
        for l in(-1,1): s.traco([(l*.007,y+.042),(l*.012,y+.053),(l*.007,y+.063)],[.0003,.0016,.0003],0xa040e0,.85)
    s.rosto(pele,pinta,boca=0x5c3a5c,rubor=.1,liso=.9);s.olhos(0xe02434,gr=1.2,branco=0xc8c0cc)
    x,y,z=s.v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];ix,_=maos(s);m=np.zeros(NB,bool);m[ix]=1;m|=(ax>J['Hand'][0]-.03);pele_corpo(s,m,pele)
    s.casca('pano',((T+braco(s)>.5)&(y<J['C_Neck'][1])&(y>1.05)&(ax<J['Hand'][0]-.01)),.006,tecido(.28),.003,liso=2);s.casca('couro',(perna(s)>.3)&(y<1.16)&(y>.3)|((T>.5)&(y<1.16)&(y>1.0)),.0045,couro(0x14121e,90))
    peito(s,1.13,J['C_Neck'][1]-.02,J['UpperArm'][0]*.84,.0145,AC,dec=(1.53,.7),quilha=.01)
    for l in(-1,1):
        linha(s,[(l*.012,1.45,-.16),(l*.05,1.52,-.13),(l*.11,1.55,-.07)],.0042,.0225);linha(s,[(0,1.33,-.16),(l*.05,1.36,-.15),(l*.1,1.33,-.12),(l*.145,1.4,-.06)],.004,.021);linha(s,[(l*.03,1.43,-.16),(l*.045,1.38,-.15),(l*.02,1.27,-.16),(l*.05,1.17,-.13)],.0032,.021);linha(s,[(0,1.24,-.15),(l*.06,1.21,-.14),(l*.12,1.24,-.08)],.003,.02)
        ombro(s,l,4,1.24,AC,.0044,'ouro',3,a0=1.8);punho(s,l,AC,.0042,'ouro',1.25,3);perna_(s,l,AC,.0042,'ouro',k=1.2);quadril_(s,l,((.95,1.8,.82,.032),(.42,1.1,.86,.038)),AC*.85,.0042,'ouro')
    p=s.rente(A([[0,1.415,-.16]]),.032)[0][0]; # losango de cristal no peito
    t=np.linspace(0,2*np.pi,7);s.tubo('ouro',A([p+A([np.sin(a)*.03,np.cos(a)*.042,0]) for a in t]),.006,A([.95]*3),6,s.fixo(np.zeros((7,3)),'C_UpperChest'));s.bola('olho',p+A([0,0,-.004]),(.019,.03,.012),rgb(0x9a3af0),None,6,5)
    for l in(-1,1):
        for i in range(3): a=l*(1.05+.42*i);cone(s,'metal',p+A([np.sin(a)*.034,np.cos(a)*.042,.004]),A([np.sin(a),np.cos(a),-.1]),.045,.0065,rgb(0x8a5ac8),s.fixo(p[None],'C_UpperChest'))
    g=gola(s,.06,.03,'couro',0x1a1626,.5,ry=.098,rz=.092,tras=1.1);s.tubo('ouro',g[-1],.0042,A([.95]*3),6)
    for l in(-1,1): aba(s,1.12,.3,l*.5,l*1.4,.085,cor2=.75,ponta=.16,onda=.007,off=.016);aba(s,1.12,.2,l*1.3,l*2.3,.1,cor2=.65,ponta=.12,onda=.009,off=.014);aba(s,1.12,.18,l*2.2,l*3.14,.1,cor2=.6,ponta=.1,onda=.009,off=.012)
    aba(s,1.12,.5,-.3,.3,.045,cor2=.85,ponta=.32,k=15,off=.026,onda=.002);cinto(s,1.13,.06,cor=0x1c1626,off=.03,fiv=None,furos=0);cinto(s,1.13,.012,g='ouro',cor=0xffffff,off=.035,fiv=None,furos=0);fivela(s,1.13,1.15,rgb(0x5a30a0),'ouro',.042);bota(s,.34,0x14111c,tiras=2,ctira=0x2c2440)
    # cabelo branco comprido, todo para trás
    s.couro_cab([(0,.07),(.35,.075),(.7,.07),(1.1,.047),(1.5,.02),(2.2,-.03),(3.15,-.06)],.003,.6);lh=lambda a:s.ey+np.interp(abs(a),[0,.2,.5,.85,1.3],[.058,.066,.07,.054,.026])
    for cam in range(5):
        n=[34,32,28,24,20][cam];ex=.0042*cam
        for i in range(n):
            a=((i+.5*(cam%2))/(n-1)-.5)*2*1.3+R_(-.03,.03);b=A([np.sin(a)*.09,lh(a)+R_(-.003,.01)+cam*.004,hz-np.cos(a)*.09]);md=A([np.sin(a)*.08,max(b[1],s.ey+.072)+.05*np.cos(a*.8),hz-np.cos(a)*.03+.018]);w=R_(-.02,.02);L=R_(1.12,1.3)
            s.carta([b,b*.5+md*.5+A([0,.012,-.005]),md,A([np.sin(a)*.09,s.ey+.04,hz+.09-abs(np.sin(a))*.035]),A([np.sin(a)*.1,J['C_Neck'][1],hz+.11-abs(np.sin(a))*.03]),A([np.sin(a)*.13+w,1.4,.125+R_(0,.02)]),A([np.sin(a)*.14-w,L,.14+R_(0,.02)])],R_(.0115,.0165),int(r.integers(0,3)),R_(.95,1.25),22,off=[.001,.009+ex,.013+ex,.011+ex,np.nan,np.nan,np.nan],W=None or s.solta(curva(A([b,b*.5+md*.5,md,md+A([0,-.08,.06]),A([0,J['C_Neck'][1],hz]),A([0,1.4,.12]),A([0,L,.14])]),22)),abre=.15,arq=.2,**(dict(v0=.9,v1=.0) if cam<3 else dict(v1=.95)))
    for l in(-1,1):
        for i in range(16): u=i/15;w=R_(-.012,.012);a=.6+.55*u;b=A([l*np.sin(a)*.088,lh(a),hz-np.cos(a)*.09]);q=[b,b+A([l*.014,-.012,.006]),A([l*(.082+.004*u),s.ey+.005,hz-.066+.016*u]),A([l*(.1+.01*u),J['C_Neck'][1]-.01,-.07]),A([l*(.12-.02*u)+w,1.45,-.15-.012*u]),A([l*(.11-.01*u)-w,R_(1.24,1.34),-.175])];s.carta(q,R_(.0095,.0145),int(r.integers(0,3)),R_(.95,1.25),22,W=s.solta(curva(q,22)),abre=-.35,gira=R_(-.4,.4),arq=.28)
    # chifres curvos para trás
    for l in(-1,1):
        b=s.rente(A([[l*.052,s.ey+.085,hz-.045]]),-.004)[0][0];q=curva([b,b+A([l*.02,.05,-.012]),b+A([l*.045,.1,.012]),b+A([l*.04,.145,.055]),b+A([l*.018,.165,.095])],16);t=np.linspace(0,1,16);s.tubo('couro',q,.0165*(1-t)**.7+.0008,np.stack([.10+.05*np.sin(t*60)]*3,-1)*A([1,.92,1.15]),9,s.fixo(q,'C_Head'));s.tubo('ouro',q[2:4],.0172,A([.95]*3),9,s.fixo(q[2:4],'C_Head'))
    s.salva()
if __name__=='__main__':
    import sys
    for n in sys.argv[1:] or ['humano','pequenino','sombrio']: globals()[n]()
