# Corpo humano realista (MakeHuman, licença CC0) encaixado nos ossos do herói.
# D aponta para uma cópia de github.com/makehumancommunity/makehuman (só é preciso para refazer os corpos)
import json,os,numpy as np
D=os.environ.get('MH','/home/claude/mh/src/makehuman/data/');A=np.array
OS=['C_Hips','C_Spine','C_Chest','C_UpperChest','C_Neck','C_Head','L_UpperArm','L_LowerArm','L_Hand','R_UpperArm','R_LowerArm','R_Hand','L_UpperLeg','L_LowerLeg','L_Foot','R_UpperLeg','R_LowerLeg','R_Foot']
# articulações do herói (corpo.glb), lado L = x negativo, frente = -z
JB={'C_Hips':(0,1.147,-.013),'C_Spine':(0,1.288,-.014),'C_Chest':(0,1.367,-.009),'C_UpperChest':(0,1.444,-.005),'C_Neck':(0,1.595,.006),'C_Head':(0,1.684,-.009),'UpperArm':(.148,1.543,-.007),'LowerArm':(.3675,1.533,-.008),'Hand':(.6155,1.533,-.029),'HandF':(.70,1.533,-.035),'UpperLeg':(.085,1.103,-.009),'LowerLeg':(.056,.577,.008),'Foot':(.0435,.121,.039),'Toe':(.045,.044,-.097)}
def le_obj():
    V=[];T=[];F=[];FT=[];g=None
    for l in open(D+'3dobjs/base.obj'):
        if l[:2]=='v ': V.append([float(q) for q in l.split()[1:4]])
        elif l[:3]=='vt ': T.append([float(q) for q in l.split()[1:3]])
        elif l[:2]=='g ': g=l.split()[1]
        elif l[:2]=='f ' and g=='body': q=[a.split('/') for a in l.split()[1:]];F.append([int(a[0])-1 for a in q]);FT.append([int(a[1])-1 for a in q])
    return A(V),A(T),A(F),A(FT)
V0,UV,F4,FT4=le_obj();SK=json.load(open(D+'rigs/default.mhskel'));WG=json.load(open(D+'rigs/default_weights.mhw'))['weights']
_c={}
def alvo(n):
    if n not in _c:
        p=D+'targets/'+n+'.target';i=[];d=[]
        for l in open(p):
            if l[0]!='#' and l.strip(): q=l.split();i.append(int(q[0]));d.append([float(a) for a in q[1:4]])
        _c[n]=(A(i,int),A(d).reshape(-1,3))
    return _c[n]
def soma(mods):
    v=V0.copy()
    for n,k in mods.items():
        for m in ([n.replace('*','l'),n.replace('*','r')] if '*' in n else [n]): i,d=alvo(m);v[i]+=d*k
    return v
def osso18(n):
    b,s=(n[:-2],n[-1]) if n[-2:] in('.L','.R') else (n,'')
    if b[:4]=='root' or b[:6]=='pelvis' or b=='spine05': return 'C_Hips'
    if b=='spine04': return 'C_Spine'
    if b=='spine03': return 'C_Chest'
    if b in('spine02','spine01','breast','clavicle','shoulder01'): return 'C_UpperChest'
    if b[:4]=='neck': return 'C_Neck'
    for k,t in (('upperarm','UpperArm'),('lowerarm','LowerArm'),('upperleg','UpperLeg'),('lowerleg','LowerLeg'),('foot','Foot'),('toe','Foot'),('wrist','Hand'),('finger','Hand'),('metacarpal','Hand')):
        if b.startswith(k): return s+'_'+t
    return 'C_Head'
