from esc import *
R=np.random.default_rng(5)
def cab_felino(w,b=0.,):
    a=np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1)
    d=eli(w,(0,.01,.0),(.158,.142,.155));d=su(d,cap(w,(0,-.03,.09),(0,-.05,.195),.088,.066),.05);d=su(d,eli(a,(.095,-.03,.055),(.062,.07,.08)),.04)
    d=su(d,cap(w,(0,.055,.105),(0,-.002,.222),.044,.034),.03);d=su(d,eli(a,(.038,-.056,.208),(.044,.037,.044)),.014);d=su(d,eli(w,(0,-.112,.165),(.046,.034,.054)),.025)
    d=su(d,cap(a,(.022,.075,.138),(.112,.082,.088),.021,.02),.022);d=ss(d,eli(a,(.07,.032,.152),(.036,.025,.034)),.014)
    d=ss(d,cap(a,(0,-.083,.27),(.08,-.07,.14),.011,.006),.007);d=ss(d,cap(w,(0,-.03,.262),(0,-.08,.262),.004,.004),.006);d=su(d,eli(w,(0,-.018,.252),(.034,.021,.02)),.008);d=ss(d,eli(a,(.017,-.022,.274),(.008,.006,.012)),.004)
    return d
def orelha(w,c,r,inc=0.,oco=.62):
    a=np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1)-A(c);s,co=np.sin(inc),np.cos(inc);a=np.stack([a[...,0]*co-a[...,1]*s,a[...,0]*s+a[...,1]*co,a[...,2]],-1);return ss(eli(a,(0,0,0),r),eli(a,(0,-.005,r[2]*.85),A(r)*A([oco,oco+.1,.9])),.01)
def ponta(w,c,h,r,inc=.25): # orelha pontuda
    a=np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1)-A(c);t=(np.sin(inc),np.cos(inc));y=a[...,0]*t[0]+a[...,1]*t[1];x=a[...,0]*t[1]-a[...,1]*t[0];k=np.clip(y/h,0,1);rr=r*(1-k**1.4)*(.8+.6*np.sin(np.minimum(1,k*1.4+.2)*np.pi));dz=a[...,2];e=np.sqrt(x**2+(dz*2.4)**2+ (np.minimum(y,0))**2+np.maximum(y-h,0)**2)-rr
    o=np.sqrt(x**2+((dz-.03)*1.9)**2)-rr*.62;return ss(e*.6,np.maximum(o*.6,.02-y),.008)
def fecha(B,nome,k,fcab,cor,pelo,lo,hi,h=.0115,junta=.045):
    cab=A(k['cab'],float)
    def f(p):
        d=corpo(p,k);m=p[...,2]>.2;hh=np.where(m,fcab(p-cab),9.);return su(d,hh,junta)
    B.sdf('pelo',f,lo,hi,h,cor,pelo);return f
def chamas(B,base,dirs,l0,l1,larg,n=16):
    for b,d,l in zip(base,dirs,np.linspace(l0,l1,len(base))):
        d=A(d,float);d/=np.linalg.norm(d);up=A([0,1.,0]);j=R.normal(0,.12,3);l=l*(.7+.6*R.random());c=[b,A(b)+(d+j*.4)*l*.35,A(b)+(d*.75+up*.35+j)*l*.75,A(b)+(d*.55+up*.8+j*1.6)*l*1.05]
        B.tubo('chama',c,[larg*.55,larg,larg*.62,.001],rgb(0xffffff),8,n,.55)
