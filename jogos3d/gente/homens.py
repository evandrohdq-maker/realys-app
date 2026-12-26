# Orc e Anão, seguindo as pinturas.
from armadura import *
FER,OSS=rgb(0x7d838e),rgb(0xd8ccb0)
def base_escura(s,cor_c=0x1c1a1c,pano=.3,manga=True,pan_g='couro'):
    x,y,z=s.v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];s.casca('couro',(perna(s)>.3)&(y<1.16)&(y>.3)|((T>.5)&(y<1.16)&(y>1.0)),.0045,couro(cor_c,90))
    s.casca(pan_g,((T+(braco(s) if manga else 0)>.5)&(y<s.J['C_Neck'][1])&(y>1.05)&(ax<(s.J['Hand'][0]-.01 if manga else s.J['UpperArm'][0]*.9))),.006,couro(cor_c,70) if pan_g=='couro' else tecido(pano),.003,liso=2)
def orc():
    s=Gente('orc',**P['orc']);pele=0x6b8a3e;TT=0x2c3a18;J=s.J;r=s.r
    def pinta(s):
        y=s.ey
        for l in(-1,1):
            s.traco([(l*.010,y+.0075),(l*.024,y+.0125),(l*.042,y+.0205),(l*.058,y+.0165)],[.006,.0095,.0065,.0006],0x0e0c0a,.92,40);s.traco([(l*.009,y+.004),(l*.0125,y+.015),(l*.011,y+.028)],[.0006,.0026,.0004],0x33441c,.75);s.traco([(l*.018,y-.03),(l*.03,y-.045),(l*.036,y-.066)],[.0005,.0036,.0006],0x3c5020,.6);s.traco([(l*.018,y-.010),(l*.032,y-.0145),(l*.05,y-.009)],[.0005,.0024,.0004],0x3c5020,.6)
            s.traco([(l*.03,y+.045),(l*.012,y+.0465),(0,y+.0445)],[.0004,.0018,.0016],0x3c5020,.6)
        olhar(s,0x080806,.95,.0032);s.linha_boca(0x141a0c,.0022,.85);s.traco([(-.05,y+.04),(-.043,y+.012),(-.04,y-.018),(-.033,y-.04)],[.0005,.003,.0026,.0004],0xb4c48c,.7);s.traco([(.03,y-.004),(.05,y-.024),(.062,y-.03)],[.0004,.002,.0004],0xb4c48c,.55)
        q=np.random.default_rng(2) # barbicha
        for i in range(150): x=(q.random()-.5)*.042;h=y-.083-q.random()*.026;s.traco([(x,h),(x*1.02+.001,h-.013)],[.0011,.0003],0x0e0c0a,.8,4)
    s.rosto(pele,pinta,boca=0x4c5a30,rubor=.12,liso=.55);s.olhos(0xe08a18,branco=0xd8cfae)
    v=s.v;x,y,z=v.T;ax=np.abs(x);T=tronco(s)+s.w[:,4];corpo_nu(s,((T+braco(s)>.5)&(y>1.08)&(y<J['C_Neck'][1]+.03)),pele,lambda p,c:c)
    for l in(-1,1): # presas que sobem do queixo
        p=A([l*.024,s.ey-.073,0]);q=v[(np.abs(v[:,0]-p[0])<.005)&(np.abs(v[:,1]-p[1])<.005)];zf=q[:,2].min() if len(q) else -.115;s.tubo('olho',curva([(p[0],p[1]-.006,zf+.004),(p[0]*1.08,p[1]+.010,zf-.007),(p[0]*1.16,p[1]+.030,zf-.003)],8),np.linspace(.0062,.0007,8),rgb(0xe8dcbc),8,s.fixo(np.zeros((8,3)),'C_Head'))
    s.casca('couro',(perna(s)>.25)&(y<1.13)&(y>.25)|((T>.5)&(y<1.13)&(y>1.0)),.007,couro(0x231d1a,50),liso=2);peito(s,1.09,1.44,J['UpperArm'][0]*.8,.010,0x2c2522,g='couro',liso=4)
    for i in range(4): tira(s,[(-.15,1.13+i*.052,-.05),(0,1.115+i*.052,-.17),(.15,1.13+i*.052,-.05)],.046,cor=0x3a302a if i%2 else 0x2e2622,off=.017-i*.001,esp=.2)
    # faixa vermelha atravessada
    for off,dx in((.03,0),(.034,.035)): 
        for P_ in([(.19+dx*.4,1.6,-.02),(.12+dx,1.47,-.15),(.0+dx,1.3,-.17),(-.13+dx,1.13,-.12)],[(.19,1.6,.02),(.12,1.46,.13),(.0,1.3,.14),(-.13,1.13,.09)]): Q,n=s.rente(curva(P_,24),off);s.tubo('pano',Q,.05,A([1,1,1.])*(.95 if dx==0 else .7),8,None,.2,n)
    for l in(-1,1): ombro(s,l,4,1.28,FER,.005,'metal',5,a0=1.8);punho(s,l,FER,.0045,'metal',1.25,4);perna_(s,l,FER*.9,.0045,'metal',k=1.2);quadril_(s,l,((.95,1.8,.86,.034),(.42,1.1,.9,.04)),FER*.8,.0045,'metal')
    cinto(s,1.13,.085,cor=0x1e1713,off=.03,fiv=None,furos=0);cinto(s,1.07,.035,g='metal',cor=0x8a8a92,off=.034,fiv=None,furos=0,torto=.02);p0=s.corte(1,1.13,braco(s)<.3)
    for a in(-1.5,-.95,-.5,0,.5,.95,1.5): d=A([np.sin(a),0,-np.cos(a)]);c=A([0,1.13,J['C_Hips'][2]]);p=c+d*(((p0-c)@d).max()+.05);k=1.35 if a==0 else 1;s.bola('metal',p,(.028*k,.04*k,.028*k),A([.75,.77,.82]),s.fixo(p[None],'C_Hips','C_Spine'),4,3)
    aba(s,1.1,.42,-.36,.36,.05,cor2=.85,ponta=.25,k=15,off=.045,onda=.004,des=False);aba(s,1.1,.46,2.6,3.68,.07,cor2=.7,ponta=.2,k=13,off=.03,onda=.006,des=False)
    bota(s,.34,0x241c18,tiras=2)
    # rabo de cavalo alto, preto, com anel; lados rentes
    hz=J['C_Head'][2];s.couro_cab([(0,.074),(.35,.077),(.7,.076),(1.1,.055),(1.5,.03),(2.2,.0),(3.15,-.03)],.0025,.5);tie=A([0,s.topo+.012,hz+.07]);R_=lambda a,b:a+(b-a)*r.random()
    for cam in range(3):
        for i in range(30): a=((i+.5*(cam%2))/29-.5)*2*2.6;b=A([np.sin(a)*.09,s.ey+np.interp(abs(a),[0,.7,1.3,2,2.6],[.075,.075,.045,.02,-.01])+R_(-.003,.006),hz-np.cos(a)*.092]);md=A([np.sin(a)*.07,max(b[1],s.ey+.08)+.03,hz-np.cos(a)*.035+.03]);s.carta([b,b*.5+md*.5,md,tie+A([np.sin(a)*.02,-.004,-np.cos(a)*.012])],R_(.011,.015),int(r.integers(0,3)),R_(.8,1.15),12,off=[.001,.006+cam*.004,.009+cam*.004,.012],arq=.15,**(dict(v0=.9,v1=.0) if cam==0 else dict(v1=.8)))
    s.tubo('ouro',tie+A([[np.cos(t)*.022,.012,np.sin(t)*.022] for t in np.linspace(0,6.283,15)]),.008,A([.9]*3),6,s.fixo(np.zeros((15,3)),'C_Head'))
    for i in range(64): t=i/64*6.283*5;q=.3+.7*(i/64);d=A([np.cos(t)*.016,0,np.sin(t)*.016])*q;L=R_(.42,.62);w=R_(-.05,.05);P_=[tie+d,tie+d*1.6+A([0,.065,.012]),tie+d*3+A([w*.4,.075,.075]),tie+d*4+A([w,-.05,.15]),tie+d*4.4+A([w*1.6,-L*.55,.17]),tie+d*4+A([w*1.2,-L,.15])];s.carta(P_,R_(.018,.026),int(r.integers(0,4)),R_(.75,1.25),18,W=s.solta(curva(P_,18)),abre=.2,arq=.3,gira=R_(-.8,.8))
    for l in(-1,1): i=np.argmax(np.where((s.w[:,5]>.6)&(v[:,1]<s.ey-.012)&(v[:,1]>s.ey-.05),x*l,-9));c=v[i]+A([0,-.006,0]);s.tubo('ouro',A([c+A([0,np.cos(t)*.013,np.sin(t)*.013]) for t in np.linspace(0,6.283,13)]),.0022,A([.9]*3),5,s.fixo(np.zeros((13,3)),'C_Head'))
    s.salva()
