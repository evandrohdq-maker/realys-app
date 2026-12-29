# Hidra do pântano (Lernaia), esculpida do zero: python3 hidra9.py → mod/hidra9.bin e src/hidra9-ossos.json. Olha para +z.
# Cada ponto leva: tipo (0 pele, 1 chifre/dente, 2 carne, 3 olho), sombra das dobras, barriga (0 a 1) e a distância ao longo do pescoço ou da cauda (placas da barriga).
import numpy as np,json
from esculpe import cap,eli,su,ss,tubo,curva,A
from skimage.measure import marching_cubes
nz=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
R=np.random.default_rng(5)
J={'corpo':(0,1.15,-.25),'peito':(0,1.3,.4),'anca':(0,1.08,-1.05)};PAI={'peito':'corpo','anca':'corpo'};SEG=[]
def seg(n,a,b,r): SEG.append((n,A(a,float),A(b,float),r))
seg('corpo',(0,1.15,-.6),(0,1.2,.1),.6);seg('peito',(0,1.3,.3),(0,1.45,.8),.55);seg('anca',(0,1.05,-1.35),(0,1.08,-.9),.5)
# pescoços: pontos de controle, tamanho da cabeça e para onde ela olha
PES=[([(0,1.62,.72),(0,2.25,.62),(.05,2.98,.72),(.0,3.42,1.22),(0,3.36,1.78)],1.2,(0,-.32,1)),
     ([(.34,1.55,.75),(.62,2.12,.62),(1.02,2.66,.8),(1.22,2.86,1.3),(1.18,2.72,1.82)],1.0,(.12,-.35,1)),
     ([(-.34,1.55,.75),(-.66,2.2,.6),(-1.0,2.82,.72),(-1.2,3.1,1.18),(-1.22,3.02,1.7)],1.02,(-.22,-.28,1)),
     ([(.52,1.34,.8),(1.12,1.62,.72),(1.72,1.95,.95),(2.0,2.02,1.42),(1.96,1.84,1.92)],.9,(.3,-.3,1)),
     ([(-.52,1.34,.8),(-1.12,1.5,.78),(-1.68,1.58,1.08),(-1.92,1.5,1.6),(-1.8,1.32,2.1)],.92,(-.12,-.1,1))]
NB=6;CUR=[]
for i,(P,k,d) in enumerate(PES):
    c=curva(P,31);CUR.append(c)
    for b in range(NB):
        a=c[b*5];n=f'p{i}{b}';J[n]=tuple(a);PAI[n]=f'p{i}{b-1}' if b else 'peito';seg(n,a,c[b*5+5],.2)
    J[f'c{i}']=tuple(c[-1]);PAI[f'c{i}']=f'p{i}{NB-1}'
CAU=curva([(0,1.02,-1.45),(0,.82,-2.1),(.1,.5,-2.8),(.45,.3,-3.45),(1.05,.22,-3.95),(1.7,.24,-4.15)],31)
for b in range(6): n=f'r{b}';J[n]=tuple(CAU[b*5]);PAI[n]=f'r{b-1}' if b else 'anca';seg(n,CAU[b*5],CAU[b*5+5],.2)
PER={'f':[(.66,1.2,.42),(1.0,.76,.2),(1.0,.3,.5),(1.03,.09,.62)],'t':[(.5,1.05,-1.12),(.98,.78,-.72),(.94,.34,-1.22),(.98,.09,-1.02)]}
for p,Q in PER.items():
    for l,s in(('D',1),('E',-1)):
        for b in range(3): q=[tuple(A(v)*A([s,1,1])) for v in Q];n=f'{p}{l}{b}';J[n]=q[b];PAI[n]=f'{p}{l}{b-1}' if b else ('peito' if p=='f' else 'anca');seg(n,q[b],q[b+1],.14)
