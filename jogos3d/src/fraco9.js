// PLACA FRACA (Evandro, 01/01/2027, 20h06: o Acer dele, Intel HD 4000, ficava entre 4 e 15 quadros): mesma pintura, mesmas cores e sombras, com a conta da luz bem mais curta.
// Precisa ser chamado antes de qualquer material ser preparado. Só vale em placa fraca e fora do modo "bonito".
import * as T from 'three'; import { poeLeve9 } from './medieval.js';
export const fraco9 = { on: false };
export function ligaFraco(E) { if (fraco9.on) return; fraco9.on = E.curto9 = true; poeLeve9(2); const C = T.ShaderChunk, troca = (k, a, b) => { if (!C[k].includes(a)) console.warn('luz simples: mudou', k); C[k] = C[k].replace(a, b); };
  // brilho de cada lâmpada, ponto por ponto, é o que mais custa; o metal não fica preto porque guarda parte da própria cor
  troca('lights_physical_pars_fragment', 'reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );', 'float bl9=max(0.,dot(geometryNormal,normalize(directLight.direction+geometryViewDir)));bl9*=bl9;bl9*=bl9;bl9*=bl9;reflectedLight.directSpecular+=irradiance*material.specularColor*bl9*bl9*.18*(1.-material.roughness*.8);');
  troca('lights_physical_fragment', 'material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );', 'material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor * .4 );');
  // sem reflexo do ambiente: a luz do céu cobre
  E.cena.environment = null; E.rend.shadowMap.type = T.BasicShadowMap; }
/** luz do céu no lugar do reflexo: uma por cena, na mesma força que o reflexo tinha */
export function ceuF9(cena, tira) { if (!fraco9.on) return; if (tira) cena.environment = null; const u = cena.userData; if (!u.amb9) cena.add(u.amb9 = new T.AmbientLight(0xffe6cc, 1)); u.amb9.intensity = cena.environmentIntensity * 2; }
