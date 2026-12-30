# Corpo pronto para o jogo (30/12/2026): corpo inteiro + pintura única (feitos em /tmp/w/hp/final.py a partir da arte) → ossos, pesos e arquivos leves em mod/
# python3 corpo_novo.py <pasta> <nome...>
import numpy as np,cv2,struct,json,sys,os
from corpo_arte import viz,media
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
A=np.array
# juntas marcadas na vista de frente de 1000 px: começo e fim de cada osso; 'preso' = pedaço que anda com um osso só (panos, cabelo)
PAI=dict(quadril=None,peito='quadril',cabeca='peito',bcE='peito',baE='bcE',maE='baE',cxE='quadril',caE='cxE',peE='caE',bcD='peito',baD='bcD',maD='baD',cxD='quadril',caD='cxD',peD='caD')
CN={'orc':dict(ossos=dict(quadril=((508,565),(508,500)),peito=((512,480),(525,300)),cabeca=((552,275),(555,90)),bcE=((290,270),(180,430)),baE=((170,455),(112,620)),maE=((110,650),(105,770)),cxE=((385,620),(310,730)),caE=((302,750),(290,875)),peE=((285,905),(225,955)),bcD=((735,275),(810,440)),baD=((820,465),(885,620)),maD=((890,650),(890,770)),cxD=((620,620),(690,730)),caD=((702,750),(705,875)),peD=((712,905),(775,955))),
 preso=[('frente',[(385,140),(470,140),(490,250),(520,292),(590,300),(640,290),(700,330),(690,470),(340,470),(330,330)],'peito'),('frente',[(412,585),(602,585),(604,890),(412,890)],'quadril'),('tras',[(405,680),(592,680),(592,890),(408,890)],'quadril'),('tras',[(400,20),(520,20),(560,120),(560,250),(400,260)],'cabeca')],mole=7)}
