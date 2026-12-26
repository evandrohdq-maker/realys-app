# Esculpe os corpos dos chefes grandes (Minotauro e Ciclope) em cima dos ossos de mod/corpo*.glb.
# python3 esculpe.py → mod/touro.bin e mod/ciclope.bin (precisa de numpy e scikit-image)
import numpy as np, struct
from skimage.measure import marching_cubes
A=np.array
OS=['C_Hips','C_Spine','C_Chest','C_UpperChest','C_Neck','C_Head','L_UpperArm','L_LowerArm','L_Hand','R_UpperArm','R_LowerArm','R_Hand','L_UpperLeg','L_LowerLeg','L_Foot','R_UpperLeg','R_LowerLeg','R_Foot']
def cap(p,a,b,r1,r2):
    a=A(a,float);b=A(b,float);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r1+(r2-r1)*t)
def eli(p,c,r):
    q=(p-A(c))/A(r);k=np.linalg.norm(q,axis=-1);k2=np.linalg.norm(q/A(r),axis=-1)+1e-9;return k*(k-1)/k2
def su(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def ss(a,b,k): return -su(-a,b,k)   # tira b de a
ABRE=.062
def corpo(p,boi):
    x=np.abs(p[...,0]);q=np.stack([x,p[...,1],p[...,2]],-1);g=0 if boi else .045
    d=eli(p,(0,1.44,.0),(.27,.23,.19));d=su(d,eli(p,(0,1.63,.075),(.25,.13,.14)),.09)
    d=su(d,eli(p,(0,1.24,-.01-g*.6),(.185+g,.2,.15+g*1.5)),.08);d=su(d,eli(p,(0,1.1,.0),(.19+g*.4,.12,.15)),.08)
    d=su(d,eli(q,(.205,1.39,.045),(.09,.19,.11)),.06);d=su(d,eli(q,(.115,1.475,-.135),(.125,.092,.075)),.022)
    if boi:
        for y in (1.355,1.285,1.215): d=su(d,eli(q,(.045,y,-.142),(.044,.032,.032)),.012)
        d=su(d,eli(q,(.135,1.29,-.09),(.035,.1,.05)),.02)
    d=su(d,cap(p,(0,1.52,.05),(0,1.72,-.0),.19,.135),.07)
    # braços
    d=su(d,eli(q,(.235,1.56,.0),(.135,.12,.125)),.035);d=su(d,cap(q,(.24,1.54,0),(.36,1.533,-.005),.092,.08),.03);d=su(d,eli(q,(.315,1.545,-.055),(.085,.062,.055)),.018);d=su(d,eli(q,(.3,1.53,.055),(.1,.065,.05)),.018)
    d=su(d,cap(q,(.385,1.533,-.008),(.6,1.533,-.028),.085,.058),.025);d=su(d,eli(q,(.44,1.545,-.04),(.085,.06,.055)),.018);d=su(d,eli(q,(.45,1.525,.035),(.09,.055,.045)),.018)
    d=su(d,eli(q,(.665,1.532,-.03),(.07,.042,.062)),.02)
    for i in range(4):
        z=-.078+i*.034;a=[(.715,1.552,z),(.765,1.515,z),(.745,1.462,z),(.69,1.458,z)]
        for u,v in zip(a,a[1:]): d=su(d,cap(q,u,v,.021,.019),.007)
    d=su(d,cap(q,(.64,1.515,-.07),(.685,1.475,-.115),.024,.02),.012);d=su(d,cap(q,(.685,1.475,-.115),(.735,1.462,-.1),.02,.017),.008)
    # pernas: um pouco mais abertas que os ossos, para uma não grudar na outra
    x=x-ABRE*np.clip((1.02-p[...,1])/.3,0,1);q=np.stack([x,p[...,1],p[...,2]],-1);tr=d;d=np.full(d.shape,9.,np.float32)
    d=su(d,cap(q,(.115,1.06,0),(.075,.62,0),.145,.09),.04);d=su(d,eli(q,(.13,.88,-.055),(.085,.2,.08)),.025);d=su(d,eli(q,(.1,.8,.08),(.08,.2,.07)),.025);d=su(d,eli(q,(.068,.6,-.05),(.055,.06,.045)),.02)
    d=su(d,cap(q,(.062,.56,.005),(.05,.2,.05),.085,.05),.03);d=su(d,eli(q,(.065,.46,.075),(.06,.13,.055)),.025)
    if boi:
        d=su(d,cap(q,(.05,.25,.075),(.05,.12,.01),.058,.062),.03)
        # pelo comprido nas pernas
        pe=np.clip((.98-p[...,1])/.25,0,1)*np.clip((p[...,1]-.1)/.08,0,1);an=np.arctan2(p[...,2],x-.08);d=d-pe*(.012*np.sin(an*9+np.sin(p[...,1]*31)*1.6)+.010*np.sin(p[...,1]*62+an*3+np.sin(an*7)*2))
        f=(p[...,1]>.98)|(p[...,1]<.17);tu=np.where(p[...,1]<.32,cap(q,(.05,.24,.03),(.05,.13,.0),.075,.092)-.007*np.sin(an*13),9);d=su(d,tu,.02)
        ca=cap(q,(.05,.1,-.005),(.05,.02,-.045),.066,.088);ca=ss(ca,np.linalg.norm(np.stack([x-.05,(p[...,1]-.0)*.25,p[...,2]+.15],-1),axis=-1)-.022,.01);ca=np.maximum(ca,.004-p[...,1]);d=su(d,ca,.008)
    else:
        pe=su(cap(q,(.05,.09,.045),(.06,.05,-.1),.066,.055),eli(q,(.062,.045,-.13),(.075,.045,.06)),.03)
        for i in range(4): pe=su(pe,eli(q,(.012+i*.034,.035,-.195+abs(i-.8)*.014),(.021,.028,.032)),.007)
        d=su(d,np.maximum(pe,.004-p[...,1]),.025)
    d=np.maximum(d,.012-np.abs(p[...,0]));return su(tr,d,.045)
def cabeca(p,boi):
    x=np.abs(p[...,0]);q=np.stack([x,p[...,1],p[...,2]],-1);y,z=p[...,1],p[...,2]
    if boi:
        d=eli(p,(0,1.775,-.04),(.135,.125,.14));d=su(d,cap(p,(0,1.755,-.1),(0,1.685,-.31),.108,.074),.05);d=su(d,eli(p,(0,1.68,-.352),(.085,.062,.046)),.02)
        bo=cap(p,(0,1.675,-.06),(0,1.602,-.285),.085,.047);d=np.minimum(d,ss(bo,eli(p,(0,1.645,-.3),(.12,.021,.15)),.01));d=su(d,cap(p,(0,1.66,.0),(0,1.68,-.1),.12,.1),.04)
        d=ss(d,eli(p,(0,1.638,-.315),(.12,.014,.11)),.008);d=su(d,cap(q,(.015,1.835,-.155),(.115,1.822,-.105),.03,.04),.022);d=su(d,cap(q,(.075,1.735,-.13),(.055,1.7,-.27),.034,.022),.025)
        d=ss(d,eli(q,(.098,1.783,-.145),(.036,.022,.03)),.01);d=ss(d,eli(q,(.042,1.69,-.402),(.02,.015,.03)),.008);d=su(d,cap(q,(.1,1.835,-.03),(.15,1.85,-.03),.07,.055),.03)
        o=eli(np.stack([(x-.215)*.96+(y-1.77)*.28,(y-1.77)*.96-(x-.215)*.28,z-.0],-1),(0,0,0),(.105,.045,.022));o=ss(o,eli(q,(.225,1.77,-.022),(.07,.022,.016)),.01);d=su(d,o,.02)
        # crina: mechas para trás
        an=np.arctan2(x,y-1.7);cr=eli(p,(0,1.77,.05),(.17,.17,.13));cr=cr-.016*np.sin(an*11+y*18)*np.clip((z+.02)/.05,0,1)-.008*np.sin(an*23+z*40);cr=np.where(z>-.06,cr,9.);d=su(d,cr,.015);d=su(d,eli(p,(0,1.885,-.075),(.06,.05,.08))-.01*np.sin(x*150+z*60),.02)
    else:
        d=eli(p,(0,1.775,-.02),(.13,.145,.14));d=su(d,cap(q,(.03,1.68,-.06),(.07,1.7,-.04),.07,.06),.04);d=su(d,eli(p,(0,1.645,-.12),(.075,.045,.045)),.03);d=su(d,cap(p,(-.085,1.845,-.125),(.085,1.845,-.125),.034,.034),.02)
        d=ss(d,eli(p,(0,1.785,-.165),(.07,.05,.05)),.014);d=su(d,eli(p,(0,1.735,-.17),(.035,.026,.035)),.016);d=su(d,eli(q,(.024,1.727,-.17),(.018,.015,.02)),.008);d=ss(d,eli(p,(0,1.682,-.175),(.072,.013,.045)),.007)
        d=su(d,cap(q,(.055,1.755,-.13),(.09,1.72,-.09),.032,.028),.02);o=eli(np.stack([(x-.17)*.93-(y-1.79)*.36,(y-1.79)*.93+(x-.17)*.36,z-.0],-1),(0,0,0),(.075,.036,.016));d=su(d,o,.012)
        for a in (-1,1): d=ss(d,cap(p,(a*.02,1.89,-.1),(a*.05,1.905,-.04),.004,.004),.006)
    return d
def malha(f,lo,hi,h):
    e=[np.arange(a,b+h,h) for a,b in zip(lo,hi)];G=np.stack(np.meshgrid(*e,indexing='ij'),-1).astype(np.float32);D=f(G).astype(np.float32);v,t,_,_=marching_cubes(D,0);v=v*h+A(lo);
    def no(v):
        k=.004;n=np.stack([f(v+A(o)*k)-f(v-A(o)*k) for o in ((1,0,0),(0,1,0),(0,0,1))],-1);return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-9)
    n=no(v);v=v-n*f(v)[:,None]*.8;n=no(v);u=v[t];c=np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0]);m=(c*n[t[:,0]]).sum(1)<0;t[m]=t[m][:,::-1];ao=np.clip(np.minimum(f(v+n*.03)/.03,f(v+n*.075)/.075)*.75+.3,.22,1);return v,n,t,ao
