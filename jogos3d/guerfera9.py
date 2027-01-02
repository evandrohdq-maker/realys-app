# GUERREIROS-FERA do Druida (Evandro, 02/01/2027, 00h44): cabeças de urso, leão e águia e as asas, recortadas de modelos já pagos no Meshy
# (mochila do leão 01a2c9e0-c9f8, águia do druida 01a2c9e7-66f0, cajado do urso 01a2ca27-0e4f), pintadas aqui. Sai mod/t_<nome>.bin + .jpg.
# python3 guerfera9.py <pasta com leao.glb, aguia.glb, urso.glb>
import sys,io,os,json,struct,numpy as np;from PIL import Image,ImageFilter
AQ='/home/claude/realys-app/jogos3d';sys.path.insert(0,AQ);from meshy9 import le,ac
PASTA=sys.argv[1] if len(sys.argv)>1 else '/tmp/cab';T=1024;sm=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
def abre(f):
    j,d=le(f'{PASTA}/{f}.glb');m=j['meshes'][0]['primitives'][0];A=m['attributes'];mt=j['materials'][m['material']];im=j['images'][j['textures'][mt['pbrMetallicRoughness']['baseColorTexture']['index']]['source']];v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
    return ac(j,d,A['POSITION']),ac(j,d,A['NORMAL']),ac(j,d,A['TEXCOORD_0']),ac(j,d,m['indices']).reshape(-1,3),np.asarray(Image.open(io.BytesIO(bytes(d[o:o+v['byteLength']]))).convert('RGB').resize((T,T),Image.LANCZOS)).astype(float)/255
def mapa(p,u,F): # lugar de cada ponto da pintura no corpo
    P=np.full((T,T,3),np.nan);q=u*T-.5
    for a,b,c in F:
        t=q[[a,b,c]];lo=np.floor(t.min(0)).astype(int)-1;hi=np.ceil(t.max(0)).astype(int)+1;lo=np.clip(lo,0,T-1);hi=np.clip(hi,0,T-1);X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));d=(t[1,1]-t[2,1])*(t[0,0]-t[2,0])+(t[2,0]-t[1,0])*(t[0,1]-t[2,1])
        if abs(d)<1e-9:continue
        w0=((t[1,1]-t[2,1])*(X-t[2,0])+(t[2,0]-t[1,0])*(Y-t[2,1]))/d;w1=((t[2,1]-t[0,1])*(X-t[2,0])+(t[0,0]-t[2,0])*(Y-t[2,1]))/d;w2=1-w0-w1;k=(w0>-.25)&(w1>-.25)&(w2>-.25)
        P[Y[k],X[k]]=w0[k][:,None]*p[a]+w1[k][:,None]*p[b]+w2[k][:,None]*p[c]
    return P
mix=lambda a,b,k:a*(1-k[...,None])+np.asarray(b)*k[...,None]
def rampa(l,cs): # claridade -> cor
    x=np.linspace(0,1,len(cs));return np.stack([np.interp(l,x,[c[i] for c in cs]) for i in range(3)],-1)
H=lambda h:tuple(int(h[i:i+2],16)/255 for i in(0,2,4))
def leao(P,c):
    x,y,z=np.moveaxis(P,-1,0);l=c@[.3,.59,.11];lo,hi=np.nanpercentile(l[~np.isnan(x)],[3,97]);t=np.clip((l-lo)/(hi-lo),0,1)
    ver=(c[...,0]>.35)&(c[...,0]>1.6*c[...,2]);juba=rampa(t,[H('2a0f06'),H('6b2c10'),H('b8641c'),H('f0b04a')]);cara=rampa(t,[H('4a2410'),H('a8682c'),H('dca050'),H('ffdf9c')]);foc=rampa(t,[H('5a3a24'),H('c89c68'),H('f4e2bc'),H('fff6e0')]);ouro=rampa(t,[H('3a2206'),H('96600f'),H('e0a830'),H('fff0a8')]);boca=rampa(t,[H('2a0808'),H('7a2a22'),H('d8c0a0'),H('fff8e6')])
    r=np.hypot(x/.2,(y-.3)/.27);f=(1-sm(.82,1.08,r))*sm(.1,.16,z);o=mix(juba,cara,f);o=mix(o,foc,(1-sm(.75,1.1,np.hypot(x/.12,(y-.19)/.11)))*sm(.2,.25,z));o=mix(o,boca,(1-sm(.8,1.05,np.hypot(x/.062,(y-.09)/.1)))*sm(.15,.2,z));o=mix(o,ouro,sm(.575,.6,y)) # coroa de ouro
    nar=ver&(y<.31);o[nar]=(c[nar]*[.42,.5,.5]+[.05,.02,.02]);olh=ver&~nar;o[olh]=np.clip(c[olh]*[1.05,1.,.6],0,1);return o
