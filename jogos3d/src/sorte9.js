// SORTE DO GOLPE (Evandro, 31/12/2026, 11h17): "os danos podem variar, pode ter chance de erro, chance de dar mais dano, chance de dar menos dano".
// Cada linha: [chance, dano mínimo, dano máximo, o que aparece na tela]. A média de cada tabela fica perto de 1: muda a emoção, não a dificuldade.
export const INIMIGO9 = [[.08, 0, 0, 'Errou!'], [.17, .5, .8, 'De raspão'], [.55, .85, 1.2, ''], [.15, 1.3, 1.6, 'Golpe forte!'], [.05, 1.9, 2.3, 'Golpe brutal!']];
// golpe grande (o que avisa no chão ou no corpo): quem ficou dentro sempre leva, só varia a força
export const GRANDE9 = [[.2, .75, .9, ''], [.6, .9, 1.15, ''], [.2, 1.2, 1.45, 'Em cheio!']];
export const HEROI9 = [[.04, 0, 0, 'Errou!'], [.14, .65, .85, ''], [.68, .92, 1.12, ''], [.14, 1.25, 1.5, 'Em cheio!']];
/** sorteia um golpe: devolve [quanto multiplica, texto] */
export function sorte9(tab, R = Math.random) { let k = R(); for (const [c, a, b, t] of tab) { if ((k -= c) < 0) return [a + R() * (b - a), t]; } const l = tab[tab.length - 1]; return [l[1] + R() * (l[2] - l[1]), l[3]]; }
export const media9 = (tab) => tab.reduce((s, [c, a, b]) => s + c * (a + b) / 2, 0);
