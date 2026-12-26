# Corpos e rostos das raças: python3 esculpe_racas.py → mod/r_*.bin
# herói Orc (berserker), orc de caçada (largado e sujo), goblin e a cabeça do Anão. Grupos: pele, metal, pano, cabelo, osso, olho
import numpy as np, struct
from esculpe import *
def q_(p): x=np.abs(p[...,0]); return x,np.stack([x,p[...,1],p[...,2]],-1)
def corpo_o(p,k):
    x,q=q_(p);y,z=p[...,1],p[...,2];m,b,br,pe,h=k['peito'],k['barriga'],k['braco'],k['perna'],k['curva']
    d=eli(p,(0,1.44,.0),(.235*m,.21,.165*m));d=su(d,eli(p,(0,1.575,.065),(.2*m,.09,.1)) if k['heroi'] else eli(p,(0,1.62,.05+h),(.21*m,.105,.115)),.08)
    d=su(d,eli(p,(0,1.25,-.005-b*.7),(.15+b*.75,.19,.115+b*1.15)),.07);d=su(d,eli(p,(0,1.11,.0),(.165+b*.3,.115,.13)),.07)
    d=su(d,eli(q,(.17*m,1.38,.035),(.075,.17,.09)),.05);d=su(d,eli(q,(.1*m,1.475,-.115*m),(.105*m,.075,.055+b*.12)),.018)
    if k['abd']:
        for yy in (1.35,1.285,1.22,1.16): d=su(d,eli(q,(.037,yy,-.112),(.036,.028,.022)),.009)
        d=su(d,eli(q,(.115,1.27,-.075),(.028,.09,.04)),.018)
    if k['heroi']: # músculo marcado: peito dividido, gomos da barriga, costelas e linha dos ombros
        d=su(d,eli(q,(.105*m,1.462,-.128*m),(.108*m,.082,.062)),.012);d=ss(d,cap(q,(.03,1.385,-.175),(.19*m,1.41,-.135),.012,.008),.014);d=ss(d,cap(p,(0,1.56,-.17),(0,1.13,-.15),.012,.007),.016)
        for yy in (1.345,1.275,1.205,1.14): d=su(d,eli(q,(.043,yy,-.122),(.037,.03,.024)),.006)
        for i in range(4): d=su(d,cap(q,(.125+i*.006,1.36-i*.045,-.115+i*.006),(.19-i*.004,1.39-i*.045,-.035),.017,.013),.008)
    d=su(d,cap(p,(0,1.5,.035),(0,1.66,.02),.11*m,.074),.05) if k['heroi'] else su(d,cap(p,(0,1.52,.03),(0,1.71,-.005),.12*m,.095),.06)
    d=su(d,eli(q,(.2*m,1.56,.0),(.1*br,.095*br,.095*br)),.035);d=su(d,cap(q,(.22,1.54,0),(.36,1.533,-.005),.07*br,.058*br),.03)
    d=su(d,eli(q,(.3,1.543,-.042),(.075,.05*br,.042*br)),.015);d=su(d,eli(q,(.29,1.53,.042),(.085,.05*br,.04*br)),.015)
    d=su(d,cap(q,(.38,1.533,-.008),(.6,1.533,-.028),.063*br,.041*br),.022);d=su(d,eli(q,(.44,1.543,-.03),(.08,.045*br,.042*br)),.015)
    d=su(d,eli(q,(.66,1.532,-.03),(.062,.032,.05)),.018)
    for i in range(4):
        zz=-.072+i*.031;a=[(.71,1.548,zz),(.752,1.513,zz),(.735,1.47,zz),(.692,1.466,zz)]
        for u,v in zip(a,a[1:]): d=su(d,cap(q,u,v,.0165,.0145),.006)
    d=su(d,cap(q,(.64,1.517,-.062),(.685,1.48,-.105),.019,.016),.01)
    ab=k['abre'];xl=x-ab*np.clip((1.02-y)/.3,0,1);ql=np.stack([xl,y,z],-1);l=cap(ql,(.1,1.05,0),(.068,.62,0),.108*pe,.068*pe);l=su(l,eli(ql,(.108,.88,-.04),(.06*pe,.18,.055*pe)),.02);l=su(l,eli(ql,(.085,.8,.055),(.06*pe,.18,.05*pe)),.02);l=su(l,eli(ql,(.06,.595,-.042),(.044,.05,.034)),.015)
    l=su(l,cap(ql,(.058,.56,.005),(.048,.14,.035),.062*pe,.043*pe),.025);l=su(l,eli(ql,(.06,.44,.055),(.046*pe,.12,.042*pe)),.02)
    f=su(cap(ql,(.048,.085,.04),(.055,.045,-.1),.055,.045),eli(ql,(.057,.04,-.13),(.056,.036,.045)),.025)
    if k['descalco']:
        for i in range(4): f=su(f,eli(ql,(.02+i*.026,.028,-.176+abs(i-.8)*.011),(.016,.022,.026)),.006)
    l=su(l,np.maximum(f,.004-y),.022);l=np.maximum(l,.01-x);return su(d,l,.035)
