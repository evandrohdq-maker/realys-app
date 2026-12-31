"""Mede e mostra prédios do Meshy: python3 ver_predios.py saida.jpg nome=arquivo.glb ... (largura, frente, fundo, soleira, porta, fim do degrau; altura = 1)"""
import sys,io,json,numpy as np,os;sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from PIL import Image,ImageDraw
from meshy9 import le,ac
R=[];M={}
for a in sys.argv[2:]:
    n,arq=a.split('=');cast='castelo' in n
    j,d=le(arq);pr=j['meshes'][0]['primitives'][0];at=pr['attributes'];p=ac(j,d,at['POSITION']).astype(float);uv=ac(j,d,at['TEXCOORD_0']).astype(float);ix=ac(j,d,pr['indices']).reshape(-1,3).astype(int)
    t=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture'];v=j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']];o=v.get('byteOffset',0);im=np.array(Image.open(io.BytesIO(d[o:o+v['byteLength']])).convert('RGB').resize((1024,1024)))
    lo,hi=p.min(0),p.max(0);p-=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2];p/=hi[1]-lo[1]
    rng=np.random.default_rng(1);V=p[ix];U=uv[ix];N=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);ar=np.linalg.norm(N,axis=1);N/=ar[:,None]+1e-12;k=rng.choice(len(ix),1500000,p=ar/ar.sum());r=rng.random((len(k),2));f=r.sum(1)>1;r[f]=1-r[f]
    P=V[k,0]+r[:,:1]*(V[k,1]-V[k,0])+r[:,1:]*(V[k,2]-V[k,0]);W=U[k,0]+r[:,:1]*(U[k,1]-U[k,0])+r[:,1:]*(U[k,2]-U[k,0]);c=im[np.clip((W[:,1]*1024).astype(int),0,1023),np.clip((W[:,0]*1024).astype(int),0,1023)];ny=N[k,1]
    x,y,z=P.T;q=(y>.14)&(y<.3) if not cast else (y>.2)&(y<.34);hw=np.percentile(np.abs(x[q]),95);back=np.percentile(z[q],3)
    s=q&(np.abs(x)>hw*.45)&(np.abs(x)<hw*.85);fr=np.percentile(z[s],96);cx=(np.percentile(x[q],2)+np.percentile(x[q],98))/2
    m=(np.abs(x)<.045)&((y>.13)&(y<.18) if not cast else (y>.2)&(y<.26));dz=np.percentile(z[m],97) if m.sum()>50 else fr
    up=(np.abs(x)<.05)&(ny>.8)&(z>dz-.01)&(z<dz+.035)&(y<.3);sill=np.percentile(y[up],80) if up.sum()>20 else 0
    e=(np.abs(x)<.06)&(y<.05);fim=np.percentile(z[e],99.5) if e.sum()>20 else fr
    M[n]=dict(hw=hw,cx=cx,tras=back,frente=fr,porta=dz,soleira=sill,fim=fim);M[n]={a:round(float(b),3) for a,b in M[n].items()};print(n,np.ptp(p,0).round(2),M[n])
    S=400
    def vista(a,b,prof,m=None):
        q=np.ones(len(P),bool) if m is None else m;X=(a[q]*S*.8+S/2).astype(int);Y=(S*.95-b[q]*S*.8).astype(int);o=np.argsort(prof[q]);I=np.zeros((S,S,3),'u1')+60;ok=(X>=0)&(X<S)&(Y>=0)&(Y<S);o=o[ok[o]];I[Y[o],X[o]]=c[q][o];return I
    row=np.concatenate([vista(x,y,z),vista(z,y,-x),vista(x,.5-z,-y,y<.16)],1);I=Image.fromarray(row);dr=ImageDraw.Draw(I);L=lambda k,u,cor:dr.line([(k*S+S/2+u*S*.8,0),(k*S+S/2+u*S*.8,S)],fill=cor)
    for u in(-hw,hw):L(0,u,(255,0,0))
    L(1,back,(255,0,0));L(1,fr,(255,0,0));L(1,dz,(0,255,0));L(1,fim,(0,200,255));yy=S*.95-sill*S*.8;dr.line([(0,yy),(2*S,yy)],fill=(255,255,0));dr.text((4,4),n,fill=(255,255,0));R.append(np.array(I))
w=2 if len(R)>5 else 1;h=(len(R)+w-1)//w;o=Image.new('RGB',(1200*w,400*h))
for i,a in enumerate(R):o.paste(Image.fromarray(a),(i//h*1200,i%h*400))
o.save(sys.argv[1],quality=88);json.dump(M,open(sys.argv[1]+'.json','w'))
