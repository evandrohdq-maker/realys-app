import numpy as np, math, random, base64, re
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt, map_coordinates as mc, zoom
W,H=1200,1900; R=np.random.default_rng(7); random.seed(4)
def ruido(escala,oit=5,pers=.55):
    o=np.zeros((H,W)); a=1; t=0
    for i in range(oit):
        s=escala/2**i; g=R.standard_normal((int(H/s)+4,int(W/s)+4))
        yy,xx=np.mgrid[0:H,0:W]; o+=a*mc(g,[yy/s+1,xx/s+1],order=3,mode='reflect'); t+=a; a*=pers
    return o/t
yy,xx=np.mgrid[0:H,0:W].astype(float)
wx,wy=ruido(90,6,.62)*34,ruido(90,6,.62)*34
def poli(p):
    im=Image.new('L',(W,H)); ImageDraw.Draw(im).polygon([tuple(q) for q in p],fill=255); a=np.array(im)/255.
    return mc(a,[np.clip(yy+wy,0,H-1),np.clip(xx+wx,0,W-1)],order=1)>.5
D=poli([(300,170),(390,95),(470,150),(560,80),(660,140),(760,85),(850,160),(950,190),(890,260),(930,350),(800,345),(740,410),(660,350),(560,400),(470,345),(370,385),(330,300),(260,260)])
C=poli([(250,640),(340,560),(420,600),(500,520),(590,580),(690,515),(770,585),(880,540),(930,630),(1000,700),(950,800),(985,890),(940,1100),(1000,1200),(900,1270),(860,1360),(740,1320),(640,1400),(560,1340),(520,1430),(430,1390),(330,1435),(290,1340),(215,1265),(310,1120),(260,900),(320,790),(240,730)])
canal=900+28*np.sin(xx/95)+10*np.sin(xx/41); larg=25+44*np.clip(np.abs(xx-440)/420,0,1)**1.15+ruido(40,4)*7
C&=np.abs(yy-canal)>larg
G=poli([(260,1590),(360,1530),(450,1580),(560,1515),(660,1575),(780,1520),(860,1580),(960,1570),(920,1670),(970,1760),(850,1790),(760,1845),(640,1900),(520,1850),(430,1790),(300,1810),(330,1710),(250,1680)])
def ilha(x,y,r,n=9):
    f=random.random()*6; return poli([(x+math.cos(f+k*2*math.pi/n)*r*(1.25 if k%2 else .72),y+math.sin(f+k*2*math.pi/n)*r*.8*(1.25 if k%2 else .72)) for k in range(n)])
IL=[('Ilha do Amanhecer',150,300,72,(122,150,84)),('Ilha dos Trolls',130,590,60,(150,164,176)),('Terra dos Gigantes',132,1290,50,(134,126,92)),('Ilha das Bruxas',130,1540,60,(96,112,66)),
('Ilha dos Dragões',1075,330,68,(150,96,64)),('Ilha dos Necromantes',1085,590,58,(96,108,88)),('Ilha dos Orcs',1090,880,58,(146,92,66)),('Ilha dos Elfos Negros',1080,1290,64,(92,82,128)),('Terra dos Demônios',1070,1600,74,(96,44,38))]
base=np.zeros((H,W,3)); base[:]=(120,120,90); terra=D|C|G; IM=[]
for n,x,y,r,c in IL:
    m=ilha(x,y,r)&~terra; IM.append(m); base[m]=c; terra|=m
CACA=[(330,470),(470,462),(860,455),(980,480),(255,1500),(600,1485),(780,1450),(930,1430),(1020,740),(1030,1150)]
for x,y in CACA:
    m=ilha(x,y,20,7)&~terra; base[m]=(150,140,92); terra|=m
