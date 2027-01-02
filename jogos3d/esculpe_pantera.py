# Pantera Sombria, avatar do Ladrão (Evandro, 01/01/2027, 22h17): python3 esculpe_pantera.py → mod/f_pantera9.bin. Corpo do leão de montaria sem juba, mais baixo e comprido,
# cabeça redonda de gato, rabo liso. Os ossos são os do leaom, então anda e salta do mesmo jeito.
import sys,json; sys.argv=['x','pantera']
L=open('esculpe_leao.py').read(); ini,fim=L.split("SEL.update(z=(-.2,.34)",1); antes=json.load(open('mod/feras_m.json'))
ini=ini.replace("(0,.44,1.25)],8)","(0,.3,1.34),(0,.34,1.62)],11)").replace("d=su(d,cap(p,(0,1.02,-.5),tuple(cab+A([0,-.03,.1])),.2,.15),.09)","d=su(d,cap(p,(0,1.0,-.5),tuple(cab+A([0,-.02,.1])),.225,.185),.1);d=su(d,cap(p,(0,.9,-.55),tuple(cab+A([0,-.1,.08])),.17,.12),.08)")
exec(ini)
NE,CZ=rgb(0x0c0a0e),rgb(0x2a2228)
def cl(v): return mix(np.broadcast_to(NE,v.shape),CZ,np.clip((v[:,1]-.95)/.25,0,1)*.55+np.clip((.1-v[:,1])/.1,0,1)*.2)
SEL.update(z=(-.2,.34),yb=.8,topo=1.13,X=.17,of=.026)
quadru('pantera9',dict(boca=0,presas=.5,eo=.021,brava=1.25,arm=0,h=1.06,x=.19,zf=-.47,zt=.56,r=.3,gordo=0,cab=(0,1.2,-.98),pes=.2,pa=.086,rabo=1,malha=.022,foc=.085,cr=(.185,.16,.165),fr=.085,ol=(.085,.036,-.14),oe=(.125,.16,.02),ot=(.058,.06,.026),olho=0xff3a20,garra=.034,cor=cl,corc=lambda w,x:mix(np.broadcast_to(NE,w.shape),CZ,np.clip((w[:,1]-.03)/.1,0,1)*.5+np.clip((-w[:,2]-.12)/.08,0,1)*.35),pelo=lambda *a:None))
json.dump(JS['pantera9'],open('mod/feras_p.json','w')); print({k:(len(v) if hasattr(v,'__len__') else v) for k,v in JS.items()})
