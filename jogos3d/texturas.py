# Pinta as superfícies medievais (pedra, madeira, telha, chão...) e junta em mod/sup_cor.jpg e mod/sup_alto.jpg (4x4 quadros).
# Cada quadro emenda nos quatro lados. Rode: python3 texturas.py
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt
from scipy.spatial import cKDTree
N=512; r=np.random.default_rng(11); Y,X=np.mgrid[0:N,0:N]/N
def ru(b=1.8,lo=1,sx=1,sy=1):
    f=np.fft.fftfreq(N)*N; k=np.hypot(f[None,:]*sx,f[:,None]*sy); k[k<lo]=1e9
    n=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*k**-b).real; return (n-n.mean())/n.std()
def n01(a,s=2.2): return np.clip(a/s*.5+.5,0,1)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def cor(h): return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
def mix(a,b,t): return a*(1-t[...,None])+b*t[...,None]
def blur(a,s): return gf(a,s,mode='wrap')
def vor(n,jit=1,seed=1,ax=1):
    q=np.random.default_rng(seed); g=int(n); p=np.array([[(i+.5+jit*(q.random()-.5))/g,(j+.5+jit*(q.random()-.5))/(g*ax)] for i in range(g) for j in range(int(g*ax))])
    P=np.concatenate([p+[a,b] for a in(-1,0,1) for b in(-1,0,1)]); w=np.stack([X+ru(1.7,3)*.004,Y+ru(1.7,3)*.004],-1).reshape(-1,2)
    d,i=cKDTree(P).query(w,k=3); m=len(p); return d[:,0].reshape(N,N),d[:,1].reshape(N,N),(i[:,0]%m).reshape(N,N),m
def sombra(h,f=2.2): # luz de cima à esquerda pintada de leve
    return np.clip(1+(np.roll(h,2,0)-np.roll(h,-2,0))*-f+(np.roll(h,2,1)-np.roll(h,-2,1))*-f*.6,.45,1.6)
def trinca(n=5,seed=3):
    d1,d2,_,_=vor(n,1,seed); return 1-sm(.0,.006,(d2-d1)+np.abs(ru(1.5,4))*.004)
def blocos(rows,wmin,wmax,seed,gap=.007):
    q=np.random.default_rng(seed); h=np.zeros((N,N)); idc=np.zeros((N,N),int); k=0; dx=ru(1.6,4)*.0022; dy=ru(1.6,4)*.0022; x=(X+dx)%1; y=(Y+dy)%1
    alt=q.uniform(.8,1.25,rows); alt=np.cumsum(alt/alt.sum()); y0=0
    for a in alt:
        ws=[]; 
        while sum(ws)<1: ws.append(q.uniform(wmin,wmax))
        ws=np.array(ws)/sum(ws); o=q.random(); c=0
        for w in ws:
            u=(x-o-c)%1; m=(u<w)&(y>=y0)&(y<a+1e-9); d=np.minimum(np.minimum(u,w-u),np.minimum(y-y0,a-y)); h[m]=d[m]; k+=1; idc[m]=k; c+=w
        y0=a
    return h,idc,k
