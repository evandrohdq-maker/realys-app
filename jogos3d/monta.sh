cd "$(dirname "$0")"
# bash monta.sh  → gera corrida.html e guardiao.html
um() { node tres9.mjs && npx esbuild src/$1.js --alias:three=./.tres/three.js --alias:three/addons=../node_modules/three/examples/jsm --bundle --minify --format=iife --loader:.glb=binary --loader:.json=json --loader:.jpg=binary --loader:.bin=binary --loader:.webp=binary --charset=utf8 --log-level=error --outfile=/tmp/$1.js && python3 - "$1" "$2" "$3" <<'P'
import sys
n,b,o=sys.argv[1:];s=open(b).read();j=open(f'/tmp/{n}.js').read().replace('</script','<\\/script');s=s.replace('/*FONTES*/',open('fontes-lendas.css' if n=='lendas' else 'fontes.css').read(),1).replace('/*JOGO*/',j,1);open(o,'w').write(s);print(o,len(s)//1024,'KB')
P
}
um jogo base.html corrida.html; um predios base-predios.html guardiao.html; node gente/lista.mjs; um lendas base-lendas.html lendas.html
um rpg base-rpg.html ascensao.html
um forte base-forte.html forte.html
um sala base-sala.html ../public/voz.html # sala de voz fora do jogo (página pequena, vai inteira)