SEG={'C_Hips':((0,1.0,0),(0,1.2,0),.13),'C_Spine':((0,1.24,0),(0,1.34,0),.13),'C_Chest':((0,1.36,0),(0,1.41,0),.14),'C_UpperChest':((-.13,1.5,0),(.13,1.5,0),.13),'C_Neck':((0,1.6,.02),(0,1.66,.01),.13)}
for s,l in (('L',-1),('R',1)): SEG.update({s+'_UpperArm':((l*.24,1.54,0),(l*.35,1.533,0),.1),s+'_LowerArm':((l*.385,1.533,-.01),(l*.59,1.533,-.02),.07),s+'_Hand':((l*.64,1.533,-.03),(l*.74,1.5,-.03),.04),s+'_UpperLeg':((l*.12,1.0,0),(l*.137,.62,0),.1),s+'_LowerLeg':((l*.122,.54,0),(l*.112,.2,.05),.06),s+'_Foot':((l*.112,.1,.02),(l*.112,.03,-.12),.05)})
def pesos(v):
    W=np.zeros((len(v),len(OS)))
    for b,(a,c,r) in SEG.items():
        d=np.maximum(cap(v,a,c,r,r)+.045,.008);w=d**-3.5
        if b[0]!='C': w=np.where((v[:,0]<.0)==(b[0]=='L'),w,0)
        W[:,OS.index(b)]=w
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);return i,w/w.sum(1,keepdims=True)
def ri(v,b): i=np.zeros((len(v),4),int);i[:,0]=OS.index(b);w=np.zeros((len(v),4));w[:,0]=1;return i,w
class Peca:
    def __init__(s): s.v,s.n,s.c,s.i,s.w,s.t,s.k=[],[],[],[],[],[],0
    def poe(s,v,n,t,c,iw):
        c=np.broadcast_to(A(c,float),v.shape);s.v.append(v);s.n.append(n);s.c.append(np.clip(c,0,1));s.i.append(iw[0]);s.w.append(iw[1]);s.t.append(A(t)+s.k);s.k+=len(v)
    def sai(s):
        v,n,c,i,w,t=[np.concatenate(k) for k in (s.v,s.n,s.c,s.i,s.w,s.t)];return struct.pack('<II',len(v),len(t)*3)+(v*12000).round().astype('<i2').tobytes()+(b'\0\0' if len(v)*3%2 else b'')+t.astype('<u2').tobytes()+(b'\0\0' if len(t)*3%2 else b'')+(n*127).round().astype('i1').tobytes()+(c*255).round().astype('u1').tobytes()+i.astype('u1').tobytes()+(w*255).round().astype('u1').tobytes()