base[D]=(214,176,108); base[G]=(226,234,242)
# regioes da terra do meio
sem=[(400,1350,(158,166,84)),(560,760,(72,128,72)),(330,700,(72,128,72)),(330,1140,(82,134,76)),(735,650,(116,142,74)),(885,740,(70,66,88)),(900,1170,(78,72,94)),(620,1210,(146,132,112)),(470,1210,(132,136,98)),(590,1000,(206,172,94))]
dd=np.stack([np.hypot(xx-a+wx*1.1,yy-b+wy*1.1) for a,b,_ in sem]); w=np.exp(-dd/24); w/=w.sum(0)+1e-30
rc=sum(w[i][...,None]*np.array(sem[i][2]) for i in range(len(sem))); n_=ruido(46,5); QUENTE=np.clip((640-yy)/110+n_*.45,0,1)*C; FRIO=np.clip((yy-1215)/235+n_*.42,0,1)*C; rc=rc*(1-.5*QUENTE[...,None])+np.array((206,176,108))*.5*QUENTE[...,None]; rc=rc*(1-.78*FRIO[...,None])+np.array((226,234,240))*.78*FRIO[...,None]; base[C]=rc[C]; PESO=w; ordem=dd.argmin(0)
# relevo
RIO=[('M500 1150C440 1120 385 1090 372 1045S330 990 322 925',7),('M716 1170C745 1110 700 1070 722 1020S700 970 708 915',7),('M720 1220C735 1260 780 1270 772 1312S752 1340 756 1362',7),('M500 1200C560 1240 520 1270 545 1305S505 1370 480 1420',7),('M690 505C670 550 640 590 668 640S715 690 706 740S690 800 704 840S700 880 702 900',8),('M345 520C360 570 270 600 290 660S330 710 332 760S360 830 352 880',7),('M505 520C520 560 470 590 482 640S430 690 400 730S350 780 345 830',6),('M930 560C955 620 925 650 955 690S975 730 1100 742',6),('M430 175C470 260 400 290 425 330S400 380 408 420',7),('M540 95C580 150 530 190 560 240S620 300 590 340S600 390 595 420',7)]
dist=edt(terra); h=ruido(70,6,.6)*10+np.minimum(dist,60)*.35
def serra(l,alt,lg):
    global h
    m=np.full((H,W),1e9)
    for (a,b),(c,d) in zip(l,l[1:]):
        t=np.clip(((xx-a)*(c-a)+(yy-b)*(d-b))/((c-a)**2+(d-b)**2),0,1); m=np.minimum(m,np.hypot(xx+wx*.8-a-t*(c-a),yy+wy*.8-b-t*(d-b)))
    k=np.clip(1-m/lg,0,1); h+=k**1.3*alt*(1+.5*np.abs(ruido(26,4)))*np.clip(dist/22,0,1)
serra([(760,1190),(640,1160),(560,1220),(470,1180),(400,1145)],95,75); serra([(700,1260),(600,1290)],70,55)
serra([(900,640),(840,690)],50,46); serra([(330,1600),(400,1660)],60,50); serra([(880,1590),(930,1640)],40,40); serra([(1060,300),(1100,350)],60,40); serra([(1040,1580),(1100,1620)],60,40); serra([(120,1270),(170,1300)],60,40); serra([(120,575),(145,600)],45,35)
borda=np.clip(dist/26,0,1)
col=1-np.abs(ruido(150,5,.5))*1.9; col=np.clip(col,0,1)**2          # cristas compridas
peso=np.where(D,20,np.where(G,24,26))*np.where(ordem==7,1.2,1.)
h+=col*peso*borda+np.clip(ruido(110,4),-.2,1)*22*borda
def linha(l):
    q=np.full((H,W),1e9)
    for (a,b),(c,d) in zip(l,l[1:]):
        t=np.clip(((xx-a)*(c-a)+(yy-b)*(d-b))/((c-a)**2+(d-b)**2+1e-6),0,1); q=np.minimum(q,np.hypot(xx-a-t*(c-a),yy-b-t*(d-b)))
    return q
import re as _q
def bez(d):
    n=[float(v) for v in _q.findall(r'-?\d+\.?\d*',d)]; e=(n[0],n[1]); seg=[]; c1,c2,f=(n[2],n[3]),(n[4],n[5]),(n[6],n[7]); seg.append((e,c1,c2,f)); i=8
    while i+3<len(n): k=(2*f[0]-c2[0],2*f[1]-c2[1]); c2n=(n[i],n[i+1]); g=(n[i+2],n[i+3]); seg.append((f,k,c2n,g)); c2,f=c2n,g; i+=4
    return [tuple((1-t)**3*a[j]+3*(1-t)**2*t*b[j]+3*(1-t)*t*t*c[j]+t**3*z[j] for j in(0,1)) for a,b,c,z in seg for t in np.linspace(0,1,9)]
