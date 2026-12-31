"""Janelas dos fundos e do lado de cada casa, no mesmo lugar da janela de dentro (Evandro, 31/12/2026, 13h22). Lê mod/b_c_*casa?.bin e TJ9 (src/janelas9.js) e escreve src/janelas9.json.
[lado (t = fundos, e = esquerda), posição, altura, distância, inclinação]. Pula onde o prédio já tem janela pintada, onde é telhado ou onde a parede não existe."""
import struct,json,numpy as np,os,re
from PIL import Image
A=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));M=A+'/mod/b_c_';K=1.2
enc=json.load(open(A+'/src/encaixe9.json'));alt={'':[0,12,15.24,16.38],'t':[0,12,15.24,16.38]};alt.update({k:[0]+[q['alts'][n] for n in('casap','casam','casag')] for k,q in enc.items()})
y0={'':[0,.5,.7,1],'t':[0,1.15,.3,1]};y0.update({k:[0]+[c['y'] for c in q['casas'][1:]] for k,q in enc.items()})
W=[0,8.4,10.4,15.2];D=[0,6.4,7.4,6.2];F=[0,2.2,3.15,.6];OX=[0,.1,-.4,0];AND=[0,2,3,4]
s=open(A+'/src/janelas9.js').read();TJ=json.loads(re.search(r'TJ9 = (\[.*?\]);',s).group(1));out={};rel=[]
for e in alt:
    for t,n in enumerate(['casap','casam','casag'],1):
        H=alt[e][t];b=open(M+e+n+'.bin','rb').read();L=struct.unpack('<I',b[:4])[0];q=json.loads(b[4:4+L]);o=4+L;P=np.frombuffer(b,'<i2',q['nv']*3,o).reshape(-1,3)/20000*H
        for k in(q['nv']*6,q['nv']*3):o+=k+(-k%4)
        U=np.frombuffer(b,'<u2',q['nv']*2,o).reshape(-1,2)/65535;o+=q['nv']*8;T=np.frombuffer(b,'<u2',q['nt']*3,o).reshape(-1,3).astype(int);im=np.array(Image.open(M+e+n+'_r.jpg').convert('RGB'))[...,0];h=im.shape[0]
        V=P[T];w=U[T];N=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]);ar=np.linalg.norm(N,axis=1);N/=ar[:,None]+1e-9;g=np.random.default_rng(2);k=g.choice(len(T),900000,p=ar/ar.sum());r=g.random((len(k),2));f=r.sum(1)>1;r[f]=1-r[f]
        Q=V[k,0]+r[:,:1]*(V[k,1]-V[k,0])+r[:,1:]*(V[k,2]-V[k,0]);uv=w[k,0]+r[:,:1]*(w[k,1]-w[k,0])+r[:,1:]*(w[k,2]-w[k,0]);ac=im[np.clip((uv[:,1]*h).astype(int),0,h-1),np.clip((uv[:,0]*h).astype(int),0,h-1)]>120;ny=N[k,1];l=[]
        for f in range(AND[t]):
            y=(y0[e][t]+3.3*f+1.75)*K;pos=[('t',x) for x in TJ[t][f]]+[('e',D[t]/2*.25)]+([('e',-D[t]/2*.55)] if t==3 else [])
            for lado,x in pos:
                if lado=='t':a=(x+OX[t])*K;c,d=Q[:,0],-Q[:,2]
                else:a=(x+F[t]-D[t]/2)*K;c,d=Q[:,2],-Q[:,0]
                m=(np.abs(c-a)<.62)&(np.abs(Q[:,1]-y)<.85)&(d>0)
                if m.sum()<150:rel.append((e+n,f,lado,'sem parede'));continue
                top=np.percentile(d[m],97);p=m&(d>top-.55);
                if p.sum()<100 or np.mean(ny[p]>.55)>.24:rel.append((e+n,f,lado,'telhado'));continue
                dd=d[p]
                if np.percentile(dd,90)-np.percentile(dd,25)>.42:rel.append((e+n,f,lado,"torta"));continue
                m2=(np.abs(c-a)<1.15)&(np.abs(Q[:,1]-y)<1.25)&(d>top-.7)
                if ac[m2].mean()>.045:rel.append((e+n,f,lado,'ja tem'));continue
                l.append([lado,round(a,2),round(y,2),round(float(np.percentile(dd,92)),2)])
        out[e+str(t)]=l if t<3 or e=='e' else [] # as mansões já nasceram com janelas dos quatro lados
json.dump(out,open(A+'/src/janelas9.json','w'),separators=(',',':'));print({k:len(v) for k,v in out.items()});print(rel)