def rad(t,a,b,e=1.): return a+(b-a)*t**e
def corpo(p):
    x=np.abs(p[...,0]);y,z=p[...,1],p[...,2];q=np.stack([x,y,z],-1)
    d=eli(p,(0,1.1,-.35),(.72,.62,1.05));d=su(d,eli(p,(0,1.28,.45),(.74,.66,.62)),.2);d=su(d,eli(p,(0,1.05,-1.15),(.56,.5,.62)),.2);d=su(d,eli(p,(0,1.62,.25),(.42,.3,.62)),.2)
    for a in range(6): d=ss(d,cap(q,(.76,1.42,-.75+a*.17),(.6,.78,-.62+a*.17),.018,.018),.075) # costelas
    d=ss(d,eli(p,(0,.52,-.75),(.42,.16,.5)),.18)
    for i,c in enumerate(CUR):
        k=PES[i][1]
        for j in range(0,30,2):
            t=j/30;t2=min(1,t+1/15);r=lambda t:k*(rad(t,.31,.165,.75)+.03*np.exp(-((t-1)/.12)**2));d=su(d,cap(p,c[j],c[j+2],r(t),r(t2)),.05 if j>4 else .14)
    for j in range(0,30,2): r=lambda t:rad(t,.44,.035,.8);d=su(d,cap(p,CAU[j],CAU[j+2],r(j/30),r((j+2)/30)),.06)
    for P,Q in PER.items():
        a,b,c,f=map(A,Q)
        if P=='f': l=cap(q,a,b,.3,.185);l=su(l,eli(q,a+A([.06,-.05,.02]),(.24,.34,.27)),.06);l=su(l,cap(q,b,c,.19,.12),.05);l=su(l,eli(q,b*.65+c*.35+A([.03,.02,.02]),(.16,.2,.17)),.04)
        else: l=cap(q,a,b,.34,.2);l=su(l,eli(q,a*.5+b*.5+A([.04,.06,.02]),(.25,.36,.33)),.06);l=su(l,cap(q,b,c,.2,.1),.05);l=su(l,eli(q,b*.6+c*.4+A([0,0,-.05]),(.14,.2,.16)),.04)
        l=su(l,cap(q,c,f,.12,.1),.05);l=su(l,eli(q,f+A([0,0,.08]),(.17,.09,.2)),.05)
        for u in(-1.5,-.5,.5,1.5): e=f+A([u*.15,-.02,.36-abs(u)*.045]);l=su(l,cap(q,f+A([u*.06,.02,.08]),e,.075,.058),.03);l=su(l,eli(q,(f+e)/2+A([u*.02,.05,.06]),(.05,.05,.06)),.02)
        d=su(d,np.maximum(l,.0-y),.1)
    # veias, músculos e papada: pequenas ondas na superfície
    d=d-.012*np.sin(p[...,0]*13+np.sin(y*9)*1.5)*np.sin(z*11+y*7)-.007*np.sin(y*27+z*9)*np.sin(x*23)
    return d
def malha(f,lo,hi,h,gr=.004):
    ax=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32);D=np.concatenate([f(G[i:i+8]) for i in range(0,len(G),8)]);v,t,_,_=marching_cubes(D,0);v=v*h+A(lo)
    no=lambda v:nz(np.stack([f(v+A(o)*gr)-f(v-A(o)*gr) for o in((1.,0,0),(0,1.,0),(0,0,1.))],-1));n=no(v);v=v-n*f(v)[:,None]*.8;n=no(v);u=v[t];c=np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0]);m=(c*n[t[:,0]]).sum(1)<0;t[m]=t[m][:,::-1]
    ao=np.clip(np.minimum.reduce([f(v+n*e)/e for e in(.05,.14,.3)])*.8+.2,.08,1);return v,n,t,ao
OS=list(J);V,N,T,AT,SI,SW=[],[],[],[],[],[];K=0
def poe(v,n,t,tp,ao,ba,s,si,sw):
    global K;m=len(v);f=lambda a:np.broadcast_to(A(a,float),(m,));V.append(v);N.append(n);T.append(A(t)+K);AT.append(np.stack([f(tp),f(ao),f(ba),f(s)],-1));SI.append(si);SW.append(sw);K+=m