def cauda(B,pts,r,cor,nome='pelo',pl=.03,n=26): B.tubo(nome,pts,r,cor,14,n,1.)
# 1 ─ FOGO
def fogo():
    B=Bicho();k=dict(cab=(0,1.1,.66),w=1.06,pata=1.18,H=.79,corc=.12);cb=A(k['cab'],float)
    fc=lambda w:palpebra(su(cab_felino(w*.93)/.93,orelha(w,(.122,.142,-.01),(.05,.055,.028),.45),.015),w,(.071,.036,.122),.031,(.34,-.02,1))
    c1,c2,c3=rgb(0x7a2410),rgb(0xc85a1c),rgb(0xf2a040)
    def racha(v): return np.abs(np.sin(v[:,2]*13+2.2*np.sin(v[:,1]*9+v[:,0]*5))+.8*np.sin(v[:,1]*15+2*np.sin(v[:,2]*11)))
    def cor(v,n,ao):
        c=mix(np.broadcast_to(c2,v.shape),c1,sm(.0,.9,n[:,1])*.75);c=mix(c,c3,np.maximum(sm(.2,-.7,n[:,1])*.8,sm(.13,.3,v[:,2]-cb[2])*sm(.05,-.08,v[:,1]-cb[1])*.9));c=mix(c,rgb(0x1c0e0a),sm(.42,.1,v[:,1])*.95);w=v-cb
        c=mix(c,rgb(0x2a0d08),sm(.028,.012,np.abs(w[:,0]))*sm(.225,.24,w[:,2])*sm(-.05,-.03,w[:,1]));c=mix(c,rgb(0x240c08),np.exp(-((np.abs(w[:,0])-.07)**2+(w[:,1]-.03)**2)/.0011)*(w[:,2]>.06)*.85);return c*(.35+.7*ao)[:,None]
    def pl(v,n):
        w=v-cb;l=np.where(v[:,2]>.55,.018,.03);l=np.where(w[:,2]>.12,.006,l);l=np.where(v[:,1]<.2,.007,l);return np.stack([l,np.full(len(v),.9)],-1)
    fecha(B,'fogo',k,fc,cor,pl,(-.5,-.01,-.75),(.5,1.45,1.02))
    # juba: camada de pelo comprido + línguas de fogo
    b=[];d=[]
    for an in range(3):
        for i in range(24-an*3):
            a=(i+an*.5)/(24-an*3)*2*np.pi;r=.15+an*.022;x,y=np.sin(a)*r,np.cos(a)*r*1.1;b.append(cb+A([x,y-.03,-.02-an*.085]));d.append([np.sin(a)*1.,np.cos(a)*.75-.1,-.55-an*.25])
    chamas(B,b,d,.2,.33,.05)
    b=[];d=[]
    for i in range(16): z=.4-i*.062;y=1.03-.1*sm(.2,-.3,z);b.append([R.normal(0,.02),y,z]);d.append([R.normal(0,.2),.9,-.8])
    chamas(B,b,d,.24,.1,.036)
    t=curva([(0,.86,-.6),(0,.78,-.86),(0,.86,-1.08),(.03,1.08,-1.16)],12);B.tubo('pelo',t,[.05,.042,.036,.04],lambda u,V:mix(np.broadcast_to(c1,V.shape),c3,u),14,40,pl=[.03,.03,.04,.05])
    chamas(B,[t[-1]+R.normal(0,.02,3) for _ in range(16)],[[R.normal(0,.6),.7,-.4+R.normal(0,.5)] for _ in range(16)],.2,.36,.052)
    for s in (-1,1):
        chamas(B,[[s*.19,.17+.02*i,-.55+.03*i] for i in range(4)]+[[s*.19,.2,.27]]*3,[[s*.3,.5,-.9]]*7,.1,.16,.024)
        olho(B,cb+A([s*.071,.036,.122]),.031,(s*.2,-.04,1),0xffb000)
    garras(B,k,rgb(0x1a1210)*1.5);return B