def rot(a,b): # menor giro que leva a em b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);d=a@b;K=A([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K/(1+d)
def eixo(a,t): a=a/np.linalg.norm(a);K=A([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def monta(mods,ombro=None,quadril=None,larg=1.,cab=1.,dedo=.75,mao=1.,pe=1.,perna=1.,braco=1.):
    """devolve vértices no espaço do herói (T), pesos nos 18 ossos e a posição dos olhos"""
    global J;J=dict(JB)
    v=soma(mods);p_=lambda b:v[SK['joints'][SK['bones'][b]['head']]].mean(0)*.1;k_=(JB['C_Neck'][1]-JB['UpperLeg'][1])/(p_('neck01')[1]-p_('upperleg01.L')[1])*larg;ombro=ombro or abs(p_('upperarm01.L')[0])*k_;quadril=quadril or min(.1,abs(p_('upperleg01.L')[0])*k_);dx=ombro-.148
    for q in('UpperArm','LowerArm','Hand','HandF'): J[q]=(JB[q][0]+dx,)+JB[q][1:]
    dq=quadril-.085
    for q in('UpperLeg','LowerLeg','Foot','Toe'): J[q]=(JB[q][0]+dq,)+JB[q][1:]
    v=soma(mods);jt=lambda n:v[SK['joints'][n]].mean(0);h=lambda b:jt(SK['bones'][b]['head']);tl=lambda b:jt(SK['bones'][b]['tail'])
    N=len(v);W={}
    for n,l in WG.items():
        a=A([q[0] for q in l],int);w=A([q[1] for q in l]);W[n]=(a,w)
    # dedos: fecha a mão em volta da arma
    for s in 'LR':
        for f in range(1,6):
            for j in range(1,4):
                cad=[f'finger{f}-{k}.{s}' for k in range(j,4)];p=h(cad[0]);ds=tl(cad[0])-p;pal=h(f'finger2-1.{s}')-h(f'finger5-1.{s}');pv=tl(f'finger1-3.{s}')-h(f'finger3-1.{s}');t=dedo*(1.05 if j<3 else .8) if f>1 else dedo*.4;ax=pal;R=eixo(ax,t)
                if ((R@ds)-ds)@pv<0: R=eixo(ax,-t)
                if f==1: R=eixo(np.cross(ds,h(f'finger3-1.{s}')-p),t)
                m=np.zeros(N)
                for c in cad:
                    if c in W: m[W[c][0]]+=W[c][1]
                v=v+m[:,None]*((v-p)@R.T+p-v)
    # do espaço MakeHuman (dm, frente +z) para o do jogo (m, frente -z)
    M=A([-.1,.1,-.1]);v=v*M;H=lambda b:h(b)*1.
    J0={}
    h2=lambda b:v[SK['joints'][SK['bones'][b]['head']]].mean(0)
    P0={'C_Hips':h2('root'),'C_Spine':h2('spine04'),'C_Chest':h2('spine03'),'C_UpperChest':h2('spine02'),'C_Neck':h2('neck01'),'C_Head':h2('head')}
    alt0=h2('neck01')[1]-h2('upperleg01.L')[1];alt1=J['C_Neck'][1]-J['UpperLeg'][1];esc=alt1/alt0;T={}
    # tronco: um só mapa (altura por trechos entre quadril e pescoço)
    pq=(h2('upperleg01.L')+h2('upperleg01.R'))/2;pn=h2('neck01');q0=A([0,J['UpperLeg'][1],J['UpperLeg'][2]]);q1=A(J['C_Neck'])
    k=esc*larg;zt=lambda y:q0[2]+(q1[2]-q0[2])*(y-pq[1])/(pn[1]-pq[1]);z0=lambda y:pq[2]+(pn[2]-pq[2])*(y-pq[1])/(pn[1]-pq[1])
    tr=np.stack([v[:,0]*k,q0[1]+(v[:,1]-pq[1])*esc,zt(v[:,1])+(v[:,2]-z0(v[:,1]))*k],-1)
    hd=h2('head');nk=h2('neck01');kc=esc*cab;cb=(v-hd)*kc+A(J['C_Head']);f=np.clip((v[:,1]-nk[1])/(hd[1]-nk[1]),0,1)[:,None]
    nc=tr*(1-f)+cb*f
    for n in OS[:4]: T[n]=tr
    T['C_Neck']=nc;T['C_Head']=cb
    def membro(a,b,A1,B1,r): # leva o trecho a→b para A1→B1, esticando só no comprimento
        d0=b-a;d1=B1-A1;R=rot(d0,d1);u=d1/np.linalg.norm(d1);x=(v-a)@R.T;l=x@u;return A1+(x-l[:,None]*u)*r+(l*np.linalg.norm(d1)/np.linalg.norm(d0))[:,None]*u
    for s,l in(('L',-1),('R',1)):
        m=lambda n:A(J[n])*A([l,1,1]);o=lambda b:h2(b+'.'+s)
        T[s+'_UpperArm']=membro(o('upperarm01'),o('lowerarm01'),m('UpperArm'),m('LowerArm'),k*braco);T[s+'_LowerArm']=membro(o('lowerarm01'),o('wrist'),m('LowerArm'),m('Hand'),k*braco)
        a,b=o('wrist'),o('finger3-1');km=esc*mao;R=rot(b-a,m('HandF')-m('Hand'));lado=(o('finger2-1')-o('finger5-1'))@R.T;ang=np.arctan2(lado[1],-lado[2]);R=eixo(A([1.,0,0]),-ang if 1 else 0)@R
        T[s+'_Hand']=((v-a)@R.T)*km+m('Hand')
        T[s+'_UpperLeg']=membro(o('upperleg01'),o('lowerleg01'),m('UpperLeg'),m('LowerLeg'),k*perna);T[s+'_LowerLeg']=membro(o('lowerleg01'),o('foot'),m('LowerLeg'),m('Foot'),k*perna);T[s+'_Foot']=(v-o('foot'))*A([1,1,1])*esc*pe+m('Foot')
    PW=np.zeros((N,18))
    for n,(a,w) in W.items(): np.add.at(PW[:,OS.index(osso18(n))],a,w)
    PW/=PW.sum(1,keepdims=True)+1e-9
    v2=np.zeros_like(v)
    for i,n in enumerate(OS): v2+=PW[:,i:i+1]*T[n]
    ey=[];
    for s in 'LR': q=SK['joints'][SK['bones']['eye.'+s]['head']];ey.append(cb[q].mean(0))
    fo=PW[:,14]+PW[:,17]>.5;y=v2[:13380][fo[:13380],1].min();v2[:,1]-=np.where(PW[:,14]+PW[:,17]>0,y*(PW[:,14]+PW[:,17]),0)
    return v2,PW,A(ey),kc,(ombro,quadril)
def posa(v,PW,giros,o,q): # dobra o corpo pelos ossos (giros: osso → matriz) só para conferir
    r=v.copy()
    for n,R in giros.items():
        s=n[0];l=-1 if s=='L' else 1;c=A([l*o,JB['UpperArm'][1],JB['UpperArm'][2]]);m=PW[:,OS.index(s+'_UpperArm')]+PW[:,OS.index(s+'_LowerArm')]+PW[:,OS.index(s+'_Hand')];r=r+m[:,None]*((v-c)@R.T+c-v)
    return r