CAN=[bez('M430 175C470 260 400 290 425 330S400 380 408 420'),bez('M540 95C580 150 530 190 560 240S620 300 590 340S600 390 595 420')]
RAM=[[(560,235),(520,215),(492,232),(462,205),(436,232)],[(548,175),(505,160),(470,150)],[(425,300),(385,285),(350,300),(318,262)],[(592,330),(545,345),(505,325),(470,345),(424,335)],[(560,160),(610,140),(640,165)]]
qc=np.minimum.reduce([linha(l) for l in CAN])+ruido(26,4)*7; qr=np.minimum.reduce([linha(l) for l in RAM])+ruido(22,4)*7
mesa=np.clip((np.minimum((640-xx)/40,(yy-60)/40)+ruido(60,4)*1.3),0,1)*np.clip(dist/16,0,1)*D
par=lambda q,l0,l1:np.clip((q-l0)/(l1-l0),0,1)
fundo=np.minimum(par(qc,8,30),par(qr,3,19)*.75+.25*par(qr,0,4))
alt=mesa*fundo*54; deg=9.; e=alt/deg; alt=(np.floor(e)+np.clip((e-np.floor(e)-.62)/.38,0,1))*deg    # paredoes em camadas
h=np.where(D&(mesa>.02),h*(1-.7*mesa)*(.35+.65*fundo)+alt,h)
CANION=mesa*(1-fundo); ESTR=np.where(D,alt,0)
# rios cavam o vale nas outras terras
RV=np.minimum.reduce([linha(bez(d)) for d,_w in RIO[:8]]); h=np.where(C,h*(.25+.75*np.clip((RV-3)/26,0,1)),h)
h=gf(h,.8); gy,gx=np.gradient(h); luz=np.clip(.84+(gx*.62-gy*.5)*.2,.36,1.5)
som=np.zeros((H,W))
for k in range(2,46,2):
    q=np.roll(np.roll(h,int(k*.8),1),-int(k*.45),0)-k*1.05; som=np.maximum(som,np.clip((q-h)/7,0,1))
som=gf(som,1.1)*terra; luz=luz*(1-.42*som)
cam=(ESTR/deg)%1; fx=np.array([(188,98,56),(222,150,84),(168,80,50),(230,176,112),(198,112,64),(236,190,124)],float)[(ESTR/deg).astype(int)%6]
pd=np.clip(np.hypot(gx,gy)/2.2,0,1)*np.clip(mesa*3,0,1); base=base*(1-pd[...,None])+fx*pd[...,None]
fu=np.clip(CANION*1.2,0,1)[...,None]*.6; base=base*(1-fu)+np.array((176,96,58))*fu
cor=base*luz[...,None]*(1+ruido(9,3)[...,None]*.05)
alto=np.clip((h-104)/28,0,1)*(C|G)[...]; cor=cor*(1-alto[...,None])+np.array((240,243,246))*luz[...,None]*alto[...,None]
praia=np.clip(1-dist/7,0,1)*(~G); cor=cor*(1-.55*praia[...,None])+np.array((232,212,160))*.55*praia[...,None]
fora=edt(~terra); f=np.exp(-fora/26)[...,None]; mar=np.array((66,134,160))*(1-f)+np.array((150,208,212))*f; mar=mar*(1+ruido(120,5)[...,None]*.05)
for r in (9,18,29): mar+= (np.exp(-((fora-r-ruido(30,3)*3)/1.0)**2)*(34-r*.8))[...,None]
rgb=np.where(terra[...,None],cor,mar)
SOL=np.exp(-(((xx-600)/330)**2+((yy-235)/190)**2))[...,None]; rgb=rgb*(1+SOL*np.array((.30,.19,.02))*np.where(terra,1,.35)[...,None])
# borda de pergaminho rasgado
b=np.minimum.reduce([xx,yy,W-1-xx,H-1-yy])+ruido(50,6,.65)*13; per=np.array((226,202,152))*(1+ruido(60,5)[...,None]*.07)
k=np.clip((b-34)/5,0,1)[...,None]; rgb=rgb*k+per*.96*(1-k); esc=np.exp(-((b-34)/5)**2)[...,None]; rgb=rgb*(1-.45*esc)+np.array((96,62,30))*.45*esc
al=np.clip((b-9)/2,0,1); q=np.exp(-np.clip(b-9,0,99)/7)[...,None]; rgb=rgb*(1-.55*q)+np.array((90,54,24))*.55*q
Image.fromarray((np.clip(gf(np.where(terra,1.,0.),1.2)*1.0,0,1)*255).astype('uint8')).save('terra.png')
Image.fromarray(np.dstack([np.clip(rgb,0,255),al*255]).astype('uint8')).save('base.png')
np.savez_compressed('m.npz',C=C,terra=terra,h=h,ordem=ordem,dist=dist)
# ── desenhos por cima ──
s=[]; A=s.append
def arv(x,y,t,c1,c2):
    if FRIO[int(y),int(x)]>.38: c1='#d9e6ec'; c2='#7f9aa6'
    A((y,f'<path d="M{x} {y-15*t}l{6*t} {9*t}h-{3*t}l{5*t} {7*t}h-{16*t}l{5*t}-{7*t}h-{3*t}z" fill="{c1}"/><path d="M{x} {y-15*t}l{6*t} {9*t}h-{3*t}l{5*t} {7*t}h-{8*t}z" fill="{c2}"/><path d="M{x} {y+t}v{4*t}" stroke="#3a2a1c" stroke-width="{2*t}"/>'))