# 2 ─ GELO
def gelo():
    B=Bicho();k=dict(cab=(0,1.12,.7),w=1.14,pata=1.24,H=.8,corc=.2,r=1.04,pesc=1.12);cb=A(k['cab'],float)
    def fc(w):
        w=w*.92;a=np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1);d=eli(w,(0,.01,.0),(.155,.14,.15));d=su(d,cap(w,(0,-.03,.08),(0,-.055,.27),.082,.05),.05);d=su(d,eli(a,(.1,-.035,.03),(.066,.075,.085)),.04);d=su(d,cap(w,(0,.05,.1),(0,-.012,.29),.04,.03),.03)
        d=su(d,cap(w,(0,-.095,.08),(0,-.1,.225),.045,.032),.02);d=ss(d,cap(a,(0,-.082,.32),(.075,-.068,.13),.011,.006),.007);d=su(d,cap(a,(.02,.074,.13),(.11,.09,.085),.02,.02),.022);d=ss(d,eli(a,(.066,.034,.148),(.034,.023,.034)),.014);d=su(d,eli(w,(0,-.018,.315),(.03,.022,.022)),.008);d=ss(d,eli(a,(.015,-.02,.337),(.008,.007,.012)),.004);return palpebra(su(d,ponta(w,(.085,.09,-.03),.17,.052,.3),.02),w,(.066,.036,.118),.03,(.36,-.02,1))/.92
    def cor(v,n,ao):
        w=v-cb;c=mix(np.broadcast_to(rgb(0xdceaf6),v.shape),rgb(0x5f8fc0),sm(.15,.95,n[:,1]+(rui(v,7,2)-.5)*.6)*.8);c=mix(c,rgb(0x3f6fa6),sm(.2,.0,np.abs(w[:,0]))*sm(.0,.12,w[:,1])*(w[:,2]>-.1)*.75);c=mix(c,rgb(0x8fc4ec),sm(.35,.05,v[:,1])*.5)
        c=mix(c,rgb(0x101a2a),sm(.034,.02,np.abs(w[:,0]))*sm(.325,.34,w[:,2])*sm(-.05,-.035,w[:,1]));c=mix(c,rgb(0x1a2c48),np.exp(-((np.abs(w[:,0])-.072)**2+(w[:,1]-.036)**2)/.001)*(w[:,2]>.06)*.85);return c*(.42+.62*ao)[:,None]
    def pl(v,n):
        w=v-cb;l=.055+.05*sm(.35,.55,v[:,2])*sm(.12,-.05,w[:,2]);l=np.where(w[:,2]>.0,.03,l);l=np.where(w[:,2]>.1,.01,l);l=np.where(v[:,1]<.25,.022,l);l=np.where((w[:,1]>.1)&(w[:,2]>-.15),.01,l);return np.stack([l,np.full(len(v),1.)],-1)
    fecha(B,'gelo',k,fc,cor,pl,(-.55,-.01,-.8),(.55,1.55,1.1))
    t=curva([(0,.86,-.6),(0,.86,-.84),(0,.74,-1.06),(0,.72,-1.24)],12);B.tubo('pelo',t,[.06,.1,.115,.05,.004],lambda u,V:mix(np.broadcast_to(rgb(0x7fb0dc),V.shape),rgb(0xeef8ff),u),22,46,pl=[.05,.09,.1,.07,.02])
    def cr(b,d,l,r):
        d=A(d,float);d/=np.linalg.norm(d);b=A(b,float);B.tubo('cristal',[b,b+d*l*.35,b+d*l*.72,b+d*l],[r*.8,r,r*.8,.001],rgb(0x9fdcff),6,5)
    for i in range(9): # crista de cristais nas costas
        z=.42-i*.115;h=.34*np.sin((i+1.3)/10.5*np.pi)+.08;y=1.0-.02*i
        cr((0,y-.02,z),(0,1,-.55),h,.045)
        for s in (-1,1): cr((s*.07,y-.03,z-.03),(s*.55,1,-.6),h*.66,.032);cr((s*.12,y-.07,z+.02),(s*1.,.8,-.5),h*.4,.022)
    for s in (-1,1): # chifres de gelo
        B.tubo('cristal',[cb+A([s*.07,.13,.03]),cb+A([s*.16,.26,-.03]),cb+A([s*.22,.36,-.15]),cb+A([s*.2,.5,-.2])],[.034,.03,.022,.001],rgb(0x9fdcff),6,12);cr(cb+A([s*.185,.3,-.07]),(s*.8,.7,.35),.14,.018)
        for j in range(3): cr((s*(.2+.02*j),.95-.06*j,.38-.07*j),(s,.75,-.3),.17-.03*j,.026)
        olho(B,cb+A([s*.0717,.039,.128]),.0326,(s*.2,-.04,1),0x20b0ff)
        B.tubo('liso',[cb+A([s*.036,-.085,.285]),cb+A([s*.036,-.12,.29]),cb+A([s*.034,-.145,.28])],[.01,.008,.001],rgb(0xf4f0e4),7,8)
    garras(B,k,rgb(0x22344e));return B