def anao():
    s=Gente('anao',**P['anao']);pele=0xd89a74;J=s.J;r=s.r;BR=rgb(0xa39a8c);R_=lambda a,b:a+(b-a)*r.random()
    def pinta(s):
        y=s.ey;q=np.random.default_rng(4)
        for l in(-1,1):
            s.traco([(l*.010,y+.010),(l*.025,y+.0155),(l*.043,y+.0225),(l*.06,y+.0165)],[.007,.011,.008,.0008],0x7a3412,.95,40)
            for i in range(60): u=q.random();xx=.011+.05*u;yy=y+np.interp(u,[0,.4,.75,1],[.010,.0165,.0225,.0165]);s.traco([(l*xx,yy-.003),(l*(xx+.004),yy+.006)],[.0012,.0003],0x9c4a1c,.8,4)
            s.traco([(l*.018,y-.011),(l*.032,y-.016),(l*.05,y-.010)],[.0005,.0026,.0004],0x8a4c34,.55);s.traco([(l*.052,y+.004),(l*.064,y+.010)],[.0014,.0003],0x8a4c34,.5);s.traco([(l*.053,y-.001),(l*.066,y-.002)],[.0014,.0003],0x8a4c34,.5)
        for h in(.047,.058): s.traco([(-.034,y+h),(0,y+h+.003),(.034,y+h)],[.0003,.0014,.0003],0x9a5a40,.5)
        olhar(s,0x140a08,.95,.003);s.traco([(.036,y+.045),(.043,y+.018),(.046,y-.022)],[.0004,.0026,.0004],0xecc0a4,.7)
    s.rosto(pele,pinta,boca=0xa05a48,rubor=.7,liso=.6);s.olhos(0x4a8ab8)
    ix,_=maos(s);m=np.zeros(NB,bool);m[ix]=1;m|=(np.abs(s.v[:,0])>J['Hand'][0]-.03);pele_corpo(s,m,pele);base_escura(s,0x33261e)
    peito(s,1.13,J['C_Neck'][1]-.02,J['UpperArm'][0]*.84,.016,BR)
    for l in(-1,1): linha(s,[(0,1.32,-.18),(l*.07,1.30,-.16),(l*.15,1.36,-.09)],.0055,.026);linha(s,[(0,1.22,-.18),(l*.07,1.2,-.16),(l*.14,1.23,-.09)],.0045,.024);linha(s,[(l*.02,1.4,-.17),(l*.08,1.44,-.15),(l*.15,1.5,-.08)],.0045,.026);ombro(s,l,4,1.3,BR,.0062,redondo=1.,base=1.05);punho(s,l,BR,.0058,k=1.15);perna_(s,l,BR,.0056,k=1.25);quadril_(s,l,((.95,1.8,.82,.034),(.42,1.1,.86,.042)),BR*.85,.0056);o=J['UpperArm'];p=s.rente(A([[l*.15,1.5,-.12]]),.045)[0][0];s.bola('ouro',p,(.032,.032,.014),A([.95]*3),None,6,5);s.bola('metal',p+A([0,0,-.006]),(.02,.02,.012),BR*.7,None,6,5)
    # gola de pele de urso
    pelo(s,lambda u,t:((lambda a:(A([np.sin(a)*(.15+.03*t),J['C_Neck'][1]-.028-.05*abs(np.sin(a))-.02*t,J['C_Neck'][2]+.012-np.cos(a)*(.115+.02*t)]),A([np.sin(a),.75,-np.cos(a)])))(.75+u*4.78)),420,.055,(0x6a5a4a,0xcabaa4),.0125)
    cinto(s,1.13,.1,cor=0x3c2416,off=.032,fiv=None,furos=0)
    for yy in(1.085,1.175): cinto(s,yy,.014,g='ouro',cor=0xffffff,off=.036,fiv=None,furos=0)
    fivela(s,1.13,1.75,BR*.7,off=.055);tira(s,[(.17,1.57,-.03),(.08,1.42,-.17),(-.05,1.27,-.18),(-.16,1.15,-.08)],.045,cor=0x4a2c18,off=.034)
    for a0,a1,y1 in((-.5,.5,.6),(.45,1.6,.5),(-1.6,-.45,.5),(1.55,3.14,.46),(-3.14,-1.55,.46)): aba(s,1.1,y1,a0,a1,.06,cor2=.8,ponta=.08,onda=.004,off=.022,k=13,m=16)
    bota(s,.36,0x34241a,tiras=2,ctira=0x5a3a22)
    hz=J['C_Head'][2];s.couro_cab([(0,.068),(.3,.069),(.6,.066),(1.0,.045),(1.4,.02),(2.2,-.03),(3.15,-.06)],.0025,.5) # cabelo para trás, curto dos lados
    for cam in range(4):
        n=[30,28,24,20][cam];ex=cam*.0045
        for i in range(n):
            a=((i+.5*(cam%2))/(n-1)-.5)*2*1.35;b=A([np.sin(a)*.092,s.ey+np.interp(abs(a),[0,.4,.8,1.35],[.062,.066,.056,.018])+R_(-.003,.008)+cam*.003,hz-np.cos(a)*.094]);md=A([np.sin(a)*.08,max(b[1],s.ey+.075)+.045*np.cos(a*.8),hz-np.cos(a)*.03+.02]);w=R_(-.02,.02)
            q=[b,b*.5+md*.5+A([0,.014,-.006]),md,A([np.sin(a)*.082,s.ey+.045,hz+.095-abs(np.sin(a))*.03]),A([np.sin(a)*.09,s.ey-.03,hz+.115-abs(np.sin(a))*.03]),A([np.sin(a)*.1+w,s.ey-.12-.05*r.random(),hz+.12])];s.carta(q,R_(.012,.017),int(r.integers(0,3)),R_(.85,1.2),18,off=[.001,.012+ex,.015+ex,.012+ex,np.nan,np.nan],W=s.solta(curva(q,18)),abre=.1,arq=.2,**(dict(v0=.92,v1=0.) if cam<2 else dict(v1=.9)))
    # barba grande: camadas que saem do rosto, bigode grosso e três tranças com anéis
    sup=lambda xx,yy:(lambda q:q[:,2].min() if len(q) else -.1)(s.v[(np.abs(s.v[:,0]-xx)<.007)&(np.abs(s.v[:,1]-yy)<.007)&(s.w[:,5]>.3)]);y=s.ey
    s.casca('cabelo',(s.w[:,5]+s.w[:,4]>.7)&(s.v[:,2]<hz+.012)&(s.v[:,1]<y-.03-.0*x_(s))&(s.v[:,1]>y-.135)&~((np.abs(s.v[:,0])<.026)&(s.v[:,1]>y-.081)&(s.v[:,1]<y-.052))&(s.v[:,1]<y-.018-.30*np.maximum(0,.062-np.abs(s.v[:,0]))),.004,lambda p,c:np.full(p.shape,.55)*(1+.25*np.sin(p[:,0]*900))[:,None])
    for cam in range(6):
        for i in range(34):
            u=((i+.5*(cam%2))/33-.5)*2;xx=u*(.078-.006*cam);yy=y-.035-.052*(1-abs(u)**2.2)-.006*cam-R_(0,.008) if abs(u)>.36 else y-.088-.005*cam-R_(0,.006);z0=sup(xx,yy);L=(.36+.1*(1-abs(u)))*(1-.09*cam)*R_(.88,1.05);b=A([xx,yy,z0+.002]);ou=A([np.sign(u)*abs(u)*.035,0,-.03-.012*(5-cam)*.5])
            q=[b,b+ou*.55+A([0,-.028,0]),b+ou*1.25+A([-u*.004,-.09,-.012]),b+ou*1.2+A([-u*.022+R_(-.012,.012),-L*.62,-.026]),b+ou*.9+A([-u*.045+R_(-.014,.014),-L,-.02])];s.carta(q,R_(.013,.019),int(r.integers(0,3)),R_(.72,1.2),16,W=barba_(s,curva(q,16)),abre=-.25,arq=.3,gira=R_(-.35,.35))
    for l in(-1,1):
        for i in range(16): b=A([l*R_(.003,.02),y-.0525-R_(0,.009),0]);b[2]=sup(b[0],b[1])-.002;w=R_(-.006,.006);q=[b,b+A([l*.018,-.002,-.012]),b+A([l*.04,-.022+w,-.012]),b+A([l*(.052+w),-.075,-.008]),b+A([l*(.05+w*2),-.14-R_(0,.03),-.022])];s.carta(q,R_(.008,.0125),int(r.integers(0,2)),R_(.9,1.3),14,W=barba_(s,curva(q,14)),abre=-.4,arq=.4,gira=R_(-.3,.3))
    for xx,L,rr in((0,.46,.0155),(-.052,.38,.0125),(.052,.38,.0125)):
        b=A([xx,y-.12,sup(xx*.6,y-.09)-.052]);q=[b,b+A([xx*.25,-.1,-.016]),b+A([xx*.3,-L*.6,-.018]),b+A([xx*.2,-L,-.008])];W_=barba_(s,curva(q,30));t=np.linspace(0,1,30);Q0=curva(q,30)
        for j in range(3): f=t*(L*74)+j*2.094;k=1-.45*t;Q=Q0+np.stack([np.sin(f)*rr*1.05*k,0*t,np.cos(f*2)*rr*.5*k-.004],-1);s.tubo('cabelo',Q,rr*k,np.repeat((.7+.2*np.cos(f))[:,None],3,1),6,W_)
        for tt in(.42,.9): i=int(tt*29);s.tubo('ouro',A([Q0[i]+A([0,.014,-.004]),Q0[i]-A([0,.014,.004])]),rr*(1-.45*tt)*2.3,A([.92]*3),10,np.repeat(W_[i:i+1],2,0))
    s.salva()
x_=lambda s:0
def barba_(s,P): # barba acompanha a cabeça em cima e o peito embaixo
    f=ss(s.J['C_Neck'][1]+.05,s.J['C_Neck'][1]-.2,P[:,1])*.75;W=np.zeros((len(P),18));W[:,5]=1-f;W[:,3]=f;return W
if __name__=='__main__':
    import sys
    for n in sys.argv[1:] or ['orc','anao']: globals()[n]()