def morta(x,y,t): A((y,f'<path d="M{x} {y+4}v-{12*t}m0 {6*t}l-{6*t}-{6*t}m{6*t} {2*t}l{6*t}-{7*t}m-{6*t} {1*t}l-{2*t}-{6*t}m-{4*t} {5*t}l-{5*t} 0m{13*t}-{2*t}l{3*t}-{5*t}" stroke="#1d1826" stroke-width="{1.7*t}" fill="none" stroke-linecap="round"/>'))
ROT=[(606,1006,92,64),(606,1092,100,28),(652,1368,85,24),(392,1310,100,72),(398,1392,95,26),(390,652,100,28),(600,772,112,90),(735,598,105,26),(878,805,100,24),(868,706,84,66),(650,1308,105,32),(428,1230,98,26),(385,850,84,60),(495,985,90,58)]
import re as _r
RP=[]
livre=lambda x,y:not any(abs(x-a)<11 and -6<y-b<17 for a,b in RP) and not any(abs(x-a)<c and abs(y-b)<d for a,b,c,d in ROT)
GEL=[('M390 1660C450 1690 420 1740 470 1760S480 1820 470 1860',7),('M520 1550C560 1600 520 1640 560 1680S600 1750 590 1820',7)]
for l,a,b in((RIO,'#2c6d86','#7cc6d8'),(GEL,'#7fb0cc','#c5ecfa')):
    for d,w in l: A((-2,f'<g mask="url(#tm)"><path d="{d}" fill="none" stroke="{a}" stroke-width="{w+3}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{b}" stroke-width="{w-1}" stroke-linecap="round"/></g>'))
pt=[]
def pts(d):
    n=[float(v) for v in _r.findall(r'-?\d+\.?\d*',d)]; p=(n[0],n[1]); o=[]; c1,c2,e=(n[2],n[3]),(n[4],n[5]),(n[6],n[7]); seg=[(p,c1,c2,e)]; i=8
    while i+3<len(n): q=(2*e[0]-c2[0],2*e[1]-c2[1]); c=(n[i],n[i+1]); f=(n[i+2],n[i+3]); seg.append((e,q,c,f)); c2,e=c,f; i+=4
    for a,b,c,d_ in seg:
        for k in range(16): t=k/15;u=1-t; o.append(tuple(u**3*a[j]+3*u*u*t*b[j]+3*u*t*t*c[j]+t**3*d_[j] for j in(0,1)))
    return o
for d,_w in RIO: RP+=pts(d)
for _ in range(9000):
    x,y=random.randint(230,1100),random.randint(530,1390)
    if not C[y,x] or dist[y,x]<9 or h[y,x]>66 or not livre(x,y) or any(abs(x-a)<11 and abs(y-b)<8 for a,b in pt): continue
    pw=PESO[:,y,x]; o=int(np.random.choice(len(sem),p=pw/pw.sum())); frio=FRIO[y,x]
    if o==0:
        if random.random()<.10: arv(x,y,.8,'#4f8a3c','#356b2c')
        else: continue
    elif o in(1,2,3): arv(x,y,random.uniform(.8,1.15),'#2f6b3c','#1f4f2e')
    elif o==4:
        if random.random()<.55: arv(x,y,random.uniform(1.1,1.5),'#6f8f35','#4d6b24')
        else: continue
    elif o==9:
        if random.random()<.12: A((y,f'<path d="M{x} {y+4}L{x+1} {y-10}" stroke="#5a3d22" stroke-width="2"/><path d="M{x-13} {y-9}Q{x-9} {y-16} {x} {y-16}T{x+13} {y-9}Q{x} {y-6} {x-13} {y-9}Z" fill="#7f9a3a" stroke="#566b26"/>'))
        else: continue
    elif o in(5,6): (morta if random.random()<.5 else lambda a,b,t:arv(a,b,t,'#3a3350','#221d33'))(x,y,random.uniform(.85,1.2))
    elif random.random()<.25: arv(x,y,.8,'#5c7440','#43582f')
    else: continue
    pt.append((x,y))