# 3 ─ NATUREZA
def natureza():
    B=Bicho();k=dict(cab=(0,.98,.72),w=1.22,pata=1.2,H=.76,corc=.26,r=1.12,pesc=1.25,casco=1);cb=A(k['cab'],float)
    def fc(w):
        a=np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1);d=eli(w,(0,.01,-.02),(.165,.165,.18));d=su(d,cap(w,(0,-.02,.08),(0,-.12,.36),.115,.07),.06);d=su(d,eli(a,(.11,-.06,.06),(.07,.09,.1)),.04);d=su(d,cap(w,(0,-.13,.1),(0,-.17,.29),.06,.04),.03);d=ss(d,cap(a,(0,-.165,.4),(.08,-.15,.12),.007,.004),.008)
        d=su(d,cap(w,(0,-.115,.36),(0,-.125,.405),.066,.07),.02);d=np.maximum(d,w[...,2]*.97-w[...,1]*.25-.445);d=ss(d,eli(a,(.027,-.122,.435),(.014,.02,.025)),.006);d=su(d,cap(a,(.03,.088,.15),(.12,.09,.085),.024,.022),.025);d=ss(d,eli(a,(.088,.04,.158),(.032,.023,.034)),.014);return palpebra(su(d,ponta(w,(.12,.1,-.05),.16,.055,.75),.02),w,(.094,.045,.124),.029,(.5,-.02,1))
    def musgo(v,n): return sm(.25,.62,n[:,1]*.8+(rui(v,11,3)-.5)*.9+(v[:,1]-.95)*.9)*sm(.35,.1,v[:,2]-cb[2])*(v[:,1]>.55)
    def cor(v,n,ao):
        w=v-cb;c=mix(np.broadcast_to(rgb(0x7a5230),v.shape),rgb(0x4a2e1a),rui(v,6,1));c=mix(c,rgb(0xa8794a),sm(.1,-.7,n[:,1])*.5);m=musgo(v,n);g=mix(np.broadcast_to(rgb(0x3f7a24),v.shape),rgb(0x9ccc46),rui(v,23,5));c=mix(c,g,m);c=mix(c,rgb(0x2a1a10),sm(.2,.06,v[:,1])*.95);c=mix(c,rgb(0xc89a88),sm(.385,.42,w[:,2])*.9);c=mix(c,rgb(0x1c100a),np.exp(-((np.abs(w[:,0])-.094)**2+(w[:,1]-.042)**2)/.001)*(w[:,2]>.06)*.8);return c*(.38+.66*ao)[:,None]
    def pl(v,n):
        w=v-cb;m=musgo(v,n);l=.03+.012*m+.03*sm(.05,.3,v[:,1]-.95)*(1-m);l=np.where(w[:,2]>.16,.01,l);l=np.where(w[:,2]>.35,.001,l);l=np.where(v[:,1]<.13,.0005,l);return np.stack([l,1-.75*m],-1)
    f=fecha(B,'natureza',k,fc,cor,pl,(-.6,-.01,-.8),(.6,1.5,1.25),.0125)
    ma=lambda u,V:mix(np.broadcast_to(rgb(0x5a3a20),V.shape),rgb(0xd8b478),u)
    for s in (-1,1):
        B.tubo('madeira',[cb+A([s*.075,-.15,.27]),cb+A([s*.15,-.17,.36]),cb+A([s*.2,-.05,.43]),cb+A([s*.17,.1,.4])],[.034,.034,.026,.002],ma,12,20);B.tubo('madeira',[cb+A([s*.1,-.12,.18]),cb+A([s*.17,-.12,.24]),cb+A([s*.2,-.02,.27])],[.024,.02,.002],ma,10,12)
        olho(B,cb+A([s*.094,.045,.124]),.029,(s*.36,-.04,1),0x8ae81a)
        # galhada de galhos com folhas
        g=[cb+A([s*.08,.15,-.02]),cb+A([s*.17,.3,-.1]),cb+A([s*.3,.42,-.12]),cb+A([s*.36,.6,-.05])];B.tubo('madeira',g,[.036,.03,.022,.006],rgb(0x6a4a2a),10,18);pt=[g[3]]
        for a,b,c in ((.3,(.02,.2,.12),.02),(.6,(.16,.06,-.02),.017),(.8,(-.05,.17,-.06),.013)): q=curva(g,20)[int(a*19)];e=q+A([s*b[0],b[1],b[2]]);B.tubo('madeira',[q,(q+e)/2+A([s*.02,-.01,0]),e],[c,c*.8,.004],rgb(0x6a4a2a),8,8);pt.append(e)
        for q in pt:
            for _ in range(13): folha(B,q+R.normal(0,.035,3),R.normal(0,1,3)+A([0,.5,0]),.075+.03*R.random(),[0x5aa02c,0x8cc63e,0x3f8a34][R.integers(3)])
    # flores e cogumelos no musgo das costas
    def topo(x,z):
        for y in np.linspace(1.5,.7,161):
            if f(A([[x,y,z]]))[0]<0: return y
        return .9
    for i in range(30):
        x,z=R.uniform(-.21,.21),R.uniform(-.58,.42);y=topo(x,z)+.035;co=[0xff7ab0,0xffffff,0xffd23a,0xb88aff][i%4]
        if i%5==4:
            h=.05+.05*R.random();B.tubo('liso',[(x,y-.05,z),(x,y+h*.5,z),(x,y+h,z)],[.012,.01,.012],rgb(0xf0e4cc),8,6);B.tubo('liso',[(x,y+h-.012,z),(x,y+h,z),(x,y+h+.02,z),(x,y+h+.034,z)],[.012,.05,.036,.001],rgb(0xd8402a),14,10)
        else:
            for j in range(6): a=j/6*6.283+i;folha(B,A([x,y+.012,z]),A([np.cos(a),.35,np.sin(a)]),.052,co,.62)
            B.tubo('liso',[(x,y+.0,z),(x,y+.014,z),(x,y+.028,z)],[.013,.014,.002],rgb(0xffc020),8,5)
    for i in range(70):
        x,z=R.uniform(-.22,.22),R.uniform(-.62,.45);folha(B,A([x,topo(x,z)+.02,z]),A([R.normal(0,.6),.9,R.normal(0,.6)]),.07+.04*R.random(),[0x5aa02c,0x8cc63e,0x3f8a34,0xb4d850][i%4],.42)
    t=[(0,.86,-.62),(.02,.84,-.76),(.06,.7,-.84),(.03,.58,-.86)];B.tubo('madeira',t,[.03,.022,.018,.012],rgb(0x6a4a2a),10,14)
    for _ in range(14): folha(B,A(t[-1])+R.normal(0,.02,3),R.normal(0,1,3)+A([0,-.6,-.2]),.1,[0x5aa02c,0x8cc63e][R.integers(2)])
    return B