def urso(P,c):
    x,y,z=np.moveaxis(P,-1,0);l=c@[.3,.59,.11];az=(c[...,2]>c[...,0]*1.25)&(c[...,2]>.25);o=c*np.array([1.45,1.12,.82])+np.array([.075,.038,.015])*(1-l[...,None]);o[az]=(l[az][:,None]*np.array([1.75,1.02,.2]));return np.clip(o,0,1)
def aguia(P,c):
    l=c@[.3,.59,.11];vd=sm(.95,1.15,c[...,1]/np.maximum(c[...,0],.02));o=mix(c,rampa(np.clip(l,0,1),[H('5a2408'),H('b0561a'),H('e8923a'),H('ffd890')]),vd);return o
def faz(nome,f,regra,pinta,pos,esc,giro,mec=None):
    p,n,u,ix,c=abre(f);k=regra(*p.T,c);F=ix[k[ix].all(1)];P=mapa(p,u,F);us=~np.isnan(P[...,0]);o=pinta(np.nan_to_num(P),c);o[~us]=np.nan
    # o que não é usado vira cor chapada (arquivo pequeno), com a beirada sangrada
    m=us.copy();g=np.nan_to_num(o)
    for _ in range(4):
        q=np.pad(g,((1,1),(1,1),(0,0)));w=np.pad(m,1);s=np.zeros_like(g);e=np.zeros((T,T))
        for dy,dx in((0,1),(0,-1),(1,0),(-1,0)): s+=q[1+dy:T+1+dy,1+dx:T+1+dx]*w[1+dy:T+1+dy,1+dx:T+1+dx,None];e+=w[1+dy:T+1+dy,1+dx:T+1+dx]
        z=~m&(e>0);g[z]=s[z]/e[z][:,None];m|=z
    g[~m]=np.median(o[us],0);V=(p-np.array(pos))@np.array(giro).T*esc;N=n@np.array(giro).T
    V=V*[-1,1,-1];N=N*[-1,1,-1];uu,i=np.unique(F,return_inverse=True);F=i.reshape(-1,3);V,N,U=V[uu],N[uu],u[uu];cor=None
    if mec is not None:
        lista,cs=mec;V,N,U,F=tufos(lista)(V,N,U,F);rg=np.random.default_rng(5);X=np.linspace(0,1,T);fx=np.array([np.convolve(rg.random(T+40),np.ones(41)/41,'valid')*.3+rg.random()*.5+.1 for _ in range(64)]);fx=(fx+np.roll(fx,1,0))/2
        g=np.vstack([g,rampa(np.clip(.12+X[None]*.62+(fx-.5)*.75,0,1),cs)])
    print(nome,len(V),len(F),V.min(0).round(3),V.max(0).round(3));q=np.round(V*12000).astype('<i2');assert abs(V*12000).max()<32767
    b=struct.pack('<II',len(V),len(F))+q.tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()+F.astype('<u2').tobytes()+np.round(N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)*127).astype('i1').tobytes();open(f'{AQ}/mod/t_{nome}.bin','wb').write(b)
    Image.fromarray((np.clip(g,0,1)*255).astype('u1')).save(f'{AQ}/mod/t_{nome}.jpg',quality=86);print(len(b)//1024,os.path.getsize(f'{AQ}/mod/t_{nome}.jpg')//1024,'KB')
def R(y=0,x=0):
    a=np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]]);b=np.array([[1,0,0],[0,np.cos(x),-np.sin(x)],[0,np.sin(x),np.cos(x)]]);return b@a