_c={}
def img(n,x,y,l,py=.5):
    if n not in _c: _c[n]=base64.b64encode(open(f'p_{n}.png','rb').read()).decode(); A((-9,f'<defs><image id="i_{n}" href="data:image/png;base64,{_c[n]}" width="100" height="100"/></defs>'))
    A((y,f'<use href="#i_{n}" transform="translate({x-l/2} {y-l*py}) scale({l/100})"/>'))
_k=[0]
def pico(x,y,t,tipo=None):
    _k[0]+=1; img(tipo or f'monte{_k[0]%3+1}',x,y,96*t,.74)
for x,y,t in[(540,1185,1),(585,1205,1.35),(640,1175,1.25),(695,1210,1.5),(750,1185,1.1),(785,1220,.95),(610,1250,1.1),(665,1260,1.15),(725,1255,1),(500,1205,1.15),(455,1185,1.05),(412,1160,.85),(395,1195,.75)]: pico(x,y,t)
for x,y,t in[(330,1610,.8),(375,1645,1),(420,1610,.75),(800,1630,.9),(850,1660,1.1),(895,1630,.7)]: pico(x,y,t*1.1,'gelo1')
for x,y,t in[(1060,335,.8),(1095,345,.65)]: pico(x,y,t,'vulcao')
for x,y,t in[(1050,1605,.85),(1090,1620,.7)]: pico(x,y,t,'vulcao')
for x,y,t in[(118,1292,.7),(150,1300,.55),(118,600,.55),(150,605,.5)]: pico(x,y,t)
def duna(x,y,q=1): A((y,f'<path d="M{x-24*q} {y}q{16*q}-{14*q} {26*q}-{11*q}q{8*q} {4*q} {22*q} {11*q}" fill="none" stroke="#a87f3e" stroke-width="2"/>'))
for x,y in[(690,170),(900,300),(655,385),(715,395),(870,195),(700,120),(840,140),(735,425)]: duna(x,y)
img('deserto',752,258,320,.6); img('floresta',600,762,236,.62); img('aldeia',606,1020,204,.6); img('castelo',392,1328,214,.6); img('gelo',770,1710,236,.6); img('observatorio',866,738,232,.62)
for x,y,c in[(300,1295,'#d9b84a'),(322,1312,'#b7c25a'),(285,1322,'#8fb04a'),(500,1362,'#d9b84a'),(522,1346,'#a9bd55'),(512,1390,'#c9a63f'),(330,1400,'#d9b84a')]:
    A((y-30,f'<g transform="translate({x} {y})"><path d="M-15 0L2-8L17 0L0 9Z" fill="{c}" stroke="#6d6a2c" stroke-width="1"/><path d="M-10 2L7-5M-5 5L12-3" stroke="#0003" stroke-width="1.4"/></g>'))
def est(x,y,v): img('estatua',x,y,78,.8)
def cy(x): return 900+28*math.sin(x/95)+10*math.sin(x/41)
img('ponte',440,923,330,.592)
def barco(x,y,t=1,d=1): A((y,f'<g transform="translate({x} {y}) scale({t*d} {t})"><path d="M-26 0Q-30-12-34-16Q-24-14-20-6H20Q26-14 34-18Q30-8 26 0Q14 10 0 10T-26 0Z" fill="#6b4526" stroke="#2e1c0e"/><path d="M0-6V-42" stroke="#3b2413" stroke-width="2.5"/><path d="M-17-38Q0-32 17-38Q21-24 17-12Q0-6-17-12Q-13-24-17-38Z" fill="#f1e6cc" stroke="#7a5a35"/><path d="M-6-36Q-3-22-6-9M6-36Q9-22 6-9" stroke="#b2342c" stroke-width="4" fill="none"/></g>'))
barco(330,cy(330)+6,.62); barco(935,cy(935)+3,.62,-1); barco(210,740,.9); barco(1000,1490,.9,-1); barco(1010,215,.8,-1); barco(170,1690,.8)
def rot(x,y,t,sz=25,sub=None,c='#2b1a0c',h='#f6e8c4'): 
    A((20000,f'<text x="{x}" y="{y}" font-size="{sz}" text-anchor="middle" fill="{c}" stroke="{h}" stroke-width="{sz*.24}" stroke-linejoin="round" paint-order="stroke">{t}</text>'+(f'<text x="{x}" y="{y+sz*.85}" font-size="{sz*.72}" text-anchor="middle" fill="{c}" stroke="{h}" stroke-width="{sz*.18}" stroke-linejoin="round" paint-order="stroke">{sub}</text>' if sub else '')))