out=[]
def poe(c,h): out.append((np.clip(c,0,1),np.clip(h,0,1)))
def porid(idc,k,seed,a,b): return np.random.default_rng(seed).uniform(a,b,k+2)[idc]
# 0 muralha
d,i,k=blocos(6,.14,.3,2); e=sm(.004,.024,d+ru(1.5,6)*.0016); g=ru(1.5,5); t=trinca(4,8)*(porid(i,k,5,0,1)>.6)
c=mix(cor('#5a5752'),cor('#a39c8e'),n01(g*.7+porid(i,k,3,-1.6,1.6))); c=mix(c,cor('#7a6a55'),sm(.6,1.6,ru(2,2))*.6); mo=sm(.5,1.6,ru(1.9,2)+(1-e)*1.2); c=mix(c,cor('#4a5636'),mo*.55); c*=(.32+.68*e)[...,None]; c*=(1-t*.55)[...,None]
h=e*(.62+porid(i,k,9,-.1,.12)+g*.045)-t*.2; poe(c*sombra(h)[...,None],h)
# 1 piso
d,i,k=blocos(4,.2,.34,21); e=sm(.003,.014,d+ru(1.5,5)*.002); g=ru(1.6,4); t=trinca(5,31)*(porid(i,k,6,0,1)>.35)
c=mix(cor('#55524f'),cor('#918a7f'),n01(g*.8+porid(i,k,23,-1.3,1.3))); c=mix(c,cor('#3f3a33'),sm(.3,1.8,ru(2.1,1))*.6); c*=(.3+.7*e)[...,None]*(1-t*.6)[...,None]; h=e*(.7+porid(i,k,8,-.08,.08)+g*.03)-t*.22; poe(c*sombra(h,1.6)[...,None],h)
# 2 rocha
g=ru(1.75,1,1,2.2); rg=1-np.abs(ru(1.7,2,1,2)); f=ru(1.2,8); h=n01(g*.8+rg*.8,3); c=mix(cor('#3f3d42'),cor('#96908a'),n01(g+f*.35+rg*.5)); c=mix(c,cor('#5b5f42'),sm(.9,1.9,ru(2,2))*.6); poe(c*sombra(h,3)[...,None],h)
# 3 madeira
q=4; a=np.floor(X*q).astype(int); u=(X*q)%1; e=sm(0,.07,np.minimum(u,1-u)); gr=np.zeros((N,N))
for j in range(q): gr=np.where(a==j,ru(1.5,3,.12,1.0),gr) if False else np.where(a==j,ru(1.5,4,1,8),gr)
gr2=ru(1.3,10,1,14); c=mix(cor('#2e2119'),cor('#7d5b3c'),n01(gr*.9+gr2*.5+np.array([-.5,.4,-.1,.6])[a])); c*=(.35+.65*e)[...,None]; h=e*(.6+gr*.07+gr2*.05); poe(c*sombra(h,1.8)[...,None],h)
# 4 reboco
g=ru(1.9,1); f=ru(1.2,10); c=mix(cor('#8f8169'),cor('#cdbd9d'),n01(g*.8+f*.3)); c=mix(c,cor('#5f5140'),sm(.7,1.9,ru(1.8,2,3,1))*.7); t=trinca(4,77)*.5; c*=(1-t*.7)[...,None]; h=.6+f*.05+g*.05-t*.15; poe(c*sombra(h,2)[...,None],h)
# 5 telha
rw=10; cl=9; row=np.floor(Y*rw).astype(int); v=(Y*rw)%1; xx=X*cl+(row%2)*.5; col=np.floor(xx).astype(int)%cl; u=xx%1; e=sm(0,.09,np.minimum(u,1-u)); ident=row*cl+col; b=np.random.default_rng(4).uniform(-1.3,1.3,rw*cl)[ident]; bo=v+.12*(2*u-1)**2; e*=sm(0,.12,v)
c=mix(cor('#2c2f3a'),cor('#6a6c78'),n01(b+ru(1.5,5)*.6)); c=mix(c,cor('#54502f'),sm(1,2,ru(2,2))*.5); c*=(.35+.65*e)[...,None]*(.6+.4*v)[...,None]; h=e*(.35+.5*v)+b*.03; poe(c,h)
# 6 ferro
g=ru(1.6,2); f=ru(1.0,14); c=mix(cor('#3b3e47'),cor('#9aa0ab'),n01(g*.8+f*.5)); c=mix(c,cor('#6b3f24'),sm(.6,1.6,ru(1.8,3))*.75); h=.6+g*.04+f*.04; poe(c*sombra(h,2)[...,None],h)
# 7 ouro velho
c=mix(cor('#6b4716'),cor('#e0b254'),n01(ru(1.6,2)+ru(1.1,12)*.4)); c=mix(c,cor('#3a2a12'),sm(.9,1.8,ru(1.7,3))*.7); h=.6+ru(1.4,6)*.05; poe(c,h)
# 8 casca
g=ru(1.5,3,1,6); rd=1-np.abs(ru(1.5,4,1,5)); h=n01(rd*1.2+g*.5,2.4); c=mix(cor('#1f1812'),cor('#6f5a45'),h*.9); c=mix(c,cor('#4d5936'),sm(.9,1.9,ru(2,2))*.6); poe(c*sombra(h,1.6)[...,None],h)
# 9 folhas
c=np.ones((N,N,3))*cor('#0f1a10'); h=np.zeros((N,N)); q=np.random.default_rng(6)
for j in range(2600):
    z=j/2600; cx,cy=q.integers(0,N,2); L=q.uniform(11,20); w=L*.42; an=q.uniform(0,6.28); R=int(L)+1; yy,xx=np.mgrid[-R:R+1,-R:R+1]; a=(xx*np.cos(an)+yy*np.sin(an))/L; b_=(-xx*np.sin(an)+yy*np.cos(an))/w; m=(np.abs(b_)<(1-a*a)*.9)&(np.abs(a)<1); iy=(cy+yy)%N; ix=(cx+xx)%N; cc=cor('#24361f')*(1-z)+cor('#7d9450')*z; cc=cc*q.uniform(.75,1.2); s=(.72+.3*(b_>0)-.25*(np.abs(b_)<.08)); c[iy[m],ix[m]]=cc*s[m][:,None]; h[iy[m],ix[m]]=.2+.75*z