def cab_o(p,k):
    x,q=q_(p);y,z=p[...,1],p[...,2];j,nz,tm=k['queixo'],k['nariz'],k.get('cab',1)
    c=1.775;s=1/tm;p=np.stack([p[...,0]*s,(y-1.7)*s+1.7,(z+.01)*s-.01],-1);x,q=q_(p);y,z=p[...,1],p[...,2]
    d=eli(p,(0,c+.01,-.005),(.112,.122,.128));d=su(d,eli(p,(0,1.7,-.05),(.088+j*.02,.07,.085)),.035);d=su(d,cap(p,(0,1.655,-.075),(0,1.648,-.118),.056+j*.02,.044+j*.018),.03)
    d=su(d,cap(q,(.012,1.812,-.122),(.082,1.822,-.092),.021+k['testa']*.01,.02),.016);d=su(d,cap(q,(.055,1.752,-.108),(.085,1.735,-.07),.028,.026),.022)
    d=ss(d,eli(q,(.044,1.778,-.132),(.026,.0135+(k.get('olho',.0165)-.011)*.7,.022)),.008);d=su(d,eli(q,(.044,1.765,-.112),(.022,.012,.016)),.008)
    if k.get('heroi'): d=su(d,cap(q,(.014,1.795,-.139),(.078,1.81,-.112),.0115,.009),.008);d=su(d,cap(q,(.05,1.758,-.118),(.088,1.775,-.07),.016,.018),.014)
    d=su(d,cap(p,(0,1.79,-.128),(0,1.745,-.143-nz*.02),.013,.02+nz*.01),.012);d=su(d,eli(q,(.02+nz*.006,1.738,-.135-nz*.006),(.016+nz*.008,.013+nz*.004,.018)),.007);d=ss(d,eli(q,(.015+nz*.004,1.729,-.15-nz*.012),(.006,.005,.009)),.003)
    d=su(d,cap(q,(0,1.7,-.133),(.04,1.695,-.116),.013,.009),.009);d=su(d,cap(q,(0,1.676,-.137-j*.012),(.042,1.679,-.118-j*.01),.016,.01),.009);d=ss(d,cap(q,(0,1.688,-.15-j*.01),(.05,1.688,-.122-j*.008),.0045,.0035),.003)
    d=su(d,cap(q,(.03,1.745,-.13),(.058,1.695,-.108),.01,.008),.011)
    o=eli(np.stack([(x-.17)*.95+(y-1.8)*-.3,(y-1.8)*.95+(x-.17)*.3,z-.005],-1),(0,0,0),(k['orelha'],.03,.013));o=ss(o,eli(q,(.165,1.795,-.012),(k['orelha']*.6,.015,.009)),.006);d=su(d,o,.012);d=su(d,cap(p,(0,1.58,.01),(0,1.7,-.0),.092,.085),.03)
    if k.get('cicatriz'): d=ss(d,cap(p,(.02,1.86,-.12),(.075,1.73,-.115),.0045,.0045),.006);d=ss(d,cap(p,(-.03,1.72,-.14),(-.08,1.66,-.09),.004,.004),.006)
    return d*tm