def faz(nome,pasta,JS,tam=1024):
    k=CN[nome];d=np.load(f'{pasta}/{nome}/leve.npz');v,t,uvc=d['v'].astype(float),d['t'],d['uvc'];n=len(v);tr=cKDTree(v);px,py=500+v[:,0]*480,500-v[:,1]*480;P2=np.c_[px,py];t2=cKDTree(P2)
    def j3(p,r=24):
        i=t2.query_ball_point(p,r) or list(t2.query(p,k=20)[1]);z=v[i,2];return A([(p[0]-500)/480,(500-p[1])/480,(np.quantile(z,.9)+np.quantile(z,.1))/2])
    nm=list(k['ossos']);J0=A([j3(k['ossos'][q][0]) for q in nm]);J1=A([j3(k['ossos'][q][1]) for q in nm])
    # distância por dentro da pele; pedaço solto encosta no vizinho mais perto
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);_,q=tr.query(v,k=7);a=np.repeat(np.arange(n),6);b=q[:,1:].ravel();L=np.linalg.norm(v[a]-v[b],axis=1);o=L<.03;E=np.r_[e,np.c_[a[o],b[o]]];w=np.r_[np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1),L[o]*2.5+.01];G=coo_matrix((w+1e-5,(E[:,0],E[:,1])),shape=(n,n)).tocsr();D=[]
    for i,q in enumerate(nm):
        a,b=J0[i],J1[i];tt=np.clip(((v-a)@(b-a))/((b-a)@(b-a)+1e-9),0,1);ds=np.linalg.norm(v-a-tt[:,None]*(b-a),axis=1);s=(tt*6).astype(int);src=np.concatenate([np.where(s==u)[0][np.argsort(ds[s==u])[:12]] for u in range(7) if (s==u).any()]);src=src[ds[src]<np.quantile(ds[src],.8)+1e-6];g=dijkstra(G,directed=False,indices=src,min_only=True);D.append(np.minimum(g,9)*.55+ds*.75)
    lb=A(D).argmin(0)
    for lado,po,q in k.get('preso',[]):
        X=px if lado=='frente' else 1000-px;m=np.zeros((1000,1000),np.uint8);cv2.fillPoly(m,[A(po,np.int32)],1);z0=v[:,2]-np.median(v[:,2]);o=(m[np.clip(py,0,999).astype(int),np.clip(X,0,999).astype(int)]>0)&((d['n'][:,2]>-.2)&(v[:,2]>k.get('meio',.0)) if lado=='frente' else (v[:,2]<k.get('meio',.0)));
        if q=='cabeca': o&=v[:,2]<k.get('meio',.0)-.02
        lb[o]=nm.index(q)
    W=viz(t,n);w=media(W,np.eye(len(nm))[lb],k.get('mole',7));i4=np.argsort(-w,1)[:,:4];w4=np.take_along_axis(w,i4,1);w4/=w4.sum(1,keepdims=True)
    esc=2/(v[:,1].max()-v[:,1].min());y0=v[:,1].min();cx,cz=J0[0][0],J0[0][2];M=lambda p:np.c_[(p[:,0]-cx)*esc,(p[:,1]-y0)*esc,(p[:,2]-cz)*esc]
    # um ponto por canto de pintura
    c=np.c_[t.reshape(-1),(uvc*65535).round()].astype(np.int64);u,iv=np.unique(c,axis=0,return_inverse=True);iv=iv.ravel();vi=u[:,0];nv=len(u);assert nv<65536;u8=lambda q:(np.clip(q,0,1)*255).round().astype('u1')
    b=struct.pack('<II',nv,len(iv))+(M(v)[vi]*12000).round().astype('<i2').tobytes()+u[:,1:].astype('<u2').tobytes()+iv.astype('<u2').tobytes()+(d['n'][vi]*127).round().astype('i1').tobytes()+i4[vi].astype('u1').tobytes()+u8(w4[vi]).tobytes();open(f'mod/a_{nome}.bin','wb').write(b)
    cv2.imwrite(f'mod/a_{nome}.webp',cv2.resize(cv2.imread(f'{pasta}/{nome}/final.png'),(tam,tam),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84]);JJ=M(J0);JS[nome]=dict(ossos=[[q,[round(float(z),3) for z in JJ[i]],nm.index(PAI[q]) if PAI[q] else -1] for i,q in enumerate(nm)]);print(nome,'pontos',nv,'faces',len(t),'KB',len(b)//1024,os.path.getsize(f'mod/a_{nome}.webp')//1024)
    from vert import rende;L=[]
    cor=(np.random.default_rng(4).random((len(nm),3))*200+40);T=np.zeros((4,4,3),np.uint8);np.savez(f'{pasta}/{nome}/peso.npz',lb=lb);import paint_np as N
    for a in (0,180):
        r=np.radians(a);R=A([[np.cos(r),0,-np.sin(r)],[0,1,0],[np.sin(r),0,np.cos(r)]]);P=v@R.T;f,ba,_=N.rasterize(500+P[:,0]*480,500-P[:,1]*480,-P[:,2],t.astype(np.int64),1000,1000);im=N.interp(cor[i4[:,0]]*w4[:,:1]+cor[i4[:,1]]*w4[:,1:2]+cor[i4[:,2]]*w4[:,2:3],t.astype(np.int64),f,ba,20.)
        for i in range(len(nm)):
            p=J0[i]@R.T;q=J1[i]@R.T;cv2.line(im,(int(500+p[0]*480),int(500-p[1]*480)),(int(500+q[0]*480),int(500-q[1]*480)),(255,255,255),3)
        L.append(im)
    cv2.imwrite(f'{pasta}/{nome}/ossos.png',np.hstack(L))
if __name__=='__main__':
    sys.path[:0]=['/tmp/w/hp','/tmp/w/hp/py'];JS=json.load(open('mod/arte.json')) if os.path.exists('mod/arte.json') else {};JS={q:JS[q] for q in JS if q in CN}
    for q in sys.argv[2:]: faz(q,sys.argv[1],JS)
    json.dump(JS,open('mod/arte.json','w'))