def folha(B,b,d,l,cor,w=.5):
    d=A(d,float);d/=np.linalg.norm(d)+1e-9;u=np.cross(d,[.2,.9,.4]);u/=np.linalg.norm(u);n=np.cross(u,d);V=[];C=[];U=[];c=rgb(cor)
    for i in range(6):
        t=i/5;h=np.sin(min(1,t*.9+.08)**.8*np.pi)*l*w*.5
        for s in (-1,0,1): V.append(A(b)+d*l*t+u*s*h+n*(abs(s)*h*.45-l*.22*t*t));C.append(c*(.7+.5*t)*(1 if s else .8));U.append([t,(s+1)/2])
    T=[]
    for i in range(5):
        for j in range(2): a=i*3+j;T+=[[a,a+3,a+1],[a+1,a+3,a+4]]
    V=A(V);B.poe('folha',V,np.broadcast_to(n,V.shape)*1.,A(C),A(T),A(U))
# 4 ─ SOMBRA
def sombra():
    B=Bicho();k=dict(cab=(0,1.06,.74),w=.98,pata=1.1,H=.79,corc=.05,r=.98,pesc=.95);cb=A(k['cab'],float)
    fc=lambda w:palpebra(su(cab_felino(w),ponta(w,(.09,.1,-.02),.13,.056,.4),.018),w,(.068,.036,.116),.03,(.34,-.02,1),.48,.36)
    def cor(v,n,ao):
        w=v-cb;c=mix(np.broadcast_to(rgb(0x1e1834),v.shape),rgb(0x4a3488),sm(-.2,.9,n[:,1])*.55);m=rui(v,17,3);c=mix(c,rgb(0x0c0a18),sm(.55,.75,m)*.8);c=mix(c,rgb(0x6a50b0),sm(.2,.27,w[:,2])*sm(.02,-.06,w[:,1])*.45);c=mix(c,rgb(0x05040c),sm(.032,.018,np.abs(w[:,0]))*sm(.255,.265,w[:,2])*sm(-.045,-.03,w[:,1]));return c*(.45+.6*ao)[:,None]
    pl=lambda v,n:np.stack([np.where((v-cb)[:,2]>.1,.004,np.where(v[:,1]<.2,.006,.016)),np.ones(len(v))],-1)
    f=fecha(B,'sombra',k,fc,cor,pl,(-.48,-.01,-.75),(.48,1.4,1.05))
    def casca(x,y,z,s): # encosta no corpo pelo lado
        for u in np.linspace(.5,.0,201):
            if f(A([[s*u,y,z]]))[0]<0: return s*(u+.010)
        return s*x
    for s in (-1,1): # riscos de luz no corpo
        for l in (((.42,.9),(.36,.8),(.4,.68),(.33,.56)),((.12,.92),(.06,.84),(.12,.74)),((-.04,.92),(-.1,.83),(-.03,.74)),((-.36,.9),(-.44,.8),(-.36,.68),(-.4,.54)),((-.26,.86),(-.31,.77),(-.24,.68))):
            c=curva([(0,y,z) for z,y in l],14);c[:,0]=[casca(.2,q[1],q[2],s) for q in c];B.tubo('luz',c,[.002,.0075,.0085,.002],rgb(0xb060ff),6,18)
        t=curva([(s*.02,.84,-.6),(s*.12,.8,-.86),(s*.26,.98,-1.06),(s*.2,1.24,-1.1),(s*.3,1.42,-1.0)],14);B.tubo('pelo',t,[.045,.034,.03,.026,.03],rgb(0x2a2048),14,46,pl=[.016,.018,.02]);chamas_s(B,t[-1],18)
        olho(B,cb+A([s*.068,.036,.116]),.03,(s*.2,-.04,1),0xd050ff)
        B.tubo('liso',[cb+A([s*.034,-.075,.238]),cb+A([s*.034,-.115,.243]),cb+A([s*.032,-.15,.232])],[.011,.009,.001],rgb(0xf0ecff),7,8)
        c=[cb+A([s*.03,.105,.128]),cb+A([s*.05,.14,.085]),cb+A([s*.03,.16,.04])];B.tubo('luz',c,[.002,.007,.002],rgb(0xb060ff),6,10)
    B.tubo('luz',[cb+A([0,.09,.146]),cb+A([0,.118,.13]),cb+A([0,.15,.09])],[.001,.013,.001],rgb(0xd090ff),6,8)
    for i in range(34): # névoa escura saindo das costas
        z=R.uniform(-.55,.5);b=A([R.normal(0,.05),.98+.02*R.random(),z]);d=A([R.normal(0,.25),.55,-.8]);c=[b,b+d*.12,b+d*.24+A([0,.05,0]),b+d*.34+A([R.normal(0,.05),.13,0])];B.tubo('nevoa',c,[.02,.035,.022,.001],rgb(0x7a48d0),8,12,.5)
    garras(B,k,rgb(0xb8a0f0));return B