def tufos(lista): # fitas de pelo: cada uma nasce no corpo, deita e afina na ponta; a pintura usa um pedaço de pelo da própria fera
    def f(V,N,U,F):
        U=U*[1,1024/1088];VV,NN,UU,FF=[V],[N],[U],[F];b=len(V);S=6
        for a,d1,d2,L,w in lista:
            a,d1,d2=map(lambda q:np.array(q,float),(a,d1,d2));d1/=np.linalg.norm(d1);d2/=np.linalg.norm(d2);pts=[a+d1*L*t*(1-t*.5)*1.15+d2*L*t*t*.75 for t in np.linspace(0,1,S)];lado=np.cross(d2,d1);lado/=max(np.linalg.norm(lado),1e-5);cima=np.cross(d1,lado)
            if cima@d1<0:cima=-cima
            cima=np.cross(lado,d2);cima*=np.sign(cima@d1) or 1;cima/=np.linalg.norm(cima);fa=(1024+6+((b*37)%40))/1088
            vv=[];nn=[];uu=[]
            for i,q in enumerate(pts):
                t=i/(S-1);r=w*(1-t**2.6)*(.75+.5*t)+.001
                for s,h in((-1,0),(0,.55),(1,0)): vv.append(q+lado*s*r+cima*h*r);nn.append(cima+lado*s*.9);uu.append((.02+.95*t,fa+s*.008))
            ff=[]
            for i in range(S-1):
                for s in range(2):
                    k=b+i*3+s;ff+=[[k,k+1,k+3],[k+1,k+4,k+3]]
            VV.append(np.array(vv));NN.append(np.array(nn));UU.append(np.array(uu));FF.append(np.array(ff));b+=len(vv)
        return np.vstack(VV),np.vstack(NN),np.vstack(UU),np.vstack(FF)
    return f
if __name__=='__main__':
    rL=lambda x,y,z,c:(abs(x)<.335)&(y>-.05)&(z>-.12)&~((abs(x)>.25)&(y<.1))&~((abs(x)>.26)&(y>.5))
    rU=lambda x,y,z,c:(y>.572)&(y<.79)&(abs(x)<.15)&~((abs(x)<.062)&(y>.742))
    rA=lambda x,y,z,c:(abs(x)<.2)&(y>.47)
    rg=np.random.default_rng(3);S,C=np.sin,np.cos
    juba=[] # em volta da cabeça para trás e caindo no peito, nos ombros e nas costas (a frente é -z)
    for k,(h,ra,L,w,n,ab) in enumerate([(.19,.11,.24,.05,17,2.2),(.12,.135,.28,.056,20,2.35),(.04,.15,.3,.06,23,2.6),(-.04,.15,.31,.062,26,3.14),(-.11,.13,.3,.062,26,3.14)]):
        for i in range(n):
            a=(i/(n-1)*2-1)*ab+rg.normal()*.05;x,z=S(a),C(a);l=L*(.85+rg.random()*.35)*(1 if z>-.5 else .8);juba.append(((x*ra,h+rg.normal()*.012,.0+z*ra*1.05),(x,-.05-k*.22,z),(x*.3,-1,z*.34+.1),l,w*(.85+rg.random()*.3)))
    ruf=[] # gola de pelo do urso, e o topo da cabeça onde ficava a coruja
    for h,ra,L,w,n,ab in [(.02,.16,.2,.05,18,2.0),(-.05,.165,.23,.054,20,2.3),(-.11,.15,.25,.056,22,2.7)]:
        for i in range(n): a=(i/(n-1)*2-1)*ab;x,z=S(a),C(a);ruf.append(((x*ra,h,.1+z*ra*.9),(x,-.15,z),(x*.3,-1,z*.34+.2),L*(.85+rg.random()*.3),w))
    for i in range(16): x=(i%4-1.5)*.032;z=-.03+(i//4)*.06;ruf.append(((x+rg.normal()*.006,.112,z-.06),(x*2,.55,1),(x*3,-.35,1),.11,.026))
    faz('leao','leao',rL,leao,(0,.22,-.02),.72,R(),(juba,[H('1e0a04'),H('5a220c'),H('a4561a'),H('e0a040')]));faz('urso','urso',rU,urso,(0,.665,0),1.75,R(),(ruf,[H('120806'),H('3a2012'),H('6a4026'),H('9a6c44')]));faz('aguia','aguia',rA,aguia,(0,.6,0),1.15,R(-.55,.62))
    faz('asa','aguia',lambda x,y,z,c:(x>.17)&(y>-.15),aguia,(.17,.3,-.05),1.25,R())