def um(v,o): i=np.zeros((len(v),4),int);i[:,0]=OS.index(o);w=np.zeros((len(v),4));w[:,0]=1;return i,w
def pesa(v):
    W=np.zeros((len(v),len(OS)))
    for n,a,b,r in SEG:
        w=np.maximum(cap(v,a,b,r,r)+.09,.02)**-4.
        if n[0] in'ft' and n[1] in'ED': w=np.where((v[:,0]>0)==(n[1]=='D'),w,0)*(v[:,1]<1.45)
        W[:,OS.index(n)]+=w
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);return i,w/w.sum(1,keepdims=True)
def ao_longo(v,n): # barriga e distância ao longo da peça mais próxima
    B=np.full(len(v),9.);fr=np.clip((v[:,2]+.1)/.9,0,1)[:,None];ba=(n*nz(A([0,-1.,0])*(1-fr)+A([0,-.45,1.])*fr)).sum(1)*(1-np.clip((np.abs(v[:,0])-.42)/.4,0,1));s=(v[:,1]-1.62)+np.minimum(0,v[:,2]-.35)*.85
    for c,r,tail in [(c,.24,0) for c in CUR]+[(CAU,.25,1)]:
        L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))])
        for j in range(30):
            a,b=c[j],c[j+1];d=b-a;t=np.clip(((v-a)@d)/(d@d),0,1);e=np.linalg.norm(v-a-t[:,None]*d,axis=1);g=nz(d);u=A([0,-1.,0]) if tail else A([0,-.75,1.]);u=nz(u-g*(u@g));m=(e<B)&(e<r*1.75);B[m]=e[m];ba[m]=(n@u)[m];tt=((v-a)@d)/(d@d);tt=np.minimum(tt,1) if j==0 else t;s0=np.where(tt<0,s,L[j]+tt*(L[j+1]-L[j]));s[m]=s0[m]
    return np.clip(ba,-1,1)*.5+.5,s
v,n,t,ao=malha(corpo,(-2.5,-.04,-4.5),(2.5,3.75,2.5),.078);ba,s=ao_longo(v,n)
E_=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);pes=(np.exp(-((np.linalg.norm((v-A([0,1.35,1.0]))/A([1.05,.75,.7]),axis=1))**4)))[:,None][:,0] # alisa as placas onde os cinco pescoços se juntam
for _ in range(45): so=np.zeros(len(v));ct=np.zeros(len(v));np.add.at(so,E_[:,0],s[E_[:,1]]);np.add.at(so,E_[:,1],s[E_[:,0]]);np.add.at(ct,E_[:,0],1);np.add.at(ct,E_[:,1],1);s=s+(so/ct-s)*pes*.8
poe(v,n,t,0,ao,ba,s,*pesa(v));print('corpo',len(t))
# cabeça: comprida, de jacaré com dragão; o maxilar de baixo é outra peça
def cima(p):
    x=np.abs(p[...,0]);q=np.stack([x,p[...,1],p[...,2]],-1);w=np.stack([p[...,0]/1.18,p[...,1],p[...,2]],-1);y=p[...,1]
    d=eli(p,(0,.05,.1),(.175,.14,.22));d=su(d,cap(w,(0,.045,.2),(0,.0,.6),.125,.078),.05);d=su(d,cap(q,(.05,.13,.4),(.14,.165,.1),.03,.05),.03);d=su(d,eli(q,(.14,-.02,.06),(.075,.1,.14)),.04)
    d=su(d,cap(q,(.125,-.035,.2),(.062,-.05,.62),.036,.03),.025);d=su(d,eli(q,(.045,.05,.645),(.04,.035,.045)),.025);d=ss(d,eli(q,(.05,.06,.69),(.014,.012,.022)),.012)
    d=ss(d,eli(q,(.142,.088,.265),(.034,.028,.045)),.014);d=ss(d,cap(q,(.115,.03,.3),(.075,.02,.55),.012,.012),.03)
    for i in range(4): d=su(d,cap(p,(-.05,.115-i*.018,.3+i*.085),(.05,.115-i*.018,.3+i*.085),.014,.014),.022) # rugas do focinho
    d=np.maximum(d,-.078-y+.012*np.cos(p[...,2]*26));return ss(d,eli(p,(0,-.075,.36),(.085,.035,.25)),.02)
