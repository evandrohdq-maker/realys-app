// Biblioteca 3D sem travada: quando aparece na tela algo que a placa de vídeo nunca desenhou (bicho novo, golpe, brilho), a biblioteca parava o jogo até o preparo acabar.
// Aqui ela pula só esse objeto por alguns quadros e o desenha quando ficar pronto (Evandro, 01/01/2027, 19h33: "montado trava menos que andando").
// Gera jogos3d/.tres/three.js a partir do three instalado; monta.sh usa essa cópia. O jogo liga a espera com globalThis.__rzEspera (só no quadro normal; fotos e tela de carregamento esperam como antes).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { createRequire } from 'node:module'; import { dirname, join } from 'node:path';
const orig = join(dirname(createRequire(import.meta.url).resolve('three')), 'three.module.js'); let t = readFileSync(orig, 'utf8');
const troca = (a, b) => { const n = t.split(a).length - 1; if (n !== 1) throw new Error(`three mudou: achei ${n} vezes: ${a.slice(0, 60)}`); t = t.replace(a, () => b); };
troca('if ( scene === null ) scene = _emptyScene; // renderBufferDirect second', 'const rzS = scene === null ? 2 : scene !== _emptyScene && scene.isScene === true ? 1 : 0;\n\t\t\tif ( scene === null ) scene = _emptyScene; // renderBufferDirect second');
troca('const program = setProgram( camera, scene, geometry, material, object );', 'const program = setProgram( camera, scene, geometry, material, object, rzS );\n\t\t\tif ( program === null ) return;');
troca('function setProgram( camera, scene, geometry, material, object ) {', 'function setProgram( camera, scene, geometry, material, object, rzS = 0 ) {');
troca('program = getProgram( material, scene, object );\n\n\t\t\t}\n\n\t\t\tlet refreshProgram', `program = getProgram( material, scene, object );

			}

			// objeto novo cujo preparo ainda não acabou: fica para o próximo quadro (só desiste se nenhum ficar pronto por 30 segundos: em placa antiga a fila é comprida). Quem já foi desenhado nunca some.
			if ( rzS > 0 || globalThis.__rzEspera === 2 ) { // 2 = tela de carregamento: nem os efeitos de tela inteira esperam a fila

				const k = rzS === 2 ? '__rzD' : '__rzM';
				if ( object[ k ] !== material ) {

					if ( ! program ) return null; // material solto no meio do quadro (saiu da masmorra): não desenha em vez de dar erro
					if ( globalThis.__rzEspera && program.isReady() === false ) {

						const agora = performance.now();
						if ( program.__rzT === undefined ) { program.__rzT = agora; globalThis.__rzAnda = agora; }
						if ( agora - globalThis.__rzAnda < 30000 ) { globalThis.__rzFalta = ( globalThis.__rzFalta || 0 ) + 1; return null; }

					} else globalThis.__rzAnda = performance.now();
					object[ k ] = material;

				}

			}

			let refreshProgram`);
// material jogado fora enquanto era preparado (a pessoa saiu rápido da masmorra): segue em vez de dar erro e deixar a espera presa
troca('const program = materialProperties.currentProgram;\n\n\t\t\t\t\t\tif ( program.isReady() ) {', 'const program = materialProperties.currentProgram;\n\n\t\t\t\t\t\tif ( ! program || program.isReady() ) {');
const d = new URL('.tres/', import.meta.url); mkdirSync(d, { recursive: true }); writeFileSync(new URL('three.js', d), t);