def chamas_s(B,p,n):
    for _ in range(n): d=A([R.normal(0,.5),.7,-.2+R.normal(0,.5)]);b=A(p)+R.normal(0,.012,3);B.tubo('nevoa',[b,b+d*.1,b+d*.18+A([0,.05,0]),b+d*.24+A([0,.12,0])],[.025,.04,.024,.001],rgb(0xa060ff),8,12,.55)
# 5 ─ CELESTIAL
def pena(B,b,d,l,w,c0,c1,nn,cur=.0):
    d=A(d,float);d/=np.linalg.norm(d);nn=A(nn,float);nn/=np.linalg.norm(nn);u=np.cross(nn,d);u/=np.linalg.norm(u);n=np.cross(d,u);V=[];C=[];U=[];N=[]
    for i in range(9):
        t=i/8;h=w*(sm(0,.12,t)*.75+.25)*np.sqrt(max(0,1-max(0,(t-.72)/.28)**2.2)+1e-4)
        for s in (-1,0,1): V.append(A(b)+d*l*t+u*(s*h+cur*l*t*t)+n*(-abs(s)*h*.22));C.append(rgb(c0)+(rgb(c1)-rgb(c0))*t**1.6);U.append([t,(s+1)/2]);N.append(n+u*s*.35)
    T=[]
    for i in range(8):
        for j in range(2): a=i*3+j;T+=[[a,a+1,a+3],[a+1,a+4,a+3]]
    N=A(N);N/=np.linalg.norm(N,axis=1,keepdims=True);B.poe('pena',A(V),N,A(C),A(T),A(U))