def baixo(p):
    x=np.abs(p[...,0]);q=np.stack([x,p[...,1],p[...,2]],-1)
    d=cap(q,(.125,-.1,.02),(.055,-.125,.57),.05,.036);d=su(d,eli(p,(0,-.135,.3),(.105,.045,.3)),.03);d=su(d,eli(q,(.135,-.08,.03),(.05,.075,.09)),.03);d=su(d,eli(p,(0,-.13,.59),(.06,.035,.045)),.02);d=ss(d,eli(p,(0,-.085,.34),(.078,.035,.24)),.02);return np.maximum(d,p[...,1]+.085-.008*np.cos(p[...,2]*26))
CI=malha(cima,(-.27,-.13,-.16),(.27,.26,.74),.0295,.003);BA=malha(baixo,(-.24,-.22,-.12),(.24,-.03,.68),.029,.003);print('cabeça',len(CI[2]),len(BA[2]))
for i,(P,k,d) in enumerate(PES):
    J[f'm{i}']=None
for i,(P,k,d) in enumerate(PES):
    z=nz(A(d,float));xx=nz(np.cross(A([0,1.,0]),z));yy=np.cross(z,xx);M=np.stack([xx,yy,z]);o=A(J[f'c{i}'])-z*.05*k;W=lambda v:(A(v,float)*k)@M+o;Wn=lambda n:n@M
    J[f'm{i}']=tuple(W((0,-.06,.03)));PAI[f'm{i}']=f'c{i}'
OS=list(J)
def fio(P,r,o,tp,k=7,m=8,e=1.5,ao=(.45,1)):
    Q=curva(P,m);u=np.linspace(0,1,m);v,n,t=tubo(Q,r*(1-u**e)+.001,k);poe(v,n,t,tp,np.repeat(np.linspace(*ao,m),k),0,np.repeat(u,k),*um(v,o))
for i,(P,k,d) in enumerate(PES):
    z=nz(A(d,float));xx=nz(np.cross(A([0,1.,0]),z));yy=np.cross(z,xx);M=np.stack([xx,yy,z]);o=A(J[f'c{i}'])-z*.05*k;W=lambda v:(A(v,float)*k)@M+o
    for (v,n,t,ao),b in((CI,'c'),(BA,'m')):
        den=((n[:,1]<-.35)&(v[:,2]>.08)&(v[:,1]<-.03)) if b=='c' else ((n[:,1]>.35)&(v[:,2]>.05));poe(W(v),n@M,t,np.where(den,2.,0.),ao,np.clip(.5-n[:,1]*.5,0,1) if b=='m' else .25*np.ones(len(v)),v[:,2]*1.2,*um(v,f'{b}{i}'))
    c,m=f'c{i}',f'm{i}';fio([W((0,-.09,.08)),W((0,-.075,.3)),W((.01,-.05,.5)),W((.03,-.075,.64))],.034*k,m,2,7,9,2.2)
    for l in(-1,1):
        L=lambda a:W((a[0]*l,a[1],a[2]))
        for j in range(9): # dentes
            u=j/8;zz=.2+u*.42;g=[.055,.1,.06,.07,.05,.06,.085,.125,.06][j]*(.85+R.random()*.3);xz=.128-.062*u;fio([L((xz,-.062,zz)),L((xz+.008,-.062-g*.55,zz+.004)),L((xz-.002,-.062-g,zz-.012))],.0135*(g/.08)**.5*k,c,1,4,4,1.3,(.6,1))
            g=[.045,.05,.08,.05,.055,.045,.06,.1,.05][j]*(.85+R.random()*.3);xz=.112-.06*u;fio([L((xz,-.095,zz-.01)),L((xz+.008,-.095+g*.55,zz-.008)),L((xz,-.095+g,zz-.02))],.0125*(g/.08)**.5*k,m,1,4,4,1.3,(.6,1))
        h=[1.25,.9,1.0,.75,.85][i];fio([L((.1,.13,.05)),L((.19,.27,-.09)),L((.27,.33*h,-.3*h)),L((.25,.3*h,-.52*h)),L((.18,.36*h,-.68*h))],.052*k,c,1,7,11,1.6)
        fio([L((.16,.06,.0)),L((.27,.1,-.1)),L((.33,.09,-.26))],.034*k,c,1,7,8);fio([L((.17,-.03,-.02)),L((.27,-.04,-.1)),L((.32,-.08,-.23))],.028*k,c,1,7,7);fio([L((.14,-.11,.02)),L((.2,-.17,-.04)),L((.22,-.23,-.14))],.022*k,m,1,6,6)
        if i in(0,2): fio([L((.06,.15,.12)),L((.09,.26,.04)),L((.1,.32,-.1))],.026*k,c,1,6,7)
        L2=np.linspace(-1,1,8);cc=W((.138*l,.088,.262));v,n,t=tubo(np.stack([cc+xx*0+z*0+(xx*l*.8+yy*.25+z*.5)/np.linalg.norm(xx*l*.8+yy*.25+z*.5)*e*.034*k for e in L2]),np.sqrt(np.maximum(1-L2**2,0))*.034*k+.0004,10);poe(v,n,t,3,1,0,np.repeat(L2,10),*um(v,c))
    if i==0: fio([W((0,.05,.62)),W((0,.13,.66)),W((0,.19,.62))],.026*k,c,1,7,7)
    # crista do pescoço
    cu=CUR[i]
    for j in range(3,30,2):
        g=nz(cu[min(j+1,30)]-cu[j-1]);u=A([0,.75,-1.]);u=nz(u-g*(u@g));r=k*(rad(j/30,.31,.165,.75));H=k*(.13+.09*np.sin(j/30*3.1))*(1 if j%4==3 else .7);b=cu[j]+u*r*.86;fio([b,b+u*H*.6-g*H*.15,b+u*H-g*H*.6],.036*k,f'p{i}{min(NB-1,j//5)}',1,5,5,1.4)
