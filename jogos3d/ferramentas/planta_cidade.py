# planta de uma cidade de ilha: python3 planta_cidade.py estilo graus_castelo graus_igreja arma,arm,poc,anel,depo(graus) giro saida [reta] (reta = terra comprida: só as ruas do norte e do sul) -> saida.js, .json e .png (bloco para src/cidades9.js)
import math,json,sys
EST,GC,GI=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]);GL=[float(q) for q in sys.argv[4].split(',')];GIRO=float(sys.argv[5]);SAI=sys.argv[6]
MURO=78;ANEL=52;KK=1.2;K={1:(10.68,9.0),2:(12.36,11.04),3:(20.52,11.28)};PUX=3.3*KK
def pol(g,r):return (math.sin(math.radians(g))*r,-math.cos(math.radians(g))*r)
def curva(a,b,c):
    dx,dz=b[0]-a[0],b[1]-a[1];mx=(a[0]+b[0])/2-dz*c;mz=(a[1]+b[1])/2+dx*c;n=max(2,math.ceil(math.hypot(dx,dz)/1.6));l=[]
    for k in range(n+1):
        t=k/n;u=1-t;l.append((u*u*a[0]+2*u*t*mx+t*t*b[0],u*u*a[1]+2*u*t*mz+t*t*b[1]))
    return l
vias=[]
for (x,z),c in ([((0,-150),0)] if len(sys.argv)>7 else zip([(0,-150),(230,-10),(-230,-10)],[.03,-.04,.05])):
    d=math.hypot(x,z);vias.append(([p for p in curva((x/d*9,z/d*9),(x,z),c) if math.hypot(*p)<MURO+4],5))
vias.append(([(0,k*1.6) for k in range(5,55)],5))
CAST=pol(GC,61);ca=math.atan2(-CAST[0],-CAST[1]);IG=pol(GI,31);ia=math.atan2(-IG[0],-IG[1]);ik=1.08
vias.append(([(CAST[0]*t/20,CAST[1]*t/20) for t in range(3,17)],5))
def loc(c,px,pz):
    x,z,w,dp,a=c;p,q=px-x,pz-z;return math.cos(a)*p-math.sin(a)*q,math.sin(a)*p+math.cos(a)*q
def dist(c,px,pz):
    u,v=loc(c,px,pz);return math.hypot(max(0,abs(u)-c[2]/2),max(0,abs(v)-c[3]/2))
def cantos(c):
    x,z,w,dp,a=c;return [(x+math.cos(a)*u+math.sin(a)*v,z-math.sin(a)*u+math.cos(a)*v) for u in(-w/2,-w/4,0,w/4,w/2) for v in(-dp/2,0,dp/2)]
def lado(c,u,v,k=1):x,z,a=c;return (x+(math.cos(a)*u+math.sin(a)*v)*k,z+(-math.sin(a)*u+math.cos(a)*v)*k)
S={'arma':(GL[0],7.2,5.8,2.8,2.5,31),'arm':(GL[1],7,5.8,2.8,2.6,33),'poc':(GL[2],7,5.6,2.7,2.5,35),'anel':(GL[3],6.8,5.6,2.7,2.7,37),'depo':(GL[4],6.8,5.6,2.7,2.5,39)}
LO=[];fix=[]
for k,(g,w,d,h1,h2,s) in S.items():
    x,z=pol(g,21.5);a=math.atan2(-x,-z);LO.append([round(x,2),round(z,2),w,d,h1,h2,s,k,round(a,3)]);fix.append((x,z,w+1,d+3,a))
