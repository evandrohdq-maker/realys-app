import numpy as np, struct, sys
from skimage.measure import marching_cubes
A=np.array
def cap(p,a,b,r1,r2):
    a=A(a,float);d=A(b,float)-a;t=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(r1+(r2-r1)*t)
def eli(p,c,r):
    r=A(r,float);q=(p-A(c,float))/r;k=np.linalg.norm(q,axis=-1);k2=np.linalg.norm(q/r,axis=-1)+1e-9;return np.where(k<.35,(k-1)*r.min(),k*(k-1)/k2)
def su(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def ss(a,b,k): return -su(-a,b,k)
def sm(a,b,v): k=np.clip((v-a)/(b-a),0,1);return k*k*(3-2*k)
def mix(a,b,k): return a+(b-a)*np.asarray(k)[...,None]
rgb=lambda h:A([((h>>s&255)/255)**2.2 for s in (16,8,0)])
def curva(p,n):
    from scipy.interpolate import CubicSpline
    p=A(p,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];return CubicSpline(t/t[-1],p)(np.linspace(0,1,n))
def rui(v,e,s=0):
    x,y,z=(v*e).T;return .5+.25*(np.sin(x+1.7*np.sin(y*.9+s)+s)+np.sin(y*1.3+1.9*np.sin(z*1.1+s*2)+2.1*s))*np.cos(z*.8+np.sin(x*1.2)+s)
class Bicho:
    def __init__(s): s.g={}
    def poe(s,nome,v,n,c,t,x=None):
        L=s.g.setdefault(nome,[[],[],[],[],[],0]);L[0].append(v);L[1].append(n);L[2].append(np.broadcast_to(c,v.shape));L[3].append(np.asarray(t)+L[5]);L[4].append(np.zeros((len(v),2)) if x is None else x);L[5]+=len(v)
    def sdf(s,nome,f,lo,hi,h,cor,extra=None):
        lo,hi=A(lo,float),A(hi,float);ax=[np.arange(lo[i],hi[i]+h,h) for i in range(3)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1);F=np.empty(G.shape[:3],np.float32)
        for i in range(0,len(ax[0]),24): F[i:i+24]=f(G[i:i+24])
        v,t,_,_=marching_cubes(F,0,spacing=(h,)*3);v=v+lo;e=h*.6;n=np.stack([f(v+d)-f(v-d) for d in np.eye(3)*e],-1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);t=t if (fn*n[t[:,0]]).sum()>0 else t[:,::-1]
        ao=np.clip(.35+sum(f(v+n*d)/d for d in (.03,.07,.14))/3*.72,.12,1);c=cor(v,n,ao);s.poe(nome,v,n,c,t,None if extra is None else extra(v,n));print(nome,len(v))
    def tubo(s,nome,pts,r,cor,k=9,n=16,ach=1.,x=None,pl=None):
        c=curva(pts,n);r=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(r)),r);T=np.gradient(c,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9;u=np.cross(T[0],[0.3,.1,1.]);u/=np.linalg.norm(u);V=[];N=[];U=[]
        for i in range(n):
            u=u-T[i]*(u@T[i]);u/=np.linalg.norm(u);w=np.cross(T[i],u)
            for j in range(k): a=j/k*2*np.pi;d=u*np.cos(a)+w*np.sin(a)*ach;V.append(c[i]+d*r[i]);N.append(u*np.cos(a)+w*np.sin(a)/max(ach,.15));U.append([i/(n-1),j/k])
        T_=[]
        for i in range(n-1):
            for j in range(k): a,b=i*k+j,i*k+(j+1)%k;T_+=[[a,b,a+k],[b,b+k,a+k]]
        V,N,U=A(V),A(N),A(U);xx=np.stack([np.interp(U[:,0],np.linspace(0,1,len(pl)),pl),np.full(len(U),.8)],-1) if pl is not None else U;N/=np.linalg.norm(N,axis=1,keepdims=True);c=cor(U[:,0],V) if callable(cor) else cor;s.poe(nome,V,N,c,A(T_),xx)
    def grava(s,arq):
        import json;o=b'';h=[]
        for k,(v,n,c,t,x,q) in s.g.items():
            v,n,c,t,x=[np.concatenate(a) for a in (v,n,c,t,x)];h.append([k,len(v),len(t)*3]);o+=v.astype('f4').tobytes()+n.astype('f4').tobytes()+np.ascontiguousarray(c).astype('f4').tobytes()+x.astype('f4').tobytes()+t.astype('u4').tobytes()
        j=json.dumps(h).encode();j+=b' '*(-len(j)%4);open(arq,'wb').write(struct.pack('<I',len(j))+j+o)
X=lambda p:np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1)
# corpo de quatro patas, forte. +z = frente
def corpo(p,k):
    q=X(p);H=k.get('H',.8);w=k.get('w',1.);r=k.get('r',1.);pt=k.get('pata',1.);co=k.get('corc',0)
    d=eli(p,(0,H+.0,.34),(.215*w,.27*r,.27));d=su(d,eli(p,(0,H-.02,-.02),(.19*w,.205*r,.36)),.1);d=su(d,eli(p,(0,H+.0,-.42),(.195*w,.225*r,.25)),.1)
    if co: d=su(d,eli(p,(0,H+.17,.26),(.15*w,.12+co*.4,.26)),.1)
    d=su(d,eli(q,(.1*w,H-.14,.5),(.1*w,.13,.1)),.05) # peito
    nk=A(k['cab'],float);d=su(d,cap(p,(0,H+.08,.4),tuple(nk+A([0,-.06,-.12])),.185*w*k.get('pesc',1),.135*k.get('pesc',1)),.1)
    # frente
    x=.165*w;f=eli(q,(x,H-.02,.34),(.095*w,.21,.15));f=su(f,cap(q,(x+.01,H-.12,.36),(x+.02,H*.5,.3),.105*pt,.07*pt),.05);f=su(f,cap(q,(x+.02,H*.5,.3),(x+.012,.13,.35),.07*pt,.052*pt),.03);f=su(f,eli(q,(x+.03,H*.42,.315),(.052*pt,.1,.055*pt)),.025);f=su(f,pata(q,x+.012,.38,pt,k),.035)
    # trás
    t=eli(q,(x-.005,H-.1,-.42),(.1*w,.23,.19));t=su(t,cap(q,(x+.01,H-.2,-.36),(x+.02,H*.5,-.33),.12*pt,.08*pt),.05);t=su(t,cap(q,(x+.02,H*.5,-.33),(x+.015,H*.27,-.56),.078*pt,.046*pt),.035);t=su(t,cap(q,(x+.015,H*.27,-.56),(x+.012,.09,-.47),.047*pt,.05*pt),.03);t=su(t,pata(q,x+.012,-.42,pt,k),.035)
    d=su(d,f,.05);d=su(d,t,.05)
    for i in range(4): d=ss(d,cap(q,(.25*w,H+.08,.12-i*.08),(.2*w,H-.14,.18-i*.085),.008,.008),.03)
    return np.maximum(d,.002-p[...,1])
