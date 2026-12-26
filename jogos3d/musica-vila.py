# Música da cidade (composição própria do Realyz). python3 musica-vila.py  → ../public/musica-vila.mp3 (precisa de numpy, scipy e ffmpeg)
import numpy as np, subprocess, os
from scipy.signal import fftconvolve, butter, sosfilt, lfilter
SR=44100; BT=60/90; L=int(32*3*BT*SR); rng=np.random.default_rng(7)
TOT=L+SR*8; seco=np.zeros((2,TOT)); eco=np.zeros((2,TOT))
hz=lambda n:440*2**((n-69)/12)
def filt(x,lo=None,hi=None,o=2):
    if hi: x=sosfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    if lo: x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    return x
def poe(x,beat,v,pan=0,mol=.4,hum=.008):
    i=max(0,int((beat*BT+rng.normal(0,hum))*SR)); n=min(len(x),TOT-i); a=(pan+1)*np.pi/4
    for c,g in ((0,np.cos(a)),(1,np.sin(a))): seco[c,i:i+n]+=x[:n]*v*g*(1-mol*.5); eco[c,i:i+n]+=x[:n]*v*g*mol
def env(n,a,r):
    e=np.ones(n); a=min(int(a*SR),n//2); r=min(int(r*SR),n//2); e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2; e[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2; return e
def harpa(n,d=2.6,br=.5):  # corda dedilhada
    f=hz(n); P=SR/f; N=int(P); fr=P-N; m=int(d*SR); x=np.zeros(m); b=filt(rng.uniform(-1,1,N),hi=min(9000,f*9)*br+600); x[:N]=b-b.mean(); g=.9965 if n<60 else .9945
    a=np.zeros(N+2); a[0]=1; a[N-1]=-g*.5*(1-fr); a[N]=-g*.5; a[N+1]=-g*.5*fr; y=lfilter([1],a,x); return y/np.abs(y).max()*env(m,.001,.4)
def flauta(n,d,vib=1):
    m=int((d+.12)*SR); t=np.arange(m)/SR; f=hz(n); vb=vib*.0055*np.clip((t-.25)/.5,0,1)*np.sin(2*np.pi*5.1*t+rng.uniform(0,6)); sc=-.018*np.exp(-t*26); ph=2*np.pi*np.cumsum(f*(1+vb+sc))/SR
    x=np.sin(ph)+.34*np.sin(2*ph+.4)+.13*np.sin(3*ph)+.045*np.sin(4*ph); ar=filt(rng.normal(0,1,m),f*.9,min(f*3.2,15000)); ar=ar/np.abs(ar).max(); am=1+.10*np.clip((t-.25)/.5,0,1)*np.sin(2*np.pi*5.1*t)
    return (x*.6*am+ar*(.05+.22*np.exp(-t*30)))*env(m,.045,.13)
def arcos(n,d,atq=.35,br=2600,vz=6):
    m=int((d+.45)*SR); t=np.arange(m)/SR; y=np.zeros((2,m))
    for k in range(vz):
        f=hz(n)*2**(rng.normal(0,6)/1200); vb=.0045*np.sin(2*np.pi*rng.uniform(4.6,5.8)*t+rng.uniform(0,6))*np.clip(t/.6,0,1); ph=(np.cumsum(f*(1+vb))/SR+rng.uniform())%1; dt=f/SR
        s=2*ph-1; a=ph<dt; s[a]-=(-(ph[a]/dt-1)**2); b=ph>1-dt; s[b]-=((ph[b]-1)/dt+1)**2; p=k/(vz-1); y[0]+=s*(1-p*.8); y[1]+=s*(.2+p*.8)
    y=np.stack([filt(c,hi=br) for c in y]); y=y+.5*np.stack([filt(c,900,1700,1) for c in y]); return y/vz*env(m,atq,.45)
def coro(n,d):
    m=int((d+.7)*SR); t=np.arange(m)/SR; y=np.zeros((2,m))
    for k in range(8):
        f=hz(n)*2**(rng.normal(0,9)/1200); ph=np.cumsum(f*(1+.006*np.sin(2*np.pi*rng.uniform(4.2,5.6)*t+rng.uniform(0,6))))/SR+rng.uniform(); s=2*(ph%1)-1; y[0]+=s*rng.uniform(.3,1); y[1]+=s*rng.uniform(.3,1)
    o=0
    for f,w,q in ((560,1,90),(920,.55,110),(2600,.10,200)): o=o+w*np.stack([sosfilt(butter(2,[f-q,f+q],'band',fs=SR,output='sos'),c) for c in y])
    return o/3*env(m,.6,.7)
def poe2(y,beat,v,mol=.5):
    i=max(0,int((beat*BT-.05)*SR)); n=min(y.shape[1],TOT-i); seco[:,i:i+n]+=y[:,:n]*v*(1-mol*.5); eco[:,i:i+n]+=y[:,:n]*v*mol
def trompa(n,d):
    m=int((d+.3)*SR); t=np.arange(m)/SR; f=hz(n); ph=2*np.pi*f*t; e=env(m,.16,.3); return sum(np.sin(k*ph+.2*k)*(.72**k)*e**(1+k*.35) for k in range(1,9))*.5
def bumbo(f=62):
    m=int(1.1*SR); t=np.arange(m)/SR; return np.sin(2*np.pi*(f*t+f*.9*(1-np.exp(-t*24))/24))*np.exp(-t*5.2)+.25*filt(rng.normal(0,1,m),hi=900)*np.exp(-t*38)
def pele():
    m=int(.4*SR); t=np.arange(m)/SR; return .5*np.sin(2*np.pi*165*t)*np.exp(-t*20)+.5*filt(rng.normal(0,1,m),500,3800)*np.exp(-t*30)
def guizo():
    m=int(.3*SR); t=np.arange(m)/SR; return filt(rng.normal(0,1,m),6500,14000)*np.exp(-t*22)
G,D,Em,C,Bm,Am=[43,55,59,62],[42,54,57,62],[40,55,59,64],[36,55,60,64],[47,54,59,62],[45,57,60,64]
AC=[G,D,Em,C,G,D,C,D, G,D,Em,Bm,C,G,Am,D, Em,Bm,C,G,Am,Em,C,D, G,Bm,C,G,C,D,G,G]
ME=[[(71,1.5),(72,.5),(74,1)],[(69,2),(66,1)],[(67,1),(71,1),(76,1)],[(76,2),(72,1)],[(74,1),(71,1),(67,1)],[(69,2),(74,1)],[(72,1),(71,.5),(69,.5),(67,1)],[(69,3)],
 [(71,1.5),(72,.5),(74,1)],[(69,2),(74,1)],[(79,1.5),(78,.5),(76,1)],[(78,2),(74,1)],[(76,1),(74,.5),(72,.5),(76,1)],[(74,2),(71,1)],[(72,1),(71,1),(69,1)],[(69,2),(66,1)],
 [(76,2),(79,1)],[(78,1),(74,2)],[(76,1.5),(74,.5),(72,1)],[(74,3)],[(72,1),(76,1),(81,1)],[(79,2),(76,1)],[(76,1),(74,1),(72,1)],[(74,2),(78,1)],
 [(79,2),(74,1)],[(78,1),(74,1),(71,1)],[(76,1.5),(74,.5),(72,1)],[(71,2),(67,1)],[(72,1),(76,1),(74,1)],[(69,1),(71,1),(66,1)],[(67,3)],[]]
for b,(a,mel) in enumerate(zip(AC,ME)):
    p=b//8; t0=b*3; q=[a[0]+12,a[1],a[2],a[3],a[2]+12,a[3]]
    for i in range(6): poe(harpa(q[i] if p!=2 else [a[0]+12,a[2],a[3],a[1]+12,a[3],a[2]][i]),t0+i*.5,.17 if i else .24,-.35,.45)
    if b%2==0 or p==2: poe(harpa(a[0],3.4,.35),t0,.22,-.1,.35)
    fz={0:.045,1:.058,2:.08,3:.062}[p]
    for n in a[1:]: poe2(arcos(n,3*BT,.5,1500),t0,fz)
    poe2(arcos(a[0]+(12 if a[0]<41 else 0),3*BT,.4,800),t0,fz*1.15)
    x=t0
    for n,d in mel:
        if p!=2: poe(flauta(n+12 if p==0 else n,d*BT*.97),x,.30 if p==0 else .42,.18,.5,.012)
        if p in(1,3): poe2(arcos(n-12,d*BT,.12,2400),x,.13)
        if p==2: poe2(arcos(n,d*BT,.1,4600),x,.36); poe2(arcos(n-12,d*BT,.12,2600),x,.19); poe(flauta(n+12,d*BT*.97,.6),x,.10,.25,.6)
        x+=d
    if p==2:
        for n in (a[2],a[3]): poe2(coro(n,3*BT),t0,.24,.65)
        poe(trompa(a[1]-(0 if a[1]<56 else 12),2.9*BT),t0,.075,-.3,.55)
        poe(bumbo(),t0,.26,0,.3); poe(pele(),t0+1.5,.10,.3,.4); poe(pele(),t0+2,.15,.3,.4)
    elif p in(1,3) and b<30: poe(bumbo(),t0,.19,0,.3); poe(pele(),t0+2,.10,.3,.4); poe(guizo(),t0+1,.03,.4,.4)
for i,n in enumerate([55,59,62,67,71,74]): poe(harpa(n,3),93+i*.42,.17,-.3+i*.1,.55)
# sala grande de pedra
m=int(3.4*SR); t=np.arange(m)/SR; ir=np.stack([filt(rng.normal(0,1,m)*np.exp(-t*2.1),180,5200) for _ in range(2)]); ir[:,:int(.018*SR)]=0; ir/=np.sqrt((ir**2).sum(1,keepdims=True))
y=seco+.75*np.stack([fftconvolve(eco[c],ir[c])[:TOT] for c in range(2)])
z=y[:,:L].copy(); z[:,:TOT-L]+=y[:,L:]  # a cauda do fim continua no começo: a volta não tem emenda
z=np.stack([filt(c,32) for c in z]); z=np.tanh(z/np.percentile(np.abs(z),99.9)*.62); z*=.89/np.abs(z).max()
s=int(.5*SR); w=np.concatenate([z[:,-s:],z,z[:,:s]],1); print('volta',L/SR,'s')
import wave
with wave.open('/tmp/vila.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((w.T*32767).astype('<i2').tobytes())
subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/vila.wav','-b:a','128k',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/musica-vila.mp3')],check=True)
