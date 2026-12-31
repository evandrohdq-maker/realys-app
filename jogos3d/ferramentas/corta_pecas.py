# tira pecas soltas: python3 corta.py entrada saida regra(expressao com a,b = min,max de cada peca)
import sys,json,struct,numpy as np;sys.path.insert(0,'/home/claude/realys-app/jogos3d')
from meshy9 import le,ac
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
j,d=le(sys.argv[1]);pr=j['meshes'][0]['primitives'][0];p=ac(j,d,pr['attributes']['POSITION']).astype(float);ix=ac(j,d,pr['indices']).reshape(-1,3).astype(int)
lo,hi=p.min(0),p.max(0);q=(p-[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2])/(hi[1]-lo[1]);_,w=np.unique(q.round(4),axis=0,return_inverse=True);w=w.ravel();t=w[ix];n=w.max()+1
k,l=cc(coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(n,n)),directed=False);lt=l[t[:,0]]
fica=np.ones(len(ix),bool);nx=0
for i in range(k):
    m=lt==i;v=q[ix[m]].reshape(-1,3);a,b=v.min(0),v.max(0)
    if eval(sys.argv[3]):fica[m]=False;nx+=1
ix=ix[fica];us=np.unique(ix);mp=np.zeros(len(p),int);mp[us]=np.arange(len(us));ix=mp[ix];print('tirou',nx,'pecas; ficou',len(ix),'faces')
# escreve um glb novo so com o que ficou
B=bytearray();views=[];acc=[]
def poe(arr,tipo,ct):
    while len(B)%4:B.append(0)
    o=len(B);B.extend(arr.tobytes());views.append({'buffer':0,'byteOffset':o,'byteLength':arr.nbytes});a={'bufferView':len(views)-1,'componentType':ct,'count':len(arr),'type':tipo}
    if tipo=='VEC3':a['min']=arr.min(0).tolist();a['max']=arr.max(0).tolist()
    acc.append(a);return len(acc)-1
at={}
for n2,i in pr['attributes'].items():
    v=ac(j,d,i)[us].astype('<f4');at[n2]=poe(v,j['accessors'][i]['type'],5126)
pi=poe(ix.astype('<u4').reshape(-1),'SCALAR',5125);im=[]
for g in j['images']:
    v=j['bufferViews'][g['bufferView']];o=v.get('byteOffset',0);r=d[o:o+v['byteLength']]
    while len(B)%4:B.append(0)
    views.append({'buffer':0,'byteOffset':len(B),'byteLength':len(r)});B.extend(r);im.append({**g,'bufferView':len(views)-1})
while len(B)%4:B.append(0)
J={**j,'images':im,'accessors':acc,'bufferViews':views,'buffers':[{'byteLength':len(B)}],'meshes':[{'primitives':[{**{x:y for x,y in pr.items() if x not in('attributes','indices')},'attributes':at,'indices':pi}]}]}
s=json.dumps(J).encode();s+=b' '*(-len(s)%4);open(sys.argv[2],'wb').write(struct.pack('<III',0x46546C67,2,28+len(s)+len(B))+struct.pack('<II',len(s),0x4E4F534A)+s+struct.pack('<II',len(B),0x4E4942)+bytes(B))