rot(745,352,'Pirâmide de Solkaran',28,'o Berço da Origem'); rot(690,118,'Grande Deserto',27,'onde tudo começou'); rot(470,270,'Cânions Vermelhos',21); rot(390,642,'Sylvaren',30,'Reino dos Elfos'); rot(600,822,'Pirâmide de Itzalun',23,'o Templo dos Povos'); rot(735,590,'Mata dos Entes',22,'onde as árvores cantam'); rot(872,800,'Terras Sombrias',24,'Observatório de Astréon')
rot(650,1300,'Durkhazan',30,'Reino dos Anões'); rot(428,1222,'Serra do Silêncio',21,'terra dos Monges'); rot(606,1084,'Karandhar',26,'Terra dos Mestiços'); rot(652,1362,'Pedra Miúda',19,'terra dos Pequeninos'); rot(398,1384,'Valdória',28,'Reino dos Humanos'); rot(770,1778,'Pirâmide de Nevarkh',28,'a Guardiã da Profecia'); rot(420,1722,'Terras do Gelo',27,'o fim do mundo conhecido'); rot(700,cy(700)+1,'Passagem das Estátuas',21,'os Vigias Eternos','#0f3040','#d6f0f2')
for n,x,y,r,c in IL:
    p=n.split(' '); m=' '.join(p[:2]); rot(x if x<600 else x-8,y+r*.95+6,m,20); rot(x if x<600 else x-8,y+r*.95+27,' '.join(p[2:]),20)
rot(470,505,'Ilhas de caça',18); rot(610,1520,'Ilhas de caça',18); rot(860,498,'Ilhas de caça',18); rot(780,1492,'Ilhas de caça',18)
A((20001,'<g transform="translate(1080 1806)"><circle r="44" fill="#f0dfb4" stroke="#5e3d1a" stroke-width="3"/><path d="M0-60L9-9L60 0L9 9L0 60L-9 9L-60 0L-9-9Z" fill="#8c2f22" stroke="#3d1810" stroke-width="1.5"/><path d="M28-28L10 0L28 28L0 10L-28 28L-10 0L-28-28L0-10Z" fill="#c99b45" stroke="#5e3d1a"/></g>')); rot(1080,1745,'N',24)
s.sort(key=lambda q:q[0]); b=base64.b64encode(open('base.png','rb').read()).decode()
css=open('/home/claude/realys-app/jogos3d/fontes-lendas.css').read(); fam=re.findall(r"font-family:\s*['\"]?([^'\";}]+)",css); print(fam)
F=next((f for f in fam if re.search('Cinzel|Alm|Uncial|MedievalS|Grenze|IM',f)),fam[0])
open('mapa.html','w').write(f'<meta charset="utf-8"><style>{css} body{{margin:0;background:transparent}} text{{font-family:"{F}",serif;font-weight:700}}</style><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg"><defs><mask id="tm" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1900"><image href="data:image/png;base64,{base64.b64encode(open("terra.png","rb").read()).decode()}" width="1200" height="1900"/></mask><radialGradient id="br"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#ffe28a" stop-opacity=".9"/><stop offset="1" stop-color="#ffc040" stop-opacity="0"/></radialGradient><radialGradient id="nv"><stop offset="0" stop-color="#eef6f7" stop-opacity=".85"/><stop offset=".6" stop-color="#dcebee" stop-opacity=".45"/><stop offset="1" stop-color="#dcebee" stop-opacity="0"/></radialGradient><radialGradient id="pt"><stop offset="0" stop-color="#b9a4ff"/><stop offset=".55" stop-color="#6b55c8" stop-opacity=".6"/><stop offset="1" stop-color="#6b55c8" stop-opacity="0"/></radialGradient></defs><image href="data:image/png;base64,{b}" width="{W}" height="{H}"/>{"".join(q[1] for q in s)}</svg>')