def celestial():
    B=Bicho();k=dict(cab=(0,1.24,.68),w=1.04,pata=1.14,H=.8,corc=.1,pesc=1.02);cb=A(k['cab'],float)
    def fc(w):
        a=np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1);d=eli(w,(0,.01,.0),(.135,.135,.16));d=su(d,eli(a,(.075,-.02,.07),(.06,.075,.08)),.04);d=su(d,cap(a,(.02,.072,.15),(.1,.09,.06),.022,.022),.022);return palpebra(d,w,(.083,.034,.095),.03,(.75,-.02,1),.56,.34)
    def cor(v,n,ao):
        w=v-cb;c=mix(np.broadcast_to(rgb(0xf4ead4),v.shape),rgb(0xffffff),sm(.0,.8,n[:,1]));c=mix(c,rgb(0xd8b060),sm(.95,.6,v[:,1])*sm(.25,-.6,v[:,2])*.35);c=mix(c,rgb(0xe0a840),sm(.36,.12,v[:,1])*.75);c=mix(c,rgb(0x5a3a18),np.exp(-((np.abs(w[:,0])-.09)**2*1.2+(w[:,1]-.032)**2*2)/.0011)*(w[:,2]>.05)*.85);return c*(.5+.55*ao)[:,None]
    pl=lambda v,n:np.stack([np.where((v-cb)[:,2]>.08,.008,np.where(v[:,1]<.2,.008,.026)),np.ones(len(v))],-1)
    fecha(B,'celestial',k,fc,cor,pl,(-.5,-.01,-.75),(.5,1.5,.95))
    # bico de ouro
    def bico(p):
        w=p-cb;d=9.;c=curva([(0,.012,.12),(0,.02,.2),(0,-.005,.275),(0,-.07,.31)],9);r=[.062,.056,.036,.006]
        for i in range(8): d=su(d,cap(w*A([1.15,1,1]),c[i]*A([1.15,1,1]),c[i+1]*A([1.15,1,1]),np.interp(i/8,[0,.4,.8,1],r),np.interp((i+1)/8,[0,.4,.8,1],r)),.012)
        m=cap(w,(0,-.048,.11),(0,-.062,.225),.042,.014);a=np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1);d=ss(d,eli(a,(.045,.035,.2),(.012,.007,.016)),.005);return np.minimum(d,ss(m,d-.004,.003))
    B.sdf('ouro',bico,cb+A([-.12,-.14,.05]),cb+A([.12,.12,.36]),.0055,lambda v,n,ao:np.broadcast_to(rgb(0xffb838),v.shape)*(.4+.65*ao)[:,None])
    # penas do pescoço
    for an in range(8):
        n=20
        for i in range(n):
            a=(i+.5*(an%2))/n*2*np.pi;q=an/7;c=cb*(1-q)+A([0,.86,.5])*q+A([0,-.02,-.1])*(1-q);r=.115+.105*q;o=A([np.sin(a),np.cos(a)*.55,np.cos(a)*-.62+.0]);b=c+A([np.sin(a)*r,np.cos(a)*r*.75,np.cos(a)*-r*.75]);pena(B,b,o*.42+A([0,-.75,-.42+.35*(np.cos(a)<0)]),.17+.05*q,.034,0xffffff,0xe0a840,o)
    for i in range(9): a=(i-4)*.16;pena(B,cb+A([np.sin(a)*.07,.125,-.02-.02*abs(i-4)]),(np.sin(a)*.9,.75,-.85),.24-.018*abs(i-4),.024,0xffffff,0x1a5ae0,(0,.8,.6))
    # asas abertas: braço, cobertura em 3 camadas e rêmiges
    for s in (-1,1):
        br=curva([(s*.13,1.03,.2),(s*.42,1.42,.0),(s*.62,1.72,.05),(s*.98,1.98,-.12)],40);B.tubo('pena0',br,[.06,.05,.042,.016],rgb(0xfff6e0),12,40);nn=A([s*.25,.25,1.])
        for i in range(24):
            u=i/23;b=br[int(4+u*35)];an=np.interp(u,[0,.45,.7,1],[-1.75,-1.45,-1.0,-.15]);d=A([s*np.cos(an),np.sin(an),-.12-.25*(1-u)]);l=np.interp(u,[0,.3,.65,.88,1],[.5,.72,1.02,1.08,.9]);pena(B,b,d,l,.058+.012*u,0xffffff,[0x1a4ad0,0x5a2ad0][i%2],nn,-s*.07)
        for cam,(m,l0,w,c1,z) in enumerate(((24,.42,.046,0xf0b040,.016),(26,.26,.04,0xfff2d0,.03),(28,.15,.032,0xffffff,.042))):
            for i in range(m):
                u=i/(m-1);b=br[int(2+u*37)]+A([0,0,z]);an=np.interp(u,[0,.45,.7,1],[-1.75,-1.45,-1.0,-.2]);pena(B,b,(s*np.cos(an),np.sin(an),-.05),l0*(.85+.35*u),w,0xffffff,c1,nn)
        olho(B,cb+A([s*.083,.034,.095]),.03,(s*.55,-.04,1),0x20a0ff)
    t=curva([(0,.86,-.6),(0,.74,-.84),(0,.84,-1.08),(0,1.06,-1.18)],14);B.tubo('pelo',t,[.045,.034,.03,.03],rgb(0xf4ead4),14,40,pl=[.026,.03,.03])
    for i in range(13): a=(i-6)*.2;pena(B,t[-1],(np.sin(a),np.cos(a)*.9,-.35),.36,.045,0xffffff,0x1a4ad0,(0,.35,-1))
    # auréola e colar
    an=np.linspace(0,2*np.pi,64);B.tubo('luz',np.stack([np.sin(an)*.2,np.full(64,.34)+.0,np.cos(an)*.2-.06],-1)+cb,[.011,.011],rgb(0xffd060),8,64)
    garras(B,k,rgb(0xc89030));return B
if __name__=='__main__':
    for n in sys.argv[1:] or ['fogo','gelo','natureza','sombra','celestial']: globals()[n]().grava(f'/tmp/pets/{n}.bin');print('ok',n)
