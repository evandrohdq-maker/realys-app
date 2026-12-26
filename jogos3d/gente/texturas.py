# Texturas feitas por nós: fios de cabelo (com transparência) e relevo de couro, tecido e metal
import numpy as np,cv2
from scipy.spatial import cKDTree
r=np.random.default_rng(11);W=1024;L=2048
cor=np.zeros((L,L),np.float32);al=np.zeros((L,L),np.float32);nc=4;cw=int(L*.94)//nc
for c in range(nc):
    dens=[420,300,190,90][c]
    for cam in range(3):
        for i in range(dens//3+20):
            u0=cw*(.5+.44*np.sin((r.random()-.5)*np.pi));am=cw*.03*r.random();f=r.random()*6;k=1+2*r.random();x1=(r.random()-.5)*cw*.16;fim=L*(1-.42*r.random()**1.6*(1 if c else .7));m=40;y=np.linspace(L*.09*r.random()**.8,fim,m);t=y/L;x=np.clip(u0+am*np.sin(t*k*3+f)+x1*t*t,3,cw-3)+c*cw;b=[.68,.82,.96][cam]*(.88+.2*r.random());g=np.interp(np.linspace(0,1,m),[0,.7,1],[5.2,4.2,1.2])*[1.5,1.05,.7][cam]
            for j in range(m-1):
                p,q=(int(x[j]*8),int(y[j]*8)),(int(x[j+1]*8),int(y[j+1]*8));w=max(1,int(round(g[j])));cv2.line(cor,p,q,float(b*(.86+.14*np.sin(t[j]*9+f))),w,cv2.LINE_AA,3);cv2.line(al,p,q,1.,w,cv2.LINE_AA,3)
x0=nc*cw # faixa fechada: touca e tranças
al[:,x0:]=1;cor[:,x0:]=.78
for i in range(90): x=x0+(L-x0)*r.random();cv2.line(cor,(int(x),0),(int(x+(r.random()-.5)*20),L),float(.66+.34*r.random()),2,cv2.LINE_AA)
cor=cv2.resize(cor,(W,W),interpolation=cv2.INTER_AREA);al=cv2.resize(al,(W,W),interpolation=cv2.INTER_AREA);k=np.maximum(al,1e-3);bl=cv2.blur(cor,(15,31))/np.maximum(cv2.blur(al,(15,31)),1e-3);co=np.where(al>.05,np.clip(cor/k,0,1),bl)
cv2.imwrite('mod/fios.webp',np.dstack([np.clip(co,0,1)*255]*3+[np.clip(al*1.25,0,1)*255]).astype(np.uint8),[64,62])
N=512;fx=np.fft.fftfreq(N)[:,None]*N;fy=np.fft.fftfreq(N)[None]*N;q=np.hypot(fx,fy)
def ruido(a,b,s): h=np.fft.fft2(np.random.default_rng(s).normal(size=(N,N)));h*=np.exp(-((q-a)/b)**2);o=np.real(np.fft.ifft2(h));return (o-o.min())/(o.max()-o.min())
def cel(n,s): P=np.random.default_rng(s).random((n,2))*N;P=np.concatenate([P+[a*N,b*N] for a in(-1,0,1) for b in(-1,0,1)]);d,_=cKDTree(P).query(np.stack(np.meshgrid(np.arange(N),np.arange(N),indexing='ij'),-1).reshape(-1,2),k=2);return np.clip((d[:,1]-d[:,0])/6,0,1).reshape(N,N)
co=cel(2600,1)*.5+cel(420,2)*.3+ruido(6,7,3)*.4+ruido(90,40,5)*.12
y,x=np.mgrid[0:N,0:N]/N*2*np.pi;te=(np.sin(x*48)*np.sin(y*48)*.5+.5)*.5+ruido(40,30,6)*.3+ruido(5,5,7)*.4
me=ruido(16,9,8)*.7+ruido(120,60,9)*.2+cel(60,10)*.15
f=lambda a:np.clip((a-np.percentile(a,1))/(np.percentile(a,99)-np.percentile(a,1)),0,1)*255
cv2.imwrite('mod/relevo.jpg',np.dstack([f(me),f(te),f(co)]).astype(np.uint8),[1,86])