# crista das costas e da cauda, garras
for j in range(15):
    zz=.12-j*.115;f=1.62-.0*j;yv=1.95-.02*j;Q=np.stack([np.zeros(400),np.linspace(1.1,3.9,400),np.full(400,zz)],-1);yv=Q[np.where(corpo(Q)>0)[0][0],1];H=.2+.12*np.sin(j/14*3.1);b=A([0,yv-.05,zz])
    for dx in((0,) if j%2 else (-.13,.13)): bb=b+A([dx,-abs(dx)*.12,0]);fio([bb,bb+A([dx*.3,H*.6,-H*.18]),bb+A([dx*.5,H,-H*.65])],.052,'peito' if zz>.05 else 'corpo' if zz>-.85 else 'anca',1,5,5,1.4)
for j in range(1,30,2):
    g=nz(CAU[j+1]-CAU[j-1]);u=nz(A([0,1.,0])-g*g[1]);r=rad(j/30,.44,.035,.8);H=.2*(1-j/36);b=CAU[j]+u*r*.88;fio([b,b+u*H*.6+g*H*.2,b+u*H+g*H*.75],.045*(1-j/40),f'r{min(5,j//5)}',1,5,5,1.4)
for P,Q in PER.items():
    f=A(Q[3])
    for l,s in(('D',1),('E',-1)):
        for u in(-1.5,-.5,.5,1.5): e=(f+A([u*.15,-.01,.38-abs(u)*.045]))*A([s,1,1]);fio([e,e+A([u*s*.02,.035,.09]),e+A([u*s*.04,-.05,.2])],.042,f'{P}{l}2',1,7,7,1.6)
# grava
v,n,t,a,si,sw=[np.concatenate(k) for k in(V,N,T,AT,SI,SW)];m=len(v);print('pontos',m,'triângulos',len(t),v.min(0),v.max(0));E=5.
import struct
o=struct.pack('<II',m,len(t)*3)+(v/E*32767).round().astype('<i2').tobytes()+(b'\0\0' if m%2 else b'');o+=t.astype('<u4').tobytes()+(n*127).round().astype('i1').tobytes()+si.astype('u1').tobytes()+(sw*255).round().astype('u1').tobytes()+np.stack([a[:,0]*60,a[:,1]*255,a[:,2]*255],-1).round().clip(0,255).astype('u1').tobytes();o+=b'\0'*((2-len(o)%2)%2)+((a[:,3]+6)*2000).round().clip(0,65535).astype('<u2').tobytes()
open('mod/hidra9.bin','wb').write(o);json.dump([[k,[round(float(q),4) for q in J[k]],PAI.get(k,'')] for k in OS],open('src/hidra9-ossos.json','w'),separators=(',',':'));print(len(o)//1024,'KB',len(OS),'ossos')