def lis(v,t):
    n=np.zeros_like(v);u=v[t];c=np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0]);[np.add.at(n,t[:,k],c) for k in range(3)];return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
def tubo(P,R,k=10,anel=0):
    P=A(P,float);m=len(P);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);v=[];ref=A([0,0,1.])if abs(np.diff(P,axis=0)[:,2]).max()<.9*np.linalg.norm(np.diff(P,axis=0),axis=1).max() else A([.3,1.,0]);ref/=np.linalg.norm(ref)
    for i in range(m):
        a=np.cross(T[i],ref);a/=np.linalg.norm(a)+1e-9;b=np.cross(T[i],a);r=R[i]*(1+anel*np.sin(i*2.1));v+=[P[i]+r*(np.cos(q)*a+np.sin(q)*b) for q in np.arange(k)/k*2*np.pi]
    t=[]
    for i in range(m-1):
        for j in range(k): a,b=i*k+j,i*k+(j+1)%k;t+=[[a,b,a+k],[b,b+k,a+k]]
    v=A(v);t=A(t);n=lis(v,t);rad=v-np.repeat(P,k,0)
    if (n*rad).sum()<0: t=t[:,::-1];n=-n
    return v,n,t
def curva(P,m):
    P=A(P,float);t=np.linspace(0,len(P)-1,m);o=[]
    for u in t:
        i=min(int(u),len(P)-2);f=u-i;p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)];o.append(.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3))
    return A(o)