poe(c,h)
# 10 pano
g=ru(1.7,1,3,1); tr=(np.sin(X*N*np.pi/2)*np.sin(Y*N*np.pi/2)); c=mix(cor('#3f0a12'),cor('#a32230'),n01(g+tr*.25)); c=mix(c,cor('#2a1a16'),sm(1,2,ru(1.8,2))*.6); poe(c,.5+g*.12+tr*.03)
# 11 osso
g=ru(1.6,2); f=ru(1.1,12); t=trinca(6,55)*.6; c=mix(cor('#7d6d52'),cor('#d9ceb2'),n01(g*.7+f*.3+.4)); c=mix(c,cor('#4a3a26'),sm(.7,1.8,ru(1.8,3))*.6); c*=(1-t*.5)[...,None]; poe(c,.6+f*.05-t*.2)
# 12 calçamento
d1,d2,i,k=vor(9,.75,14); e=sm(.004,.03,d2-d1); b=np.random.default_rng(5).uniform(-1.3,1.3,k)[i]; g=ru(1.5,6); c=mix(cor('#4d4943'),cor('#978d7e'),n01(b+g*.5)); c=mix(c,cor('#3f4a2c'),(1-e)*.6); c*=(.35+.65*e)[...,None]; h=e*(.5+.3*sm(0,.06,d2-d1))+b*.03; poe(c*sombra(h,2)[...,None],h)
# 13 capim
c=mix(cor('#26301a'),cor('#4a5a2c'),n01(ru(1.8,2))); h=np.full((N,N),.2); q=np.random.default_rng(8)
for j in range(15000):
    z=j/15000; x0,y0=q.integers(0,N,2); L=q.integers(9,22); s=q.uniform(-.5,.5); cc=(cor('#2c3a1c')*(1-z)+cor('#8b9550')*z)*q.uniform(.75,1.2)
    if q.random()<.12: cc=cor('#8a7647')*q.uniform(.7,1.05)
    t=np.arange(L); iy=(y0-t)%N; ix=(x0+(t*s*(t/L)).astype(int))%N; c[iy,ix]=cc*(.6+.5*(t/L))[:,None]; h[iy,ix]=.3+.6*z*(t/L)
poe(c,h)
# 14 neve
g=ru(1.9,1); f=ru(1.2,16); c=mix(cor('#9fb0c6'),cor('#eef3fa'),n01(g*.7+f*.25+.5)); poe(c,.5+g*.12+f*.03)
# 15 cinza
t=trinca(6,91); g=ru(1.7,2); c=mix(cor('#38302f'),cor('#7d6d66'),n01(g+ru(1.1,14)*.4)); c*=(1-t*.65)[...,None]; h=.6+g*.08-t*.35; poe(c*sombra(h,2)[...,None],h)
A=np.zeros((4*N,4*N,3)); B=np.zeros((4*N,4*N))
for j,(c,h) in enumerate(out): a,b=j//4*N,j%4*N; A[a:a+N,b:b+N]=c; B[a:a+N,b:b+N]=h
Image.fromarray((A*255).astype('uint8')).save('mod/sup_cor.jpg',quality=80); Image.fromarray((B*255).astype('uint8')).save('mod/sup_alto.jpg',quality=72)
