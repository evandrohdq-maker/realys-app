# Gravura de folhas e espirais para a armadura élfica (desenho nosso, repete sem emenda)
import numpy as np,cv2
N=1024;S=3;im=np.zeros((N*S,N*S),np.uint8)
def lin(P,w):
    P=np.array(P)
    for dx in(-1,0,1):
        for dy in(-1,0,1):
            q=(P+[dx*N,dy*N])*S
            if q.max()<0 or q.min()>N*S*2: continue
            for i in range(len(q)-1): cv2.line(im,tuple(int(z) for z in q[i]),tuple(int(z) for z in q[i+1]),255,max(1,int(w[i]*S)),cv2.LINE_AA)
def espiral(c,r,a0,giro,volta=1.6,w=11):
    t=np.linspace(0,1,70);a=a0+giro*t*volta*2*np.pi;R=r*(1-t)**.8;p=np.stack([c[0]+R*np.cos(a),c[1]+R*np.sin(a)],1);lin(p,w*(1-.65*t));cv2.circle(im,(int(c[0]%N*S),int(c[1]%N*S)),int(w*.8*S),255,-1,cv2.LINE_AA)
    for k in(.14,.3,.46): # folhas
        i=int(k*70);d=p[i]-np.array(c);d/=np.linalg.norm(d);g=np.array([-d[1],d[0]])*giro;L=r*.42*(1-k*.8);u=np.linspace(0,1,16)[:,None];q=p[i]+d*L*np.sin(u*1.4)+g*L*u**1.6*.9;lin(q,(w*1.5*np.sin(np.pi*np.linspace(.12,1,16))+1))
for i in range(4):
    for j in range(4):
        x=(i+.5)*N/4+(j%2)*N/8;y=(j+.5)*N/4;g=1 if (i+j)%2 else -1;espiral((x,y),N/8*.98,(np.pi/2)*(i+j),g)
im=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA)
b=np.tile(im,(3,3));h=cv2.GaussianBlur(b,(0,0),1.1)[512:1024,512:1024];cv2.imwrite('../mod/filigrana.jpg',h,[1,82])