c0=lado((*IG,ia),0,-1.6*ik);fix.append((*c0,12.5+2,22.7+2,ia));c1=lado((*CAST,ca),0,.5);fix.append((*c1,27,18.5,ca))
post=[]
def ok(c,folga=.8):
    cs=cantos(c)
    for l,w in vias:
        if any(dist(c,*p)<w/2+1 for p in l):return False
    if any(abs(math.hypot(*q)-ANEL)<2.6 for q in cs):return False
    if max(math.hypot(*q) for q in cs)>MURO-1.8:return False
    if min(math.hypot(*q) for q in cs)<29:return False
    for o in fix+post:
        if any(dist(o,*q)<folga for q in cs) or any(dist(c,*q)<folga for q in cantos(o)):return False
    x,z,w,dp,a=c
    for k in (1.5,3,4.5):
        px,pz=x+math.sin(a)*(dp/2+k),z+math.cos(a)*(dp/2+k)
        if any(dist(o,px,pz)<1 for o in fix+post):return False
    return True
casas=[]
PAT=3.1 # patio na frente
def poe(R,fora,a0,t):
    w,dp=K[t]
    for k in range(0,630):
        a=a0+(1 if k%2 else -1)*(k//2)*.01;x,z=math.sin(a)*R,math.cos(a)*R;g=a if fora else a+math.pi;g=math.atan2(math.sin(g),math.cos(g))
        cx=x+math.cos(g)*PUX/2+math.sin(g)*PAT/2;cz=z-math.sin(g)*PUX/2+math.cos(g)*PAT/2;c=(cx,cz,w+PUX,dp+PAT,g)
        if ok(c):post.append(c);casas.append([round(x,2),round(z,2),*K[t],3.3,{1:3.4,2:4.4,3:4.6}[t],0,None,round(g,3),t]);return True
    return False
tam=[1,2,1,1,2,2,1,1,2]
for i in range(3):poe(66.8,False,([1.05,2.4,4.05][i]+GIRO),3)
mans=len(casas)
fila=tam+[1,2,1,1,2,1,2,1,1,2,1,1,2,1,1,1,1]
n=0
for i,t in enumerate(fila):
    a=i*2.39996+GIRO
    if poe({1:67.2,2:66.6}[t],False,a,t) or poe({1:40.6,2:40.2}[t],True,a,t) or (t==2 and (poe(67.2,False,a,1) or poe(40.6,True,a,1))):n+=1
# ordem: os 9 primeiros numeros sao casas de sempre; mansoes vao depois
m=casas[:mans];r=casas[mans:];ordem=r[:9]+m+r[9:]
for i,c in enumerate(ordem):c[6]=11+i*3
print('mansoes',mans,'casas',len(ordem),[c[9] for c in ordem],file=sys.stderr)
out=LO+[c+[EST] for c in ordem]
js=lambda c:'    ['+', '.join('undefined' if v is None else "'"+v+"'" if isinstance(v,str) else str(v) for v in c)+']'
open(SAI+'.js','w').write(',\n'.join(js(c) for c in out))
json.dump({'cast':CAST,'ca':ca,'ig':[GI,31,ik]},open(SAI+'.json','w'))
from PIL import Image,ImageDraw
I=Image.new('RGB',(900,900),'#486');D=ImageDraw.Draw(I);f=lambda p:(450+p[0]*5.3,450+p[1]*5.3)
for r in(MURO,ANEL,10.5):D.ellipse([450-r*5.3,450-r*5.3,450+r*5.3,450+r*5.3],outline='#ddd',width=3)
for l,w in vias:D.line([f(p) for p in l],fill='#cba',width=int(w*5))
def cx4(c):
    x,z,w,dp,a=c;return [f((x+math.cos(a)*u+math.sin(a)*v,z-math.sin(a)*u+math.cos(a)*v)) for u,v in((-w/2,-dp/2),(w/2,-dp/2),(w/2,dp/2),(-w/2,dp/2))]
for c in fix:D.polygon(cx4(c),fill='#a44')
for c in post:D.polygon(cx4(c),fill='#eb8',outline='#000');D.line([f(c[:2]),f((c[0]+math.sin(c[4])*6,c[1]+math.cos(c[4])*6))],fill='#00f',width=2)
I.save(SAI+'.png')
