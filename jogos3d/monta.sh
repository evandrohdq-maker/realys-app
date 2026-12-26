cd "$(dirname "$0")"
npx esbuild src/jogo.js --bundle --minify --format=iife --loader:.glb=binary --loader:.json=json --charset=utf8 --log-level=error --outfile=jogo.js && python3 - <<'P'
s=open('base.html').read();j=open('jogo.js').read().replace('</script','<\\/script');s=s.replace('/*FONTES*/',open('fontes.css').read(),1).replace('/*JOGO*/',j,1);open('corrida.html','w').write(s);print(len(s)//1024,'KB')
P