def pata(q,x,z,pt,k):
    if k.get('casco'):
        c=cap(q,(x,.1,z-.03),(x,.045,z+.02),.062*pt,.078*pt);return ss(np.maximum(c,.002-q[...,1]),cap(q,(x,0,z+.12),(x,.1,z+.07),.008,.006),.008)
    c=eli(q,(x,.062,z),(.082*pt,.066,.1*pt))
    for i in range(4): c=su(c,eli(q,(x+(i-1.5)*.043*pt,.044,z+.088*pt-abs(i-1.5)*.012),(.027*pt,.041,.046*pt)),.01)
    return c
def garras(B,k,cor):
    w=k.get('w',1.);pt=k.get('pata',1.);x=.165*w
    for s in (-1,1):
        for z in (.38,-.42):
            for i in range(4):
                a=A([s*(x+.012+(i-1.5)*.043*pt),.05,z+.122*pt-abs(i-1.5)*.012]);B.tubo('liso',[a,a+A([0,.004,.022]),a+A([0,-.034,.045])],[.013,.011,.001],cor,7,8)
def olho(B,c,r,dire,iris,brilho=1):
    # esfera com íris e pupila pintadas
    n,m=28,20;d=A(dire,float);d/=np.linalg.norm(d);V=[];
    for i in range(m+1):
        for j in range(n): a,b=i/m*np.pi,j/n*2*np.pi;V.append([np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)])
    V=A(V);T=[]
    for i in range(m):
        for j in range(n): a,b=i*n+j,i*n+(j+1)%n;T+=[[a,b,a+n],[b,b+n,a+n]]
    k=V@d;C=np.broadcast_to(rgb(0x1a1210),V.shape)*1.;B.poe('olho',V*r+A(c),V,np.broadcast_to(A(rgb(iris)),V.shape),A(T),np.stack([k,V[:,0]*0+(d[0])],-1))

def palpebra(d,w,c,r,dire,abre=.52,inc=.3): # pálpebra em volta do olho, com olhar bravo
    a=np.stack([np.abs(w[...,0]),w[...,1],w[...,2]],-1)-A(c);n=A(dire,float);n/=np.linalg.norm(n);u=np.cross([0,1,0],n);u/=np.linalg.norm(u);v=np.cross(n,u);x,y,z=a@u,a@v,a@n;X_=x*np.cos(inc)+y*np.sin(inc);Y=-x*np.sin(inc)+y*np.cos(inc);q=np.stack([X_,Y,z],-1)
    d=su(d,np.linalg.norm(a,axis=-1)-(r+.0085),.016);return ss(d,eli(q,(0,-.001,r*1.0),(r*1.02,r*abre,r*1.25)),.0045)