def ruido(v,a=23.): return np.sin(v[:,0]*a+np.sin(v[:,1]*a*.8)*2)*np.sin(v[:,1]*a*.9+v[:,2]*a*.8)*.5+.5
def grava(ps,arq): o=b''.join(p.sai() for p in ps);open(arq,'wb').write(o);print(arq,len(o)//1024,'KB',[p.k for p in ps])
class Pc(Peca):
    def sai(s): return super().sai() if s.v else struct.pack('<II',0,0)
def bola(P,c,r,cor,osso,k=9,m=7):
    L=np.linspace(-1,1,m);v,n,t=tubo(np.stack([L*0+c[0],L*0+c[1],c[2]+L*r],-1),np.sqrt(np.maximum(1-L**2,0))*r+.0003,k);P.poe(v,n,t,cor,ri(v,osso))
def anel(P,c,rx,rz,r,osso,cor,m=22,k=6): a=np.linspace(0,2*np.pi,m);v,n,t=tubo(np.stack([c[0]+np.cos(a)*rx,c[1]+a*0,c[2]+np.sin(a)*rz],-1),np.full(m,r),k);P.poe(v,n,t,cor,ri(v,osso))
def presa(P,l,a,b,c,r,osso='C_Head',cor=0xe8dcb8): v,n,t=tubo(curva([a,b,c],7),np.linspace(r,.0012,7),7);P.poe(v,n,t,mix(np.broadcast_to(rgb(0x8a6a40),v.shape),rgb(cor),np.clip(np.repeat(np.linspace(0,1,7),7)*2,0,1)),ri(v,osso))
def orc(arq,k,hc,hb):
    pele,met,pan,cab,oss,olho=[Pc() for _ in range(6)];H=k['heroi'];sk=rgb(k['pele']);PT=rgb(0xe6d9bd)/sk;r=np.random.default_rng(5);tm=k.get('cab',1)
    v,n,t,ao=malha(lambda p:corpo_o(p,k),(-.8,-.02,-.36),(.8,1.76,.27),hb);x=np.abs(v[:,0]);y,z=v[:,1],v[:,2];no=ruido(v)
    c=np.ones_like(v)*(.92-.22*no)[:,None];c=mix(c,A([.8,.68,.62]),np.clip((x-.58)/.12,0,1)*.6);c=mix(c,A([1.12,1.05,.92])*.95,np.clip((-z-.06)/.08,0,1)*np.clip((y-1.1)/.1,0,1)*(x<.2)*.45)
    if H: ao=np.clip(ao,0,1)**1.9;c=c*(.8+.35*np.clip(n[:,1]*.5+.5,0,1))[:,None]
    if H: # pintura de guerra: faixas no peito, ombro e braço
        fx=(np.abs(((y-1.2)*1+x*.55)%.105-.05)<.016)*(y>1.3)*(y<1.6)*(z<.02)*(v[:,0]>.03)*(x<.3);fb=((np.abs(x-.3)<.013)|(np.abs(x-.335)<.009)|(np.abs(x-.43)<.012))*(y>1.4);c=mix(c,PT,np.clip(fx+fb,0,1)*.82)
    else: c=mix(c,A([.3,.2,.14]),np.clip(np.clip(no-.5,0,1)*1.5+np.clip((.6-y)/.5,0,1)*.65,0,.9));c=mix(c,A([.5,.22,.18]),((np.sin(v[:,0]*61)*np.sin(y*47+z*30))>.9)*.8)
    pele.poe(v,n,t,c*ao[:,None]*sk,pesos(v))
    if not H: v,n,t,ao=malha(lambda p:cab_o(p,k),(-.34*max(1,k['orelha']/.09),1.53,-.24*tm),(.34*max(1,k['orelha']/.09),1.93+(tm-1)*.25,.17*tm),hc);x=np.abs(v[:,0])/tm;y=(v[:,1]-1.7)/tm+1.7;z=(v[:,2]+.01)/tm-.01;no=ruido(v,41)
    if not H:c=np.ones_like(v)*(.96-.16*no)[:,None];bo=np.clip(1-np.abs(y-1.688)/.016,0,1)*(z<-.105)*(x<.05);c=mix(c,A([.75,.42,.38]),bo*.75);c=mix(c,A([.5,.42,.38]),np.clip(1-np.hypot(x-.044,(y-1.777)*1.3)/.034,0,1)*(z<-.09)*.85)
    if 0: ma=((np.abs(x-.078)<.011)*(y<1.785)*(y>1.66)|(np.abs(y-1.853)<.01)*(x<.07)|(x<.008)*(y>1.79))*(z<-.05);c=mix(c,PT,ma*.85)
    elif not H: c=mix(c,A([.4,.3,.22]),np.clip(no-.6,0,1)*1.4)
    if not H: pele.poe(v,n,t,c*ao[:,None]*sk,ri(v,'C_Head'))
    T=lambda a: (a[0]*tm,(a[1]-1.7)*tm+1.7,(a[2]+.01)*tm-.01)
    for l in (-1,1) if not H else ():
        eo=k['olho'];bola(olho,T((l*.043,1.776,-.112+(.0165-eo)*.55)),eo*tm,A([1,1,1.]),'C_Head');bola(oss,T((l*.043,1.776,-.1125-eo*.75)),eo*.42*tm,A([0,0,0.]),'C_Head',7,5)
        g=k['presa']*(1 if H or l>0 else .55);presa(oss,l,T((l*.034,1.672,-.13-k['queixo']*.012)),T((l*.042,1.672+g*.5,-.152-k['queixo']*.012)),T((l*.037,1.672+g,-.146-k['queixo']*.01)),.0115*tm)
        if H: a=np.linspace(0,2*np.pi,12);cc=T((l*.04,1.695,-.15));v,n,t=tubo(np.stack([cc[0]+np.cos(a)*.0125,cc[1]+a*0,cc[2]+np.sin(a)*.0125],-1),np.full(12,.0035),6);met.poe(v,n,t,A([1.,.8,.42]),ri(v,'C_Head'));bola(met,T((l*.215,1.775,.0)),.011,A([1.,.8,.42]),'C_Head',7,5)
        a=curva([T((l*.012,1.832,-.145)),T((l*.05,1.84,-.132)),T((l*.092,1.853,-.09))],7);v,n,t=tubo(a,np.linspace(.0085,.004,7),6);cab.poe(v,n,t,A([.8,.8,.8]),ri(v,'C_Head'))
    if H: # cabeleira de guerreiro: raspado dos lados, coque alto e rabo comprido, com contas
        for i in range(26):
            u=i/25;s0=(r.random()-.5)*.075;P0=[(s0,1.862+.035*np.sin(u*3),-.095+u*.17),(s0*1.1,1.935,-.04+u*.12),(s0*.5,1.955,.09)];v,n,t=tubo(curva(P0,8),[.017,.021,.022,.021,.019,.017,.015,.013],6);cab.poe(v,n,t,A([1,1,1.])*(.62+r.random()*.5),ri(v,'C_Head'))
        anel(met,(0,1.955,.1),.032,.032,.011,'C_Head',A([1.,.8,.42]),14)
        for i in range(17):
            a=i/17*6.283;s0=np.cos(a)*.03;w=np.sin(a)*.026;L=.42+r.random()*.16;P0=[(s0,1.955+w*.6,.1),(s0*1.9,1.97+w,.2),(s0*2.6,1.86+w,.29),(s0*2.8,1.86-L*.55,.285+w),(s0*2.2,1.86-L,.25+w)];v,n,t=tubo(curva(P0,11),[.013,.017,.02,.022,.022,.021,.019,.016,.012,.007,.001],6);cab.poe(v,n,t,A([1,1,1.])*(.55+r.random()*.6),ri(v,'C_Head'))
        for l in (-1,1): # tranças na frente
            P0=curva([(l*.075,1.875,.0),(l*.118,1.8,-.03),(l*.122,1.69,-.05),(l*.118,1.55,-.1)],13);v,n,t=tubo(P0,.0125*(1+.3*np.sin(np.arange(13)*2.4))*np.linspace(1,.7,13),7);cab.poe(v,n,t,A([.85,.85,.85]),ri(v,'C_Head'));bola(met,tuple(P0[-2]),.0145,A([1.,.8,.42]),'C_Head',7,5)
    else: # tufos ralos e sebosos
        for i in range(k['tufos']):
            a=r.random()*6.283;q=r.random()*.075;px,pz=np.sin(a)*q,np.cos(a)*q+.015;b=T((px,1.885-q*q*5,pz));L=.05+r.random()*.09;v,n,t=tubo([b,(b[0]*1.5,b[1]+.02,b[2]+.03),(b[0]*2.1+.01,b[1]-L*.5,b[2]+.05+L*.4)],[.009,.007,.001],5);cab.poe(v,n,t,A([1,1,1.])*(.4+r.random()*.5),ri(v,'C_Head'))
    # roupa
    cou=oss if H else pan;CR=A([.085,.048,.026]);PL=A([.16,.115,.075])
    if H: # calça larga de guerreiro, presa na bota
        kc=dict(k);
        def cal(p):
            x,q=q_(p);y,z=p[...,1],p[...,2];xl=x-k['abre']*np.clip((1.02-y)/.3,0,1);ql=np.stack([xl,y,z],-1);an=np.arctan2(z,xl-.07);d=cap(ql,(.1,1.08,0),(.075,.55,.005),.137,.135);d=su(d,cap(ql,(.075,.55,.005),(.06,.36,.02),.135,.085),.04);d=su(d,eli(p,(0,1.08,.0),(.185,.09,.148)),.05);d=d+.008*np.sin(an*7+y*9)*np.clip((1.05-y)/.2,0,1)+.006*np.sin(y*46+an*2)*np.clip((.62-y)/.15,0,1);return np.maximum(np.maximum(d,.012-x-np.clip((y-.9)*12,0,1)*.3),y-1.13)
        v,n,t,ao=malha(cal,(-.33,.3,-.24),(.33,1.16,.24),.023);c=np.ones_like(v)*(.2-.06*ruido(v,30))[:,None]*A([1,1,1.]);pan.poe(v,n,t,c*ao[:,None],pesos(v))
    B=k['barriga'];rx,rz=.178+B*.5,.142+B*.8
    for yy,c0 in ((1.10,A([.4,.27,.17])),(1.135,A([.55,.4,.26]) if H else A([.3,.2,.13]))): anel(cou,(0,yy,-B*.35),rx,rz,.0165,'C_Hips',(CR*1.3 if H else c0))
    def tira(P,x0,x1,L,zf,cor,sem): 
        i=len(P.v);pano(P,x0,x1,1.115,L,zf,0xffffff,sem);w=P.v[-1];kk=np.clip((1.115-w[:,1])/L,0,1);P.c[-1][:]=mix(np.broadcast_to(A(cor,float),w.shape),A(cor,float)*.45,kk**2)
    fz=-(rz+.012)-B*.35;tira(pan,-.105,.105,.5 if H else .34,lambda x,q:fz+abs(x)**2*1.3-.035*q,(1,1,1),1);tira(pan,-.12,.12,.52 if H else .3,lambda x,q:rz+.012-abs(x)**2*1.3+.045*q,(.8,.8,.8),4)
    for l in (-1,1): tira(pan,-.08,.08,.3,lambda x,q:x*0,(.42,.3,.2),2+l) if not H else tira(cou,-.08,.08,.3,lambda x,q:x*0,(.1,.062,.035),2+l);w=(cou if H else pan).v[-1];q0=w.copy();w[:,0]=l*(rx+.01)+l*(1.115-q0[:,1])*.12;w[:,2]=q0[:,0];(cou if H else pan).n[-1][:]=A([l,0.,0])
    bola(met if H else oss,(0,1.115,fz-.008),.042,A([1.,.8,.42]) if H else A([.8,.74,.6]),'C_Hips',12,8)
    for s,l in (('L',-1),('R',1)):
        R=k['braco']
        if H:
            v,n,t=tubo([(l*q,1.533,-.022) for q in (.465,.47,.52,.575,.58)],A([.05,.066,.062,.056,.046])*R,12);cou.poe(v,n,t,CR,ri(v,s+'_LowerArm'))
            for q in (.48,.525,.568): v,n,t=tubo([(l*(q+w*.005),1.533,-.022) for w in (-1,-.6,.6,1)],A([.058,.07,.07,.058])*R,12);met.poe(v,n,t,A([1,1,1.])*.95,ri(v,s+'_LowerArm'))
        else:
            for i in range(5): q=.46+i*.026;v,n,t=tubo([(l*(q+w*.013),1.533+.003*np.sin(i*3),-.022) for w in (-1,0,1)],A([.052,.057,.052])*R,9);pan.poe(v,n,t,A([.5,.42,.32])*(.6+.12*i),ri(v,s+'_LowerArm'))
        ab=k['abre']
        if H: # botas de couro com pele
            v,n,t=tubo([(l*(.05+ab),yy,zz) for yy,zz in ((.44,.018),(.42,.02),(.3,.03),(.17,.036),(.1,.036))],A([.088,.082,.07,.062,.066]),12);cou.poe(v,n,t,CR,ri(v,s+'_LowerLeg'));v,n,t=tubo([(l*(.05+ab),.1,.045),(l*(.052+ab),.062,0),(l*(.055+ab),.052,-.08),(l*(.056+ab),.044,-.15),(l*(.056+ab),.042,-.176)],[.064,.066,.06,.052,.012],12);v[:,1]=np.maximum(v[:,1],.002);cou.poe(v,n,t,CR*.8,ri(v,s+'_Foot'))
            for i in range(16): a=i/16*6.283;b=(l*(.05+ab)+np.cos(a)*.08,.44,.018+np.sin(a)*.08);v,n,t=tubo([b,(b[0]+np.cos(a)*.02,.43,b[2]+np.sin(a)*.02),(b[0]+np.cos(a)*.018,.36,b[2]+np.sin(a)*.018)],[.017,.017,.002],5);cou.poe(v,n,t,PL*(.7+r.random()*.5),ri(v,s+'_LowerLeg'))
    # ombro: pele de fera e placa
    l=-1;cx_=.215*k['peito']
    if H:
        for i in range(44): a=r.random()*6.283;q=r.random()**.6;d=A([np.cos(a)*q*.75,.0,np.sin(a)*q]);b=A([l*cx_,1.565,0])+A([d[0]*.13-.02*0,.075*(1-q*q)+.015,d[2]*.13]);w=A([d[0]*.6+l*.35,-.35,d[2]*.8]);w/=np.linalg.norm(w)+1e-9;v,n,t=tubo([b,b+w*.05+A([0,.02,0]),b+w*.12],[.021,.02,.001],5);cou.poe(v,n,t,PL*(.55+r.random()*.6),ri(v,'L_UpperArm'))
        for i in range(3): presa(oss,l,(l*(cx_+.02+i*.045),1.62-i*.018,.02),(l*(cx_+.04+i*.055),1.69-i*.02,.01),(l*(cx_+.03+i*.06),1.76-i*.03,-.02),.017,'L_UpperArm')
    elif k['placa']:
        for i in range(2):
            U,W=np.meshgrid(np.linspace(0,2*np.pi,14),np.linspace(0,1.1,5));R=(.15-i*.012)*k['braco']**.5;c0=A([l*(cx_+i*.06),1.555-i*.015,0]);q=l*(-.4-i*.42);px,py,pz=np.sin(W)*np.cos(U)*R,np.cos(W)*R*.9,np.sin(W)*np.sin(U)*R;v=np.stack([px*np.cos(q)-py*np.sin(q),px*np.sin(q)+py*np.cos(q),pz],-1).reshape(-1,3)+c0;v+= (r.random(v.shape)-.5)*.008;t=[]
            for a in range(4):
                for b in range(13): e=a*14+b;t+=[[e,e+1,e+14],[e+1,e+15,e+14]]
            t=A(t);n=lis(v,t)
            if (n*(v-c0)).sum()<0:n=-n;t=t[:,::-1]
            met.poe(v,n,t,mix(np.broadcast_to(A([.75,.7,.66]),v.shape),A([.5,.24,.1]),ruido(v,50)),ri(v,'L_UpperArm'))
    m=k['peito'];P0=curva([(-.17*m,1.6,-.06),(-.09,1.5,-.17*m-B*.2),(.03,1.38,-.155-B*.75),(.12,1.26,-.125-B*.9),(.17,1.17,-.07-B*.3)],16);v,n,t=tubo(P0,np.full(16,.0145),6);cou.poe(v,n,t,CR*(1 if H else 2.6),ri(v,'C_Chest'))
    if H: # colar de presas
        P0=curva([(-.13,1.63,.0),(-.085,1.56,-.13),(0,1.525,-.165),(.085,1.56,-.13),(.13,1.63,.0)],15);v,n,t=tubo(P0,np.full(15,.0055),5);cou.poe(v,n,t,CR*.7,ri(v,'C_UpperChest'))
        for i in range(4,11): b=P0[i];presa(oss,1,tuple(b),(b[0],b[1]-.025,b[2]-.01),(b[0],b[1]-.052,b[2]-.002),.0085,'C_UpperChest')
    grava([pele,met,pan,cab,oss,olho],arq)
def anao(arq):
    pele,met,pan,cab,oss,olho=[Pc() for _ in range(6)];r=np.random.default_rng(8);k=dict(queixo=.7,nariz=1.0,testa=1.3,orelha=.052)
    def f(p):
        d=cab_o(p,k);x,q=q_(p);d=su(d,eli(p,(0,1.741,-.166),(.032,.027,.03)),.008);return su(d,eli(q,(.066,1.735,-.105),(.034,.028,.028)),.018)
    v,n,t,ao=malha(f,(-.27,1.55,-.22),(.27,1.93,.17),.0125);x=np.abs(v[:,0]);y,z=v[:,1],v[:,2];c=np.ones_like(v)*(1-.12*ruido(v,40))[:,None];c=mix(c,A([1.05,.6,.5]),np.clip(1-np.hypot(x,y-1.742)/.04,0,1)*(z<-.13)*.7+np.clip(1-np.hypot(x-.066,y-1.735)/.04,0,1)*(z<-.08)*.5);c=mix(c,A([.6,.48,.42]),np.clip(1-np.hypot(x-.044,(y-1.777)*1.3)/.034,0,1)*(z<-.09)*.7)
    def me(P,R,cor=1.): v,n,t=tubo(P,R,6);cab.poe(v,n,t,A([1,1,1.])*cor,ri(v,'C_Head'))
    for l in (-1,1):
        pass
        for i in range(5): me(curva([(l*.005,1.68-i*.003,-.122),(l*.036,1.672-i*.006,-.13),(l*.082,1.642-i*.011,-.112),(l*.12,1.6-i*.018,-.1)],9),np.linspace(.0135,.003,9),.7+r.random()*.4)
    for i in range(46): # barba grande até o peito
        a=(i/45-.5)*2.9;b=(np.sin(a)*.104,1.655+abs(a)*.05,-.02-np.cos(a)*.08);L=.36-abs(a)*.1+r.random()*.06;s=np.sin(a);me(curva([b,(b[0]*1.12,b[1]-L*.3,b[2]-.045*np.cos(a)-.005),(b[0]*.95,b[1]-L*.65,b[2]-.05*np.cos(a)),(b[0]*.45,b[1]-L,b[2]-.03)],9),[.016,.021,.023,.023,.022,.02,.016,.01,.001],.6+r.random()*.5)
    for l in (-1,0,1): P0=curva([(l*.045,1.62,-.165),(l*.055,1.5,-.19),(l*.05,1.36,-.175),(l*.045,1.27,-.16)],14);me(P0,.0165*(1+.28*np.sin(np.arange(14)*2.3))*np.linspace(1,.65,14),.95);anel(met,tuple(P0[-3]),.016,.016,.006,'C_Head',A([1.,.8,.42]),12)
    v,n,t,ao=malha(lambda p:np.maximum(eli(p,(0,1.8,.012),(.126,.172,.146))-.004*np.sin(np.arctan2(p[...,0],p[...,2])*26),np.maximum((-p[...,2]-.055)-(p[...,1]-1.83)*1.1,1.76-p[...,1]-np.clip(p[...,2],0,1)*1.2)),(-.15,1.6,-.16),(.15,2.0,.18),.014);cab.poe(v,n,t,np.ones_like(v)*.8*(.75+.25*np.sin(np.arctan2(v[:,0],v[:,2])*26))[:,None]*ao[:,None],ri(v,'C_Head'))
    v,n,t,ao=malha(lambda p:eli(p,(0,1.622,-.08),(.082,.045,.066))-.004*np.sin(p[...,0]*170),(-.1,1.56,-.17),(.1,1.69,.0),.012);cab.poe(v,n,t,np.ones_like(v)*(.72+.2*np.sin(v[:,0]*170))[:,None]*ao[:,None],ri(v,'C_Head'))
    for i in range(44): # cabelo comprido para trás
        a=1.35+(i/43)*3.58;b=(np.sin(a)*.1,1.87-.02*abs(np.cos(a)),.005-np.cos(a)*.1);L=.24+r.random()*.08;me(curva([(b[0]*.45,1.895,b[2]*.4),b,(b[0]*1.32,1.78,b[2]*1.25),(b[0]*1.3,1.78-L*.6,b[2]*1.3+.01),(b[0]*1.15,1.78-L,b[2]*1.2)],10),[.02,.023,.024,.024,.024,.023,.021,.018,.012,.001],.6+r.random()*.5)
    for i in range(16): u=(i/15-.5)*.17;me(curva([(u,1.862,-.1),(u*1.15,1.9,-.05),(u*1.1,1.895,.03)],6),[.014,.02,.022,.022,.02,.016],.7+r.random()*.4)
    grava([pele,met,pan,cab,oss,olho],arq)
orc('mod/r_orc.bin',dict(heroi=1,olho=.0112,pele=0x5a5e34,peito=1.1,barriga=.0,braco=1.2,perna=1.08,curva=.0,abd=1,descalco=0,abre=.035,queixo=.42,nariz=.3,testa=1.75,orelha=.058,presa=.05,cab=1.0,cicatriz=1),.0125,.0165)
orc('mod/r_orcmau.bin',dict(heroi=0,olho=.0135,pele=0x414a2c,peito=1.05,barriga=.075,braco=1.28,perna=1.0,curva=.035,abd=0,descalco=1,abre=.05,queixo=1.9,nariz=1.9,testa=1.6,orelha=.1,presa=.075,cab=1.13,cicatriz=1,tufos=16,placa=1),.021,.031)
orc('mod/r_goblin.bin',dict(heroi=0,olho=.0175,pele=0x575a26,peito=.78,barriga=.045,braco=.74,perna=.72,curva=.045,abd=0,descalco=1,abre=.03,queixo=.2,nariz=2.7,testa=.8,orelha=.17,presa=.03,cab=1.28,tufos=9,placa=0),.024,.027)
orc('mod/r_troll.bin',dict(heroi=0,olho=.0125,pele=0x58604e,peito=1.22,barriga=.12,braco=1.6,perna=1.2,curva=.07,abd=0,descalco=1,abre=.055,queixo=1.5,nariz=3.6,testa=2.3,orelha=.165,presa=.1,cab=1.22,cicatriz=0,tufos=34,placa=0),.021,.031)
anao('mod/r_anao.bin')

def humano(arq):
    cab=Pc();r=np.random.default_rng(4)
    for i in range(150):
        a=(r.random()-.5)*3.0;h=r.random();rr=.083+.004*r.random();y0=1.672+abs(a)*.04+h*.03*(1 if abs(a)>.55 else .25)-.012;b=(np.sin(a)*rr*(.96-.05*(1-h)),y0,-.02-np.cos(a)*rr*1.02);L=.02+r.random()*.014
        v,n,t=tubo([b,(b[0]*1.03,b[1]-L*.55,b[2]*1.05-.002),(b[0]*.97,b[1]-L,b[2]*1.0)],[.0075,.007,.001],5);cab.poe(v,n,t,A([1,1,1.])*(.5+r.random()*.5),ri(v,'C_Head'))
    for i in range(26): u=(i/25-.5)*.062;b=(u,1.7-abs(u)*.12,-.114+abs(u)*.2);v,n,t=tubo([b,(u*1.15,b[1]-.008,b[2]-.004),(u*1.3,b[1]-.016-abs(u)*.1,b[2])],[.005,.0055,.001],5);cab.poe(v,n,t,A([1,1,1.])*(.5+r.random()*.5),ri(v,'C_Head'))
    grava([cab],arq)
def cachos(arq):
    cab=Pc();r=np.random.default_rng(9)
    for i in range(120):
        a=r.random()*6.283;e=r.random()**.7*1.75;x,y,z=np.sin(a)*np.sin(e),np.cos(e),np.cos(a)*np.sin(e)
        if z<-.2 and y<.3: continue
        c=A([x*.112,1.79+y*.118,.012+z*.122]);q=np.linspace(0,7.2,16);R=.017+r.random()*.009;u=np.cross([x,y,z],[0,1,.1]);u/=np.linalg.norm(u)+1e-9;w=np.cross([x,y,z],u);P0=c+np.outer(np.cos(q)*R*np.linspace(1,.35,16),u)+np.outer(np.sin(q)*R*np.linspace(1,.35,16),w)+np.outer(np.linspace(0,.026,16),[x,y,z]);v,n,t=tubo(P0,np.linspace(.0105,.006,16),5);cab.poe(v,n,t,A([1,1,1.])*(.6+r.random()*.45),ri(v,'C_Head'))
    v,n,t,ao=malha(lambda p:np.maximum(eli(p,(0,1.79,.012),(.114,.12,.124)),np.maximum((-p[...,2]-.05)-(p[...,1]-1.808)*1.1,1.755-p[...,1]-np.clip(p[...,2],0,1))),(-.14,1.6,-.14),(.14,1.93,.16),.02);cab.poe(v,n,t,A([1,1,1.])*np.full((len(v),1),.45),ri(v,'C_Head'));grava([cab],arq)
humano('mod/r_barba.bin');cachos('mod/r_cachos.bin')