rgb=lambda h: (A([(h>>16)&255,(h>>8)&255,h&255])/255)**2.2
mix=lambda a,b,k: a*(1-k[:,None])+b*k[:,None]
def pano(P,x0,x1,y0,h,zf,cor,sem,osso='C_Hips'):
    a,b=9,8;v=[]
    for j in range(b+1):
        for i in range(a+1):
            u=i/a;k=j/b;x=(x0+(x1-x0)*u)*(1+k*.18);y=y0-h*k;y+=(k==1)*abs(np.sin(u*17+sem))*h*.2;v.append([x,y,zf(x,k)+.012*np.sin(u*15+sem)*k])
    t=[]
    for j in range(b):
        for i in range(a): c=j*(a+1)+i;t+=[[c,c+1,c+a+1],[c+1,c+a+2,c+a+1]]
    v=A(v);t=A(t);n=lis(v,t);k=np.clip((y0-v[:,1])/h,0,1);c=mix(rgb(cor),rgb(cor)*.35,k**2);P.poe(v,n,t,c,ri(v,osso))
def faz(boi,saida):
    pel,met,luz=Peca(),Peca(),Peca();v,n,t,ao=malha(lambda p:corpo(p,boi),(-.82,-.02,-.27),(.82,1.8,.27),.021);x=np.abs(v[:,0]);y,z=v[:,1],v[:,2];r=np.random.default_rng(3);man=np.sin(v[:,0]*23+np.sin(y*17)*2)*np.sin(y*21+z*19)*.5+.5
    if boi:
        c=mix(np.broadcast_to(rgb(0x643a24),v.shape),rgb(0x46281a),man*.7);c=mix(c,rgb(0x9a6a44),np.clip((-z-.08)/.08,0,1)*np.clip((y-1.1)/.1,0,1)*(x<.2)*.6);c=mix(c,rgb(0x24140c),np.clip((1.02-y)/.12,0,1)*.88);c=mix(c,rgb(0x2a180e),np.clip((z-.05)/.07,0,1)*np.clip((y-1.45)/.1,0,1)*(x<.3)*.9);c=mix(c,rgb(0x1a1310),np.clip((x-.6)/.12,0,1)*.5);c=mix(c,rgb(0x1c1816),(y<.098)*1.)
    else:
        c=mix(np.broadcast_to(rgb(0x6f756a),v.shape),rgb(0x4c5250),man*.8);c=mix(c,rgb(0x8a7a6a),np.clip((-z-.08)/.09,0,1)*np.clip((y-1.05)/.1,0,1)*(x<.22)*.5);c=mix(c,rgb(0x5a4a48),np.clip((x-.58)/.1,0,1)*.5)
    pel.poe(v,n,t,c*ao[:,None],pesos(v))
    v,n,t,ao=malha(lambda p:cabeca(p,boi),(-.36,1.52,-.44),(.36,1.99,.22),.0145);x=np.abs(v[:,0]);y,z=v[:,1],v[:,2]
    if boi:
        c=mix(np.broadcast_to(rgb(0x55301e),v.shape),rgb(0x8a5a3a),np.clip((-z-.12)/.15,0,1)*.6);c=mix(c,rgb(0x20120c),np.clip((-z-.315)/.03,0,1)*.9);c=mix(c,rgb(0x22130b),np.clip((z+.0)/.05,0,1));c=mix(c,rgb(0x22130b),np.clip((y-1.875)/.03,0,1)*(x<.09));c=mix(c,rgb(0x5a1414),((np.abs(y-1.64)<.018)&(z>-.34)&(z<-.16)&(ao<.62))*1.)
    else: c=mix(np.broadcast_to(rgb(0x6f756a),v.shape),rgb(0x8a6c62),np.clip((-z-.12)/.06,0,1)*.5);c=mix(c,rgb(0x4a1414),((np.abs(y-1.682)<.016)&(z<-.12)&(ao<.65))*1.)
    pel.poe(v,n,t,c*ao[:,None],ri(v,'C_Head'))
    if boi:
        for l in (-1,1):
            P=curva([(l*.12,1.85,-.03),(l*.26,1.865,-.02),(l*.39,1.93,-.07),(l*.43,2.06,-.17),(l*.37,2.17,-.27)],26);R=.054*(1-np.linspace(0,1,26)**1.5)+.003;v,n,t=tubo(P,R,11,.045);k=np.repeat(np.linspace(0,1,26),11);pel.poe(v,n,t,mix(np.broadcast_to(rgb(0x3a2c20),v.shape),rgb(0xe8d9b8),np.clip(k*1.6,0,1))*(1-.85*np.clip((k-.8)/.2,0,1))[:,None],ri(v,'C_Head'))
            for a,b,h in ((.046,-.33,.034),(.052,-.285,.024),(.056,-.25,.02)): v,n,t=tubo([(l*a,1.622,b),(l*a,1.622+h*.6,b),(l*a,1.622+h,b)],[.0095,.007,.001],6);pel.poe(v,n,t,rgb(0xe0d0a8),ri(v,'C_Head'))
            a=np.linspace(0,2*np.pi,14);v,n,t=tubo(np.stack([l*.1+np.cos(a)*.0,1.784+np.sin(a)*.0,a*0],-1)+A([0,0,-.152])+np.stack([0*a,0*a,np.linspace(-.009,.009,14)],-1),np.sqrt(np.maximum(1-np.linspace(-1,1,14)**2,0))*.017+.0005,9);luz.poe(v,n,t,(1,1,1),ri(v,'C_Head'))
        a=np.linspace(-2.6,2.6,22);v,n,t=tubo(np.stack([np.sin(a)*.036,1.63-np.cos(a)*.036,-.392+0*a],-1),np.full(22,.0085),8);met.poe(v,n,t,rgb(0xd8a840),ri(v,'C_Head'))
        for i in range(46): # crina descendo as costas
            u=r.random();x0=(r.random()-.5)*(.3-.2*u);y0=1.86-.62*u;z0=.12+.09*np.sin(min(u*2.2,1.6))-abs(x0)*.35;L=.13+r.random()*.08;b='C_Head' if y0>1.72 else 'C_UpperChest' if y0>1.42 else 'C_Spine';v,n,t=tubo([(x0,y0,z0-.03),(x0*1.15,y0-L*.35,z0+.035),(x0*1.3,y0-L*.8,z0+.045),(x0*1.4,y0-L*1.2,z0+.03)],[.024,.028,.017,.002],5);pel.poe(v,n,t,rgb(0x2c180d)*(.6+r.random()*.7),ri(v,b))
        a=np.linspace(0,1,12);P=curva([(0,1.13,.14),(0,1.05,.25),(.02,.85,.27),(.05,.68,.24)],12);v,n,t=tubo(P,.02-.008*a,7);pel.poe(v,n,t,rgb(0x5a3420),ri(v,'C_Hips'))
        for i in range(7): b=i/7*6.283;v,n,t=tubo([(.05,.7,.24),(.05+np.cos(b)*.03,.63,.24+np.sin(b)*.03),(.05+np.cos(b)*.012,.53,.24)],[.014,.02,.001],5);pel.poe(v,n,t,rgb(0x20120a),ri(v,'C_Hips'))
    else:
        L=np.linspace(-1,1,16);v,n,t=tubo(np.stack([0*L,0*L+1.788,-.128+L*.052],-1),np.sqrt(np.maximum(1-L**2,0))*.052+.0004,18);pel.poe(v,n,t,rgb(0xb88a4a)*.8,ri(v,'C_Head'));L=np.linspace(-1,1,10);v,n,t=tubo(np.stack([0*L,0*L+1.787,-.17+L*.013],-1),np.sqrt(np.maximum(1-L**2,0))*.027+.0004,14);luz.poe(v,n,t,(1,1,1),ri(v,'C_Head'));v,n,t=tubo(np.stack([0*L,0*L+1.787,-.181+L*.006],-1),np.sqrt(np.maximum(1-L**2,0))*.011+.0004,10);pel.poe(v,n,t,(0,0,0),ri(v,'C_Head'))
        P=curva([(0,1.88,-.07),(0,1.96,-.12),(0,2.06,-.13),(0,2.14,-.09)],16);v,n,t=tubo(P,.038*(1-np.linspace(0,1,16)**1.4)+.002,10,.05);pel.poe(v,n,t,rgb(0xd8c8a4),ri(v,'C_Head'))
        for l in (-1,1): v,n,t=tubo(curva([(l*.045,1.66,-.165),(l*.052,1.69,-.185),(l*.05,1.735,-.18)],8),np.linspace(.013,.001,8),7);pel.poe(v,n,t,rgb(0xe0d0a8),ri(v,'C_Head'))
    # cinto, tanga, braceletes, ombreira
    def an(cx,cy,cz,rx,rz,r,b,cor,m=30,ys=0): a=np.linspace(0,2*np.pi,m);v,n,t=tubo(np.stack([cx+np.cos(a)*rx,cy+np.sin(a)*ys,cz+np.sin(a)*rz],-1),np.full(m,r),8);met.poe(v,n,t,rgb(cor),ri(v,b))
    g=0 if boi else .03
    for y in (1.105,1.145): an(0,y,-g*.4,.205+g,.168+g*1.2,.02,'C_Hips',0x5a3a22 if y<1.12 else 0x8a7a68)
    f=lambda x,k:-.185-g*1.6+abs(x)**2*1.2-.03*k
    pano(pel,-.12,.12,1.12,.52,f,0x6a1a18 if boi else 0x5a4630,1);pano(pel,-.14,.14,1.12,.5,lambda x,k:.17+g-abs(x)**2*1.2+.04*k,0x4a1412 if boi else 0x4a3a28,4)
    for l in (-1,1): pano(pel,-.09,.09,1.12,.3,lambda x,k:x*0,0x3a2618,2+l);v=pel.v[-1];q=v.copy();v[:,0]=l*(.215+g)+l*(1.12-q[:,1])*.12;v[:,2]=q[:,0];pel.n[-1][:]=A([l,0.,0])
    L=np.linspace(-1,1,12);v,n,t=tubo(np.stack([0*L,0*L+1.125,-.19-g*1.7+L*.022],-1),np.sqrt(np.maximum(1-L**2,0))*.055+.001,14);met.poe(v,n,t,rgb(0xc89a48),ri(v,'C_Hips'))
    for s,l in (('L',-1),('R',1)):
        v,n,t=tubo([(l*q,1.533,-.022) for q in (.46,.462,.52,.578,.58)],[.07,.088,.084,.076,.06],14);met.poe(v,n,t,rgb(0x4a4038),ri(v,s+'_LowerArm'))
        for q in (.47,.57):
            v,n,t=tubo([(l*(q+k*.006),1.533,-.022) for k in (-1,-.6,.6,1)],[.08,.094,.094,.08],14);met.poe(v,n,t,rgb(0xa8803c),ri(v,s+'_LowerArm'))
        for i in range(5): b=i/5*6.283;d=A([0,np.cos(b),np.sin(b)]);p=A([l*.52,1.533,-.022]);v,n,t=tubo([p+d*.07,p+d*.1,p+d*.135],[.016,.012,.001],6);met.poe(v,n,t,rgb(0x9a9088),ri(v,s+'_LowerArm'))
    l,s=(-1,'L')
    for i in range(3):
        U,Vv=np.meshgrid(np.linspace(0,2*np.pi,20),np.linspace(.0,1.15,7));R=.178-i*.014;c=A([l*(.235+i*.055),1.55-i*.012,0]);q=l*(-.35-i*.38);px,py,pz=np.sin(Vv)*np.cos(U)*R,np.cos(Vv)*R*.92,np.sin(Vv)*np.sin(U)*R;v=np.stack([px*np.cos(q)-py*np.sin(q),px*np.sin(q)+py*np.cos(q),pz],-1).reshape(-1,3)+c;t=[]
        for a in range(6):
            for b in range(19): k=a*20+b;t+=[[k,k+1,k+20],[k+1,k+21,k+20]]
        t=A(t);n=lis(v,t)
        if (n*(v-c)).sum()<0: n=-n;t=t[:,::-1]
        met.poe(v,n,t,rgb(0x4c453e)*(1+.25*i),ri(v,s+'_UpperArm'))
        e=np.linspace(0,2*np.pi,20);R2=R*1.0;px,py,pz=np.sin(1.15)*np.cos(e)*R2,np.full(20,np.cos(1.15)*R2*.92),np.sin(1.15)*np.sin(e)*R2;v,n,t=tubo(np.stack([px*np.cos(q)-py*np.sin(q),px*np.sin(q)+py*np.cos(q),pz],-1)+c,np.full(20,.009),6);met.poe(v,n,t,rgb(0xa8803c),ri(v,s+'_UpperArm'))
        d=A([-np.sin(q),np.cos(q),0]);p=c+d*(R*.9);v,n,t=tubo([p,p+d*.05,p+d*.12+A([0,.02,0])],[.026,.018,.001],8);pel.poe(v,n,t,rgb(0xd8c8a4),ri(v,s+'_UpperArm'))
    # correia no peito
    P=curva([(-.2,1.6,-.1),(-.1,1.5,-.215-g),(.03,1.38,-.2-g),(.13,1.27,-.17-g*2.4),(.2,1.17,-.1-g)],18);v,n,t=tubo(P,np.full(18,.017),6);pel.poe(v,n,t,rgb(0x2a1a10),ri(v,'C_Chest'))
    o=b''.join(p.sai() for p in (pel,met,luz));open(saida,'wb').write(o);print(saida,len(o)//1024,'KB',[p.k for p in (pel,met,luz)])
if __name__=='__main__': faz(True,'mod/touro.bin');faz(False,'mod/ciclope.bin')
