// CIDADES NOVAS DAS ILHAS (Evandro, 31/12/2026: "os novos mapas, as novas cidades"). Cada uma com castelo aberto, casas de entrar e morar, portões e praça no estilo do povo dela.
// Plantas calculadas (nenhuma casa na rua, em cima de outra ou tampando porta). As 5 primeiras são as lojas; as 9 seguintes são as casas de sempre, na mesma ordem: quem já comprou continua dono.
// casa: [x, z, largura, fundo, piso, piso de cima, semente, loja, giro, tamanho, estilo]
import { pecaE9 } from './predios9.js';
import { AREA9 } from './loja9.js';
export const CID9 = {
  1: { CIDADE: 74, MURO: 78, tema: 'trolls', castelo: [-30.5, -52.83, 0.524], igreja: [44, 31, 1.08], aneis: [[52]], casa: 't', portao: ['c_tportao', 20], cast: ['c_tcastelo', 39.8], tinta: 0xffffff, CASAS: [
    [-18.8, -10.42, 7.2, 5.8, 2.8, 2.5, 31, 'arma', 1.065],
    [19.32, 9.42, 7, 5.8, 2.8, 2.6, 33, 'arm', -2.025],
    [-9.76, 19.16, 7, 5.6, 2.7, 2.5, 35, 'poc', 2.67],
    [-19.93, 8.05, 6.8, 5.6, 2.7, 2.7, 37, 'anel', 1.955],
    [9.76, 19.16, 6.8, 5.6, 2.7, 2.5, 39, 'depo', -2.67],
    [-10.04, 66.45, 10.68, 9.0, 3.3, 3.4, 11, undefined, 2.992, 1, 't'],
    [59.4, -30.11, 12.36, 11.04, 3.3, 4.4, 14, undefined, -1.102, 2, 't'],
    [-66.81, 7.21, 10.68, 9.0, 3.3, 3.4, 17, undefined, 1.678, 1, 't'],
    [43.63, 51.11, 10.68, 9.0, 3.3, 3.4, 20, undefined, -2.435, 1, 't'],
    [13.55, -65.21, 12.36, 11.04, 3.3, 4.4, 23, undefined, -0.205, 2, 't'],
    [-35.75, 56.19, 12.36, 11.04, 3.3, 4.4, 26, undefined, 2.575, 2, 't'],
    [67.09, 3.86, 10.68, 9.0, 3.3, 3.4, 29, undefined, -1.628, 1, 't'],
    [-62.63, 24.36, 10.68, 9.0, 3.3, 3.4, 32, undefined, 1.942, 1, 't'],
    [22.84, 62.56, 12.36, 11.04, 3.3, 4.4, 35, undefined, -2.791, 2, 't'],
    [57.94, 33.24, 20.52, 11.28, 3.3, 4.6, 38, undefined, -2.092, 3, 't'],
    [45.12, -49.26, 20.52, 11.28, 3.3, 4.6, 41, undefined, -0.742, 3, 't'],
    [-56.51, -35.62, 20.52, 11.28, 3.3, 4.6, 44, undefined, 1.008, 3, 't'],
    [-12.59, -66.01, 10.68, 9.0, 3.3, 3.4, 47, undefined, 0.188, 1, 't'],
    [-53.11, 40.18, 12.36, 11.04, 3.3, 4.4, 50, undefined, 2.218, 2, 't'],
    [38.74, 12.15, 10.68, 9.0, 3.3, 3.4, 53, undefined, 1.267, 1, 't'],
    [-28.41, -29.0, 10.68, 9.0, 3.3, 3.4, 56, undefined, -2.366, 1, 't'],
    [-13.79, 38.19, 10.68, 9.0, 3.3, 3.4, 59, undefined, -0.346, 1, 't'],
    [15.74, -37.43, 10.68, 9.0, 3.3, 3.4, 62, undefined, 2.744, 1, 't'],
    [-40.2, 5.71, 10.68, 9.0, 3.3, 3.4, 65, undefined, -1.43, 1, 't'],
    [26.16, 31.05, 10.68, 9.0, 3.3, 3.4, 68, undefined, 0.7, 1, 't'],
    [-34.23, 21.83, 10.68, 9.0, 3.3, 3.4, 71, undefined, -1.003, 1, 't'],
    [9.93, 39.37, 10.68, 9.0, 3.3, 3.4, 74, undefined, 0.247, 1, 't']] },
  2: { CIDADE: 74, MURO: 78, tema: 'orcs', castelo: [30.50, -52.83, -0.524], igreja: [316, 31, 1.08], aneis: [[52]], casa: 'o', portao: pecaE9('o', 'portao'), cast: pecaE9('o', 'castelo'), lug: { oficina: [287, 14.5] }, CASAS: [
    [18.98, -10.09, 7.2, 5.8, 2.8, 2.5, 31, 'arma', -1.082],
    [19.32, 9.42, 7, 5.8, 2.8, 2.6, 33, 'arm', -2.025],
    [-9.76, 19.16, 7, 5.6, 2.7, 2.5, 35, 'poc', 2.67],
    [-19.93, 8.05, 6.8, 5.6, 2.7, 2.7, 37, 'anel', 1.955],
    [9.76, 19.16, 6.8, 5.6, 2.7, 2.5, 39, 'depo', -2.67],
    [32.22, 58.97, 10.68, 9.0, 3.3, 3.4, 11, undefined, -2.642, 1, 'o'],
    [51.4, -42.35, 12.36, 11.04, 3.3, 4.4, 14, undefined, -0.882, 2, 'o'],
    [-55.93, 37.25, 10.68, 9.0, 3.3, 3.4, 17, undefined, 2.158, 1, 'o'],
    [59.48, 31.28, 10.68, 9.0, 3.3, 3.4, 20, undefined, -2.055, 1, 'o'],
    [-41.62, -51.99, 12.36, 11.04, 3.3, 4.4, 23, undefined, 0.675, 2, 'o'],
    [-11.04, 65.68, 12.36, 11.04, 3.3, 4.4, 26, undefined, 2.975, 2, 'o'],
    [61.56, -26.95, 10.68, 9.0, 3.3, 3.4, 29, undefined, -1.158, 1, 'o'],
    [-66.79, 7.44, 10.68, 9.0, 3.3, 3.4, 32, undefined, 1.682, 1, 'o'],
    [48.24, 45.91, 12.36, 11.04, 3.3, 4.4, 35, undefined, -2.331, 2, 'o'],
    [66.14, 9.37, 20.52, 11.28, 3.3, 4.6, 38, undefined, -1.712, 3, 'o'],
    [-17.72, -64.41, 20.52, 11.28, 3.3, 4.6, 41, undefined, 0.268, 3, 'o'],
    [-62.7, -23.06, 20.52, 11.28, 3.3, 4.6, 44, undefined, 1.218, 3, 'o'],
    [-44.47, 50.38, 10.68, 9.0, 3.3, 3.4, 47, undefined, 2.418, 1, 'o'],
    [-30.02, 60.12, 10.68, 9.0, 3.3, 3.4, 50, undefined, 2.678, 1, 'o'],
    [15.77, 65.32, 10.68, 9.0, 3.3, 3.4, 53, undefined, -2.905, 1, 'o'],
    [-40.23, 5.44, 10.68, 9.0, 3.3, 3.4, 56, undefined, -1.436, 1, 'o'],
    [11.36, 38.98, 10.68, 9.0, 3.3, 3.4, 59, undefined, 0.284, 1, 'o'],
    [31.24, -25.93, 10.68, 9.0, 3.3, 3.4, 62, undefined, 2.264, 1, 'o'],
    [-34.38, 21.6, 10.68, 9.0, 3.3, 3.4, 65, undefined, -1.01, 1, 'o'],
    [37.84, 14.7, 10.68, 9.0, 3.3, 3.4, 68, undefined, 1.2, 1, 'o'],
    [-11.56, -38.92, 10.68, 9.0, 3.3, 3.4, 71, undefined, -2.853, 1, 'o'],
    [-14.04, 38.1, 10.68, 9.0, 3.3, 3.4, 74, undefined, -0.353, 1, 'o'],
    [28.46, 28.95, 10.68, 9.0, 3.3, 3.4, 77, undefined, 0.777, 1, 'o']] },
  3: { CIDADE: 74, MURO: 78, tema: 'elfos', castelo: [-32.33, 51.73, 2.583], igreja: [326, 31, 1.08], aneis: [[52]], casa: 'e', portao: pecaE9('e', 'portao'), cast: pecaE9('e', 'castelo'), lug: { oficina: [35, 14.5] }, treino: 9, CASAS: [
    [-19.93, -8.05, 7.2, 5.8, 2.8, 2.5, 31, 'arma', 1.187],
    [19.32, 9.42, 7, 5.8, 2.8, 2.6, 33, 'arm', -2.025],
    [19.32, -9.42, 7, 5.6, 2.7, 2.5, 35, 'poc', -1.117],
    [-19.93, 8.05, 6.8, 5.6, 2.7, 2.7, 37, 'anel', 1.955],
    [9.76, 19.16, 6.8, 5.6, 2.7, 2.5, 39, 'depo', -2.67],
    [64.75, 17.98, 10.68, 9.0, 3.3, 3.4, 11, undefined, -1.842, 1, 'e'],
    [-53.32, -39.9, 12.36, 11.04, 3.3, 4.4, 14, undefined, 0.928, 2, 'e'],
    [-10.92, 66.31, 10.68, 9.0, 3.3, 3.4, 17, undefined, 2.978, 1, 'e'],
    [60.92, -28.37, 10.68, 9.0, 3.3, 3.4, 20, undefined, -1.135, 1, 'e'],
    [-64.08, -18.13, 12.36, 11.04, 3.3, 4.4, 23, undefined, 1.295, 2, 'e'],
    [44.58, 49.48, 12.36, 11.04, 3.3, 4.4, 26, undefined, -2.408, 2, 'e'],
    [12.57, -66.01, 10.68, 9.0, 3.3, 3.4, 29, undefined, -0.188, 1, 'e'],
    [-65.26, 16.04, 10.68, 9.0, 3.3, 3.4, 32, undefined, 1.812, 1, 'e'],
    [28.38, 60.25, 12.36, 11.04, 3.3, 4.4, 35, undefined, -2.701, 2, 'e'],
    [47.53, -46.94, 20.52, 11.28, 3.3, 4.6, 38, undefined, -0.792, 3, 'e'],
    [-35.39, -56.65, 20.52, 11.28, 3.3, 4.6, 41, undefined, 0.558, 3, 'e'],
    [-55.6, 37.03, 20.52, 11.28, 3.3, 4.6, 44, undefined, 2.158, 3, 'e'],
    [-13.91, -65.74, 10.68, 9.0, 3.3, 3.4, 47, undefined, 0.208, 1, 'e'],
    [56.99, 34.47, 12.36, 11.04, 3.3, 4.4, 50, undefined, -2.115, 2, 'e'],
    [22.07, -34.08, 10.68, 9.0, 3.3, 3.4, 53, undefined, 2.567, 1, 'e'],
    [-39.29, 10.22, 10.68, 9.0, 3.3, 3.4, 56, undefined, -1.316, 1, 'e'],
    [29.11, -60.57, 10.68, 9.0, 3.3, 3.4, 59, undefined, -0.448, 1, 'e'],
    [-33.53, -22.89, 10.68, 9.0, 3.3, 3.4, 62, undefined, -2.17, 1, 'e'],
    [10.06, 39.33, 10.68, 9.0, 3.3, 3.4, 65, undefined, 0.25, 1, 'e'],
    [36.91, -16.9, 10.68, 9.0, 3.3, 3.4, 68, undefined, 2.0, 1, 'e'],
    [25.43, 31.65, 10.68, 9.0, 3.3, 3.4, 71, undefined, 0.677, 1, 'e'],
    [36.13, 18.53, 10.68, 9.0, 3.3, 3.4, 74, undefined, 1.097, 1, 'e']] },
  4: { CIDADE: 74, MURO: 78, tema: 'bruxas', castelo: [34.11, 50.57, -2.548], igreja: [42, 31, 1.08], aneis: [[52]], casa: 'b', portao: pecaE9('b', 'portao'), cast: pecaE9('b', 'castelo'), lug: { mercado: [284, 14.5] }, CASAS: [
    [-18.8, -10.42, 7.2, 5.8, 2.8, 2.5, 31, 'arma', 1.065],
    [19.32, 9.42, 7, 5.8, 2.8, 2.6, 33, 'arm', -2.025],
    [-9.76, 19.16, 7, 5.6, 2.7, 2.5, 35, 'poc', 2.67],
    [-19.93, 8.05, 6.8, 5.6, 2.7, 2.7, 37, 'anel', 1.955],
    [-10.75, -18.62, 6.8, 5.6, 2.7, 2.5, 39, 'depo', 0.524],
    [54.33, -39.55, 10.68, 9.0, 3.3, 3.4, 11, undefined, -0.942, 1, 'b'],
    [-66.06, 8.47, 12.36, 11.04, 3.3, 4.4, 14, undefined, 1.698, 2, 'b'],
    [56.43, 36.49, 10.68, 9.0, 3.3, 3.4, 17, undefined, -2.145, 1, 'b'],
    [12.35, -66.05, 10.68, 9.0, 3.3, 3.4, 20, undefined, -0.185, 1, 'b'],
    [-46.2, 47.97, 12.36, 11.04, 3.3, 4.4, 23, undefined, 2.375, 2, 'b'],
    [66.4, 5.15, 12.36, 11.04, 3.3, 4.4, 26, undefined, -1.648, 2, 'b'],
    [-51.44, -43.24, 10.68, 9.0, 3.3, 3.4, 29, undefined, 0.872, 1, 'b'],
    [14.68, 65.58, 10.68, 9.0, 3.3, 3.4, 32, undefined, -2.921, 1, 'b'],
    [37.13, -55.29, 12.36, 11.04, 3.3, 4.4, 35, undefined, -0.591, 2, 'b'],
    [-17.72, -64.41, 20.52, 11.28, 3.3, 4.6, 38, undefined, 0.268, 3, 'b'],
    [-62.7, -23.06, 20.52, 11.28, 3.3, 4.6, 41, undefined, 1.218, 3, 'b'],
    [-16.09, 64.83, 20.52, 11.28, 3.3, 4.6, 44, undefined, 2.898, 3, 'b'],
    [-61.69, 26.64, 10.68, 9.0, 3.3, 3.4, 47, undefined, 1.978, 1, 'b'],
    [62.87, -21.96, 12.36, 11.04, 3.3, 4.4, 50, undefined, -1.235, 2, 'b'],
    [-12.97, -38.47, 10.68, 9.0, 3.3, 3.4, 53, undefined, -2.816, 1, 'b'],
    [-16.42, 37.13, 10.68, 9.0, 3.3, 3.4, 56, undefined, -0.416, 1, 'b'],
    [-38.6, -55.0, 10.68, 9.0, 3.3, 3.4, 59, undefined, 0.612, 1, 'b'],
    [-36.4, -17.98, 10.68, 9.0, 3.3, 3.4, 62, undefined, -2.03, 1, 'b'],
    [30.24, 27.09, 10.68, 9.0, 3.3, 3.4, 65, undefined, 0.84, 1, 'b'],
    [38.01, -14.28, 10.68, 9.0, 3.3, 3.4, 68, undefined, 1.93, 1, 'b'],
    [-33.79, 22.51, 10.68, 9.0, 3.3, 3.4, 71, undefined, -0.983, 1, 'b'],
    [39.3, 10.19, 10.68, 9.0, 3.3, 3.4, 74, undefined, 1.317, 1, 'b'],
    [-40.23, 5.45, 10.68, 9.0, 3.3, 3.4, 77, undefined, -1.436, 1, 'b'],
    [9.8, 39.4, 10.68, 9.0, 3.3, 3.4, 80, undefined, 0.244, 1, 'b']] },
  5: { CIDADE: 74, MURO: 78, tema: 'dragoes', castelo: [-30.50, -52.83, 0.524], igreja: [142, 31, 1.08], aneis: [[52]], casa: 'd', portao: pecaE9('d', 'portao'), cast: pecaE9('d', 'castelo'), lug: { mercado: [284, 14.5] }, CASAS: [
    [-18.8, -10.42, 7.2, 5.8, 2.8, 2.5, 31, 'arma', 1.065],
    [19.79, -8.4, 7, 5.8, 2.8, 2.6, 33, 'arm', -1.169],
    [-9.76, 19.16, 7, 5.6, 2.7, 2.5, 35, 'poc', 2.67],
    [-19.93, 8.05, 6.8, 5.6, 2.7, 2.7, 37, 'anel', 1.955],
    [12.94, -17.17, 6.8, 5.6, 2.7, 2.5, 39, 'depo', -0.646],
    [12.14, -66.1, 10.68, 9.0, 3.3, 3.4, 11, undefined, -0.182, 1, 'd'],
    [-60.6, 27.62, 12.36, 11.04, 3.3, 4.4, 14, undefined, 1.998, 2, 'd'],
    [67.1, 3.63, 10.68, 9.0, 3.3, 3.4, 17, undefined, -1.625, 1, 'd'],
    [-12.37, -66.05, 10.68, 9.0, 3.3, 3.4, 20, undefined, 0.185, 1, 'd'],
    [15.41, 64.79, 12.36, 11.04, 3.3, 4.4, 23, undefined, -2.908, 2, 'd'],
    [38.05, -54.66, 12.36, 11.04, 3.3, 4.4, 26, undefined, -0.608, 2, 'd'],
    [-66.44, 10.11, 10.68, 9.0, 3.3, 3.4, 29, undefined, 1.722, 1, 'd'],
    [62.88, 23.71, 10.68, 9.0, 3.3, 3.4, 32, undefined, -1.931, 1, 'd'],
    [52.23, -41.32, 12.36, 11.04, 3.3, 4.4, 35, undefined, -0.901, 2, 'd'],
    [-56.51, -35.62, 20.52, 11.28, 3.3, 4.6, 38, undefined, 1.008, 3, 'd'],
    [-47.13, 47.34, 20.52, 11.28, 3.3, 4.6, 41, undefined, 2.358, 3, 'd'],
    [50.92, 43.24, 20.52, 11.28, 3.3, 4.6, 44, undefined, -2.275, 3, 'd'],
    [-28.2, 61.0, 10.68, 9.0, 3.3, 3.4, 47, undefined, 2.708, 1, 'd'],
    [61.95, -24.46, 12.36, 11.04, 3.3, 4.4, 50, undefined, -1.195, 2, 'd'],
    [-11.13, 66.27, 10.68, 9.0, 3.3, 3.4, 53, undefined, 2.975, 1, 'd'],
    [33.02, 58.53, 10.68, 9.0, 3.3, 3.4, 56, undefined, -2.628, 1, 'd'],
    [15.36, -37.58, 10.68, 9.0, 3.3, 3.4, 59, undefined, 2.754, 1, 'd'],
    [-34.16, 21.95, 10.68, 9.0, 3.3, 3.4, 62, undefined, -1.0, 1, 'd'],
    [39.33, 10.06, 10.68, 9.0, 3.3, 3.4, 65, undefined, 1.32, 1, 'd'],
    [-28.22, -29.19, 10.68, 9.0, 3.3, 3.4, 68, undefined, -2.373, 1, 'd'],
    [-14.04, 38.1, 10.68, 9.0, 3.3, 3.4, 71, undefined, -0.353, 1, 'd'],
    [29.81, -27.56, 10.68, 9.0, 3.3, 3.4, 74, undefined, 2.317, 1, 'd'],
    [-40.23, 5.45, 10.68, 9.0, 3.3, 3.4, 77, undefined, -1.436, 1, 'd']] },
  18: { CIDADE: 74, MURO: 78, tema: 'neve', castelo: [61, 0, -1.571], igreja: [270, 31, 1.08], aneis: [[52]], casa: 'n', portao: pecaE9('n', 'portao'), cast: pecaE9('n', 'castelo'), CASAS: [
    [10.09, -18.98, 7.2, 5.8, 2.8, 2.5, 31, 'arma', -0.489],
    [18.23, -11.39, 7, 5.8, 2.8, 2.6, 33, 'arm', -1.012],
    [19.93, 8.05, 7, 5.6, 2.7, 2.5, 35, 'poc', -1.955],
    [10.09, 18.98, 6.8, 5.6, 2.7, 2.7, 37, 'anel', -2.653],
    [-10.09, -18.98, 6.8, 5.6, 2.7, 2.5, 39, 'depo', 0.489],
    [52.64, 41.77, 10.68, 9.0, 3.3, 3.4, 11, undefined, -2.242, 1, 'n'],
    [11.37, -65.62, 12.36, 11.04, 3.3, 4.4, 14, undefined, -0.172, 2, 'n'],
    [-37.01, 56.09, 10.68, 9.0, 3.3, 3.4, 17, undefined, 2.558, 1, 'n'],
    [63.48, 22.04, 10.68, 9.0, 3.3, 3.4, 20, undefined, -1.905, 1, 'n'],
    [-58.58, -31.68, 12.36, 11.04, 3.3, 4.4, 23, undefined, 1.075, 2, 'n'],
    [21.8, 62.93, 12.36, 11.04, 3.3, 4.4, 26, undefined, -2.808, 2, 'n'],
    [29.12, -60.56, 10.68, 9.0, 3.3, 3.4, 29, undefined, -0.448, 1, 'n'],
    [-56.17, 36.88, 10.68, 9.0, 3.3, 3.4, 32, undefined, 2.152, 1, 'n'],
    [-11.26, 65.64, 12.36, 11.04, 3.3, 4.4, 35, undefined, 2.972, 2, 'n'],
    [58.96, -31.39, 20.52, 11.28, 3.3, 4.6, 38, undefined, -1.082, 3, 'n'],
    [-20.28, -63.65, 20.52, 11.28, 3.3, 4.6, 41, undefined, 0.308, 3, 'n'],
    [-64.92, 15.72, 20.52, 11.28, 3.3, 4.6, 44, undefined, 1.808, 3, 'n'],
    [-40.59, -53.56, 10.68, 9.0, 3.3, 3.4, 47, undefined, 0.648, 1, 'n'],
    [39.07, 53.94, 12.36, 11.04, 3.3, 4.4, 50, undefined, -2.515, 2, 'n'],
    [45.05, -49.86, 10.68, 9.0, 3.3, 3.4, 53, undefined, -0.735, 1, 'n'],
    [-66.49, -9.75, 10.68, 9.0, 3.3, 3.4, 56, undefined, 1.425, 1, 'n'],
    [25.64, 31.48, 10.68, 9.0, 3.3, 3.4, 59, undefined, 0.684, 1, 'n'],
    [13.85, -38.17, 10.68, 9.0, 3.3, 3.4, 62, undefined, 2.794, 1, 'n'],
    [-29.12, 28.29, 10.68, 9.0, 3.3, 3.4, 65, undefined, -0.8, 1, 'n'],
    [39.34, -10.02, 10.68, 9.0, 3.3, 3.4, 68, undefined, 1.82, 1, 'n'],
    [-30.73, -26.53, 10.68, 9.0, 3.3, 3.4, 71, undefined, -2.283, 1, 'n'],
    [9.93, 39.37, 10.68, 9.0, 3.3, 3.4, 74, undefined, 0.247, 1, 'n'],
    [28.4, -29.02, 10.68, 9.0, 3.3, 3.4, 77, undefined, 2.367, 1, 'n'],
    [-14.92, 37.76, 10.68, 9.0, 3.3, 3.4, 80, undefined, -0.376, 1, 'n'],
    [36.25, 18.28, 10.68, 9.0, 3.3, 3.4, 83, undefined, 1.104, 1, 'n'],
    [-11.69, -38.88, 10.68, 9.0, 3.3, 3.4, 86, undefined, -2.85, 1, 'n']] },
  19: { CIDADE: 74, MURO: 78, tema: 'areia', castelo: [-61, 0, 1.571], igreja: [90, 31, 1.08], aneis: [[52]], casa: 'a', portao: pecaE9('a', 'portao'), cast: pecaE9('a', 'castelo'), CASAS: [
    [-9.09, -19.49, 7.2, 5.8, 2.8, 2.5, 31, 'arma', 0.436],
    [-18.98, -10.09, 7, 5.8, 2.8, 2.6, 33, 'arm', 1.082],
    [-19.93, 8.05, 7, 5.6, 2.7, 2.5, 35, 'poc', 1.955],
    [10.09, 18.98, 6.8, 5.6, 2.7, 2.7, 37, 'anel', -2.653],
    [10.09, -18.98, 6.8, 5.6, 2.7, 2.5, 39, 'depo', -0.489],
    [52.64, 41.77, 10.68, 9.0, 3.3, 3.4, 11, undefined, -2.242, 1, 'a'],
    [11.37, -65.62, 12.36, 11.04, 3.3, 4.4, 14, undefined, -0.172, 2, 'a'],
    [-37.01, 56.09, 10.68, 9.0, 3.3, 3.4, 17, undefined, 2.558, 1, 'a'],
    [67.16, -2.41, 10.68, 9.0, 3.3, 3.4, 20, undefined, -1.535, 1, 'a'],
    [-58.58, -31.68, 12.36, 11.04, 3.3, 4.4, 23, undefined, 1.075, 2, 'a'],
    [21.8, 62.93, 12.36, 11.04, 3.3, 4.4, 26, undefined, -2.808, 2, 'a'],
    [29.12, -60.56, 10.68, 9.0, 3.3, 3.4, 29, undefined, -0.448, 1, 'a'],
    [-21.13, 63.79, 10.68, 9.0, 3.3, 3.4, 32, undefined, 2.822, 1, 'a'],
    [63.2, 20.99, 12.36, 11.04, 3.3, 4.4, 35, undefined, -1.891, 2, 'a'],
    [62.05, -24.73, 20.52, 11.28, 3.3, 4.6, 38, undefined, -1.192, 3, 'a'],
    [-20.28, -63.65, 20.52, 11.28, 3.3, 4.6, 41, undefined, 0.308, 3, 'a'],
    [-59.01, 31.3, 20.52, 11.28, 3.3, 4.6, 44, undefined, 2.058, 3, 'a'],
    [-40.59, -53.56, 10.68, 9.0, 3.3, 3.4, 47, undefined, 0.648, 1, 'a'],
    [39.07, 53.94, 12.36, 11.04, 3.3, 4.4, 50, undefined, -2.515, 2, 'a'],
    [50.25, -44.61, 10.68, 9.0, 3.3, 3.4, 53, undefined, -0.845, 1, 'a'],
    [-38.2, -13.75, 10.68, 9.0, 3.3, 3.4, 56, undefined, -1.916, 1, 'a'],
    [25.64, 31.48, 10.68, 9.0, 3.3, 3.4, 59, undefined, 0.684, 1, 'a'],
    [13.85, -38.17, 10.68, 9.0, 3.3, 3.4, 62, undefined, 2.794, 1, 'a'],
    [-29.12, 28.29, 10.68, 9.0, 3.3, 3.4, 65, undefined, -0.8, 1, 'a'],
    [37.86, -14.66, 10.68, 9.0, 3.3, 3.4, 68, undefined, 1.94, 1, 'a'],
    [-29.09, -28.33, 10.68, 9.0, 3.3, 3.4, 71, undefined, -2.343, 1, 'a'],
    [9.93, 39.37, 10.68, 9.0, 3.3, 3.4, 74, undefined, 0.247, 1, 'a'],
    [28.4, -29.02, 10.68, 9.0, 3.3, 3.4, 77, undefined, 2.367, 1, 'a'],
    [-39.39, 9.83, 10.68, 9.0, 3.3, 3.4, 80, undefined, -1.326, 1, 'a'],
    [-13.78, 38.19, 10.68, 9.0, 3.3, 3.4, 83, undefined, -0.346, 1, 'a'],
    [-11.69, -38.88, 10.68, 9.0, 3.3, 3.4, 86, undefined, -2.85, 1, 'a']] },
};
import * as T from 'three';
const S = Math.sin, C = Math.cos;
/** pedra de runas: laje alta com sinais acesos */
const runaG = (k, { pc, L, cx, pedraG }, luz = 0x5ad8ff) => { const h = 2.1 + (k % 3) * .35, g = new T.CylinderGeometry(.3, .52, h, 7, 5).scale(1.25, 1, .62), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), q = 1 + S(y * 3.1 + k * 2 + p.getX(i) * 4) * .07; p.setX(i, p.getX(i) * q + (y > 0 ? S(k) * .08 : 0)); p.setZ(i, p.getZ(i) * q); } g.computeVertexNormals(); const l = [pc(g.translate(0, h / 2 - .1, 0), L.rocha, 1.6, 0xb4bcc6, 1), pc(pedraG(.42, k + 3).translate(.4, .1, .3), L.rocha, 1.4, 0xa8b0b8, 1)]; const risco = (x, y, a, c = .34) => l.push(pc(new T.BoxGeometry(.045, c, .05).rotateZ(a).translate(x, y, .37 - y * .055), L.luz, 1, luz)); for (let i = 0; i < 3; i++) { const y = .7 + i * .52, f = (k * 3 + i * 5) % 4; risco(0, y, 0, .4); if (f === 0) { risco(.09, y + .1, .8, .2); risco(.09, y - .06, .8, .2); } else if (f === 1) { risco(.08, y + .12, -.8, .22); risco(-.08, y + .12, .8, .22); } else if (f === 2) { risco(.09, y + .08, -.8, .2); risco(.09, y - .08, .8, .2); } else risco(0, y, .9, .34); } return l; };
/** totem com cabeça de dragão entalhada e escudos */
const totemG = (k, { pc, L, cx, cil }) => { const l = [pc(cil(.3, .42, 4.4, 9), L.madeira, 1.4, 0x7a5232), pc(cil(.5, .56, .3, 9), L.muro, 1.2, 0xb8c0c8)]; for (let i = 0; i < 4; i++) l.push(pc(new T.TorusGeometry(.37 - i * .02, .06, 6, 14).rotateX(1.571).translate(0, .9 + i * .85, 0), L.ouro, 1, 0xe0b860)); const q = (g, c, m = L.madeira) => l.push(pc(g, m, 1.2, c)); q(new T.SphereGeometry(.46, 12, 9).scale(.8, .85, 1.1).translate(0, 4.6, .12), 0x8a5a34); q(new T.ConeGeometry(.3, .95, 8).rotateX(1.571).scale(.8, .75, 1).translate(0, 4.52, .8), 0x8a5a34); for (const s of [-1, 1]) { q(new T.ConeGeometry(.1, .8, 6).rotateX(-1).translate(s * .22, 5.05, -.3), 0xe8dcc0, L.osso); q(new T.OctahedronGeometry(.085).translate(s * .3, 4.74, .42), 0xffc840, L.luz); q(new T.ConeGeometry(.045, .16, 5).rotateX(3.14).translate(s * .12, 4.3, 1), 0xf4ecd8, L.osso); } for (const [a, c] of [[0, 0x2c5a72], [2.1, 0x9a3a2a], [4.2, 0xd8a83a]]) { const y = 1.75 + a * .3; l.push(pc(new T.CylinderGeometry(.42, .42, .07, 18).rotateX(1.571).translate(0, y, .43).rotateY(a), L.pano, 1, c), pc(new T.TorusGeometry(.42, .04, 6, 20).translate(0, y, .46).rotateY(a), L.ferro, 1, 0xb8bcc8), pc(new T.SphereGeometry(.1, 9, 7).translate(0, y, .48).rotateY(a), L.ouro, 1, 0xe8c070)); } return l; };
const presaG = ({ pc, L }, h = 3.4, inc = 1, cor = 0xf0e4c4) => { const c = new T.CatmullRomCurve3([[0, 0, 0], [.55 * inc, h * .35, 0], [.6 * inc, h * .7, 0], [.05 * inc, h, 0]].map((q) => new T.Vector3(...q))), g = new T.TubeGeometry(c, 14, .3, 8), p = g.attributes.position, uv = g.attributes.uv, v = new T.Vector3; for (let i = 0; i < p.count; i++) { const u = uv.getX(i), q = c.getPointAt(Math.min(1, Math.max(0, u))); v.fromBufferAttribute(p, i).sub(q).multiplyScalar(1 - u * .93).add(q); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return pc(g, L.osso, 1.1, cor); };
const cavG = ({ pc, L }, e = 1) => { const o = (g, c = 0xf0e4c8, m = L.osso) => pc(g.scale(e, e, e), m, 1, c), l = [o(new T.SphereGeometry(.5, 14, 10).scale(1, .92, 1.12).translate(0, .62, -.05)), o(new T.BoxGeometry(.5, .34, .5, 2, 2, 2).translate(0, .24, .34))]; for (const s of [-1, 1]) { l.push(o(new T.SphereGeometry(.14, 9, 7).translate(s * .2, .58, .45), 0x120c0a, L.neve), o(new T.OctahedronGeometry(.05).translate(s * .2, .58, .56), 0xff7a20, L.luz), o(new T.ConeGeometry(.12, 1, 7).rotateZ(-s * 1.2).translate(s * .78, .95, 0), 0xd8c49a), o(new T.ConeGeometry(.07, .5, 6).rotateZ(-s * .3).translate(s * 1.2, 1.3, 0), 0xc8b088)); for (let i = 0; i < 3; i++) l.push(o(new T.ConeGeometry(.045, .17, 5).rotateX(3.14).translate(s * (.06 + i * .08), .04, .56))); } return l; };
const cogG = ({ pc, L, cil }, k = 0, luz = 0) => { const l = []; for (let i = 0; i < 4; i++) { const a = i * 1.9 + k, r = i ? .42 : 0, h = (i ? .35 : .8) + (i % 3) * .14, w = (i ? .26 : .5), x = S(a) * r, z = C(a) * r; l.push(pc(cil(w * .22, w * .32, h, 8, x, 0, z), L.osso, 1, 0xf4ecd8), pc(new T.SphereGeometry(w, 14, 8, 0, 6.283, 0, 1.6).scale(1, .72, 1).translate(x, h - .03, z), luz ? L.luz : L.pano, 1, luz || [0xd8342a, 0x9a4ad0, 0xe88a2a][(k + i) % 3])); for (let j = 0; j < 5; j++) { const b = j * 1.26 + i, q = w * .62; l.push(pc(new T.SphereGeometry(w * .13, 6, 5).scale(1, .5, 1).translate(x + S(b) * q, h + w * .52, z + C(b) * q), L.neve, 1, 0xffffff)); } } return l; };
const criG = ({ pc, L, pedraG }, k = 0, cor = 0x7ae8ff) => { const l = [pc(pedraG(.5, k + 2, 1).scale(1.2, .5, 1).translate(0, .06, 0), L.rocha, 1.4, 0xa098b8, 1)]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + k, h = i ? .6 + (i % 3) * .3 : 1.7, r = i ? .34 : 0; l.push(pc(new T.OctahedronGeometry(.2).scale(.75, h * 2.4, .75).rotateX(i ? .35 : 0).rotateY(a).translate(S(a) * r, h * .45 + .15, C(a) * r), L.luz, 1, i % 2 ? cor : 0xc8a0ff)); } return l; };
const aboG = ({ pc, L, cil }, k = 0) => [0, 1, 2].flatMap((i) => { const a = i * 2.1 + k, r = i ? .52 : 0, e = i ? .28 : .42, x = S(a) * r, z = C(a) * r, l = [0, 1, 2, 3, 4, 5, 6].map((j) => pc(new T.SphereGeometry(e * .55, 9, 7).scale(1, 1.35, 1).translate(x + S(j * .9) * e * .5, e * .72, z + C(j * .9) * e * .5), L.pano, 1, i % 2 ? 0xe07a1a : 0xf0922a)); l.push(pc(cil(.03, .05, .2, 6, x, e * 1.3, z), L.madeira, 1, 0x5a7a34)); if (!i) for (const s of [-1, 1]) l.push(pc(new T.ConeGeometry(.08, .12, 3).translate(s * .14, e * .85, z + e * 1.03), L.luz, 1, 0xffd040)); return l; });
const caldG = ({ pc, L, cil }, e = 1, cor = 0x6aff5a) => { const o = (g, m, c) => pc(g.scale(e, e, e), m, 1, c), l = [o(new T.LatheGeometry([[0, .25], [.7, .3], [1.15, .75], [1.2, 1.2], [.98, 1.62], [1.14, 1.74], [.98, 1.76], [.9, 1.6]].map(([x, y]) => new T.Vector2(x, y)), 26), L.ferro, 0x8a8c98), o(new T.CircleGeometry(.96, 26).rotateX(-1.571).translate(0, 1.6, 0), L.luz, cor)]; for (let i = 0; i < 3; i++) l.push(o(new T.CylinderGeometry(.1, .15, .5, 7).translate(S(i * 2.09) * .75, .2, C(i * 2.09) * .75), L.ferro, 0x7a7c88)); for (let i = 0; i < 9; i++) l.push(o(new T.SphereGeometry(.07 + (i % 3) * .05, 9, 7).translate(S(i * 2.4) * (.2 + i * .07), 1.64, C(i * 2.4) * (.2 + i * .07)), L.luz, i % 2 ? 0xb8ff8a : cor)); for (let i = 0; i < 5; i++) l.push(o(new T.ConeGeometry(.14, .6, 6).translate(S(i * 1.26) * .5, .28, C(i * 1.26) * .5), L.luz, i % 2 ? 0xff7a20 : 0xffb040)); for (const s of [-1, 1]) l.push(o(new T.TorusGeometry(.2, .05, 6, 14).translate(s * 1.28, 1.3, 0), L.ouro, 0xd8b060)); return l; };
/** estandarte do povo */ const estG = ({ pc, L, cil, cx }, cor, sinal = 0) => { const l = [pc(cil(.07, .1, 4.4, 8), L.madeira, 1, 0x6a4a30), pc(cil(.05, .05, 1.7, 7).rotateZ(1.571).translate(.85, 4.1, 0), L.madeira, 1, 0x6a4a30), pc(new T.PlaneGeometry(1.4, 2.3, 4, 5).translate(0, 2.9, .09), L.pano, 1, cor), pc(new T.PlaneGeometry(1.4, 2.3, 4, 5).rotateY(3.1416).translate(0, 2.9, .05), L.pano, 1, cor), pc(new T.ConeGeometry(.09, .4, 6).translate(0, 4.6, 0), L.ouro, 1, 0xe8c070)]; if (sinal === 1) l.push(...cavG({ pc, L }, .5).map((g) => g.translate(0, 2.75, .16))); else if (sinal === 2) l.push(pc(new T.TorusGeometry(.36, .08, 6, 20, 4.2).rotateZ(-.5).translate(0, 3, .12), L.ouro, 1, 0xf0f0ff)); else l.push(pc(new T.OctahedronGeometry(.3).scale(1, 1.4, .3).translate(0, 3, .12), L.ouro, 1, 0xe8c070)); return l; };
const anelP = (l, { pc, L, pedraG }, r, n, cor, e = .46) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; l.push(pc(pedraG(e + (i % 3) * .1, i + 1).scale(1, .8, 1).translate(S(a) * r, .16, C(a) * r), L.rocha, 1.5, cor, 1)); } };
/** praça dos orcs: roda de luta cercada de presas gigantes, caveira no alto e braseiros */
function pracaO9(K) { const { ob, bloq, fogo, junta, pc, cx, cil, L, pedraG } = K, l = []; l.push(pc(new T.CylinderGeometry(3.5, 3.6, .14, 34).translate(0, .06, 0), L.terra || L.rocha, 1.2, 0xc89868)); anelP(l, K, 3.7, 20, 0xc08a70, .4); l.push(pc(new T.CylinderGeometry(1, 1.25, .5, 9).translate(0, .3, 0), L.rocha, 1.4, 0xb07a62, 1), pc(new T.CylinderGeometry(.74, .9, .4, 9).translate(0, .72, 0), L.rocha, 1.4, 0xc08a70, 1), ...cavG(K, 1.7).map((g) => g.translate(0, .9, 0))); for (let i = 0; i < 6; i++) { const a = i * 1.047; l.push(pc(new T.ConeGeometry(.09, 1.3, 6).rotateX(.5).translate(0, .75, 1.25).rotateY(a + .5), L.madeira, 1, 0x9a6a40)); } ob(junta(l), 0, 0); bloq(0, 0, 1.5);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, x = S(a) * 8.7, z = C(a) * 8.7; ob(junta([presaG(K, 4.2, 1, i % 2 ? 0xf4e8cc : 0xe8d8b4), pc(pedraG(.55, i + 1).scale(1, .7, 1), L.rocha, 1.4, 0xb07a62, 1), pc(new T.TorusGeometry(.34, .07, 6, 14).rotateX(1.571).translate(.2, .55, 0), L.ferro, 1, 0x9a9aa4)]), x, z, a + 1.571); bloq(x, z, .6); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, x = S(a) * 6.3, z = C(a) * 6.3; ob(junta([pc(cil(.1, .14, 1.2, 7), L.ferro, 1, 0x8a8a94), pc(new T.CylinderGeometry(.5, .28, .4, 9, 1, true).translate(0, 1.35, 0), L.ferro, 1, 0x9a9aa4), pc(new T.CylinderGeometry(.44, .44, .06, 9).translate(0, 1.42, 0), L.luz, 1, 0xff6a20)]), x, z, a, .5); fogo(x, 1.6, z, 1.7); }
  for (const s of [-1, 1]) { const x = s * 7.4, z = -7.2; ob(junta(estG(K, s > 0 ? 0xb02a20 : 0x2a2420, 1)), x, z, Math.atan2(-x, -z)); bloq(x, z, .4); } }
/** praça dos elfos negros: poço da lua, com água de luz, arcos de prata e cristais */
function pracaE9(K) { const { ob, bloq, fogo, junta, pc, cx, cil, L } = K, l = []; l.push(pc(new T.CylinderGeometry(3.1, 3.3, .22, 40).translate(0, .1, 0), L.muro, 1.4, 0xb8a8d8), pc(new T.TorusGeometry(2.3, .24, 9, 44).rotateX(1.571).translate(0, .52, 0), L.muro, 1.2, 0xd0c4ec), pc(new T.CylinderGeometry(2.3, 2.5, .42, 40, 1, true).translate(0, .3, 0), L.muro, 1.2, 0xb8a8d8), pc(new T.CircleGeometry(2.15, 40).rotateX(-1.571).translate(0, .46, 0), L.luz, 1, 0x3a5ac8), pc(new T.CircleGeometry(1.3, 32).rotateX(-1.571).translate(0, .47, 0), L.luz, 1, 0x7aa0f0), pc(new T.CircleGeometry(.6, 26).rotateX(-1.571).translate(0, .48, 0), L.luz, 1, 0xd8e8ff)); /* a lua de prata sobre a água */ l.push(pc(cil(.12, .3, 2.2, 10, 0, .4, 0), L.ouro, 1, 0xe0e4f4), pc(new T.TorusGeometry(.95, .17, 9, 36, 4.3).rotateZ(-.58).translate(0, 3.5, 0), L.luz, 1, 0xe8ecff), pc(new T.OctahedronGeometry(.24).scale(1, 1.6, 1).translate(.12, 3.5, 0), L.luz, 1, 0x7ae8ff)); for (let i = 0; i < 8; i++) { const a = i * .785; l.push(pc(new T.OctahedronGeometry(.12).scale(.8, 1.8, .8).translate(S(a) * 2.3, .92, C(a) * 2.3), L.luz, 1, i % 2 ? 0x7ae8ff : 0xc8a0ff)); } ob(junta(l), 0, 0); bloq(0, 0, 2.9); fogo(0, -9, 0, .01);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52, x = S(a) * 8.7, z = C(a) * 8.7; ob(junta(criG(K, i, i % 2 ? 0x7ae8ff : 0xd890ff)), x, z, a, .75, 1.15); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, x = S(a) * 5.4, z = C(a) * 5.4; ob(junta([pc(new T.TorusGeometry(.95, .13, 7, 20, 3.1416).scale(1, .62, 1).translate(0, 0, .35), L.muro, 1, 0xc8bce4), pc(cx(1.9, .12, .56, 0, .5, 0), L.muro, 1, 0xd8d0f0), ...[-.7, .7].map((s) => pc(cil(.12, .16, .5, 8, s, 0, 0), L.muro, 1, 0xb8a8d8))]), x, z, a + 3.1416, .75); }
  for (const s of [-1, 1]) { const x = s * 7.4, z = -7.2; ob(junta(estG(K, s > 0 ? 0x4a3a9a : 0x2a2050, 2)), x, z, Math.atan2(-x, -z)); bloq(x, z, .4); } }
/** praça das bruxas: o caldeirão gigante, roda de cogumelos, abóboras e vassouras */
function pracaB9(K) { const { ob, bloq, fogo, junta, pc, cx, cil, L } = K, l = [...caldG(K, 1.55)]; anelP(l, K, 2.5, 16, 0x9aa088, .36); for (const s of [-1, 1]) l.push(pc(cil(.12, .16, 5, 8).rotateZ(-s * .32).translate(s * 2.6, .1, 0), L.madeira, 1.2, 0x7a5a40)); l.push(pc(cil(.1, .1, 2.2, 8).rotateZ(1.571).translate(1.1, 4.75, 0), L.madeira, 1, 0x7a5a40), pc(cil(.03, .03, 1.7, 6, 0, 3, 0), L.ferro, 1, 0x9a9aa4)); ob(junta(l), 0, 0); bloq(0, 0, 2.7); fogo(1.1, .5, .8, 1.5); fogo(-1, .5, -.8, 1.5);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .45, x = S(a) * 8.6, z = C(a) * 8.6; ob(junta(cogG(K, i)), x, z, a, .8, 1.25); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, x = S(a) * 5.6, z = C(a) * 5.6; ob(junta(i % 2 ? aboG(K, i) : [pc(cil(.3, .34, .5, 10), L.casca, 1.2, 0x8a6444), pc(cil(.3, .3, .04, 12, 0, .5, 0), L.madeira, 1, 0xd8b080), ...[0, 1, 2].map((q) => pc(cil(.05, .08, .22, 8, S(q * 2.1) * .15, .54, C(q * 2.1) * .15), L.luz, 1, [0xff5a78, 0x5ad8ff, 0xc06aff][q]))]), x, z, a, .7); }
  for (const s of [-1, 1]) { const x = s * 7.4, z = -7.2; ob(junta(estG(K, s > 0 ? 0x6a2a8a : 0x3a6a3a)), x, z, Math.atan2(-x, -z)); bloq(x, z, .4); } }
/** ovo de dragão: casca de escamas, com rachaduras de brasa */
const ovoG = ({ pc, L }, e = 1, cor = 0xc8702a, k = 0) => { const g = new T.SphereGeometry(.62, 22, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), q = 1 + .035 * Math.abs(S(a * 7 + Math.floor(y * 9) * .45)) - (y > 0 ? y * .22 : 0); p.setXYZ(i, p.getX(i) * q, y * 1.35, p.getZ(i) * q); } g.computeVertexNormals(); const l = [pc(g.translate(0, .8, 0).scale(e, e, e), L.neve, 1, cor)]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + k; l.push(pc(new T.BoxGeometry(.035, .42, .05).rotateZ(S(i * 3) * .7).translate(0, .85 + (i % 3) * .24, .6 - (i % 3) * .07).rotateY(a).scale(e, e, e), L.luz, 1, 0xffa030)); } return l; };
/** coluna com garra de dragão segurando fogo */
const garraG = ({ pc, L, cil }) => { const l = [pc(cil(.42, .52, .4, 8), L.rocha, 1.2, 0x6a5a58), pc(cil(.26, .34, 2.4, 9, 0, .3, 0), L.muro, 1.2, 0xe8c890), pc(cil(.38, .28, .3, 9, 0, 2.6, 0), L.ouro, 1, 0xe0a848)]; for (let i = 0; i < 5; i++) { const c = new T.CatmullRomCurve3([[0, 0, .3], [0, .5, .62], [0, 1, .42]].map((q) => new T.Vector3(...q))); l.push(pc(new T.TubeGeometry(c, 8, .075, 6).translate(0, 2.85, 0).rotateY(i * 1.257), L.ouro, 1, 0xc08838)); } l.push(pc(new T.SphereGeometry(.32, 12, 9).translate(0, 3.25, 0), L.luz, 1, 0xff8a28)); return l; };
/** praça dos dragões: o ninho sagrado, com os três ovos, garras com fogo e bandeiras de ouro */
function pracaD9(K) { const { ob, bloq, fogo, junta, pc, cx, cil, L, pedraG } = K, l = []; for (const [r, h, y, c] of [[3.5, .24, .12, 0xd8b078], [2.8, .24, .36, 0xe8c890], [2.1, .24, .6, 0xf0d8a8]]) l.push(pc(new T.CylinderGeometry(r, r + .1, h, 32).translate(0, y, 0), L.muro, 1.4, c)); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 1.35 + (i % 4) * .13; l.push(pc(cil(.05, .08, 1.5, 6).rotateZ(1.35 + S(i) * .15).translate(.7, 0, 0).rotateY(a).translate(S(a) * r * .55, .74 + (i % 5) * .1, C(a) * r * .55), L.casca, 1.1, i % 3 ? 0x8a6444 : 0x6a4a34)); } l.push(...ovoG(K, 1.35, 0xc8482a).map((g) => g.translate(0, .75, -.3)), ...ovoG(K, 1.05, 0xd8a030, 1).map((g) => g.translate(.85, .75, .45)), ...ovoG(K, .95, 0x3a8a7a, 2).map((g) => g.translate(-.8, .75, .5))); ob(junta(l), 0, 0); bloq(0, 0, 3.2); fogo(0, 1.1, 1.6, .8);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52, x = S(a) * 8.6, z = C(a) * 8.6; ob(junta(garraG(K)), x, z, a, .7); fogo(x, 3.5, z, 1.5); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, x = S(a) * 5.7, z = C(a) * 5.7; ob(junta([pc(cx(2, .14, .6, 0, .48, 0), L.muro, 1, 0xf0d8a8), ...[-.75, .75].map((s) => pc(cil(.18, .24, .48, 6, s, 0, 0), L.rocha, 1.1, 0x7a6660))]), x, z, a, .75); }
  for (const s of [-1, 1]) { const x = s * 7.4, z = -7.2; ob(junta(estG(K, s > 0 ? 0xb8242a : 0xc88a20)), x, z, Math.atan2(-x, -z)); bloq(x, z, .4); } }
/** arara de peixes secando */ const varalG = ({ pc, L, cil }) => [...[-1.4, 1.4].flatMap((s) => [-1, 1].map((k) => pc(cil(.06, .08, 2.5, 7).rotateX(k * .3).translate(s, 0, -k * .36), L.madeira, 1, 0x8a6a4c))), pc(cil(.05, .05, 3.3, 7).rotateZ(1.571).translate(1.65, 2.25, 0), L.madeira, 1, 0x8a6a4c), ...[-1.1, -.66, -.22, .22, .66, 1.1].flatMap((x, i) => [pc(new T.SphereGeometry(.16, 9, 7).scale(.45, 2.1, 1).translate(x, 1.8, 0), L.neve, 1, i % 2 ? 0x8ab0c8 : 0xd89a80), pc(new T.ConeGeometry(.15, .25, 4).scale(.35, 1, 1).translate(x, 1.4, 0), L.neve, 1, i % 2 ? 0x6a90a8 : 0xb87a64)])];
/** iglu pequeno, com luz lá dentro */ const igluG = ({ pc, L }, e = 1) => { const o = (g, m, c) => pc(g.scale(e, e, e), m, 1.4, c); return [o(new T.SphereGeometry(1.5, 22, 9, 0, 6.283, 0, 1.571).scale(1, .86, 1), L.muro, 0xf0f9ff), o(new T.CylinderGeometry(.62, .62, 1, 14, 1, true, Math.PI, Math.PI).rotateX(1.571).rotateZ(Math.PI).translate(0, .05, 1.65), L.muro, 0xe2f2ff), o(new T.CircleGeometry(.56, 14).translate(0, .08, 1.5), L.luz, 0xff9a40), o(new T.TorusGeometry(1.52, .17, 6, 24).rotateX(1.571), L.neve, 0xffffff)]; };
/** praça do Povo da Neve: a fogueira que nunca apaga, numa bacia de gelo, cercada pelas costelas da baleia antiga */
function pracaN9(K) { const { ob, bloq, fogo, junta, pc, cx, cil, L, pedraG } = K, l = []; for (const [r, h, y, c] of [[3.4, .24, .12, 0xc4e2f6], [2.7, .24, .36, 0xe0f2ff]]) l.push(pc(new T.CylinderGeometry(r, r + .1, h, 8).translate(0, y, 0), L.muro, 1.4, c)); l.push(pc(new T.LatheGeometry([[0, .5], [1, .5], [1.6, .95], [1.8, 1.35], [1.55, 1.35], [1.3, 1.05]].map(([x, y]) => new T.Vector2(x, y)), 8), L.neve, 1, 0x8accf0), pc(new T.CircleGeometry(1.4, 16).rotateX(-1.571).translate(0, 1.12, 0), L.rocha, 1, 0x2c2622)); for (let i = 0; i < 6; i++) l.push(pc(cil(.1, .13, 1.7, 7).rotateZ(.95).translate(.72, 1.05, 0).rotateY(i * 1.047), L.casca, 1.2, 0x6a4a34)); for (let i = 0; i < 12; i++) l.push(pc(new T.IcosahedronGeometry(.12, 0).translate(S(i * 2.4) * (.25 + (i % 4) * .28), 1.18, C(i * 2.4) * (.25 + (i % 4) * .28)), L.luz, 1, i % 3 ? 0xff5a18 : 0xffb040)); for (let i = 0; i < 8; i++) l.push(pc(new T.OctahedronGeometry(.2).scale(.8, 2.2, .8).translate(S(i * .785 + .39) * 2.95, .8, C(i * .785 + .39) * 2.95), L.luz, 1, i % 2 ? 0x7fe0ff : 0xc8f0ff)); ob(junta(l), 0, 0); bloq(0, 0, 3); fogo(0, 1.5, 0, 2.6); fogo(.45, 1.3, .35, 1.7); fogo(-.5, 1.3, -.25, 1.7);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, x = S(a) * 8.8, z = C(a) * 8.8; ob(junta([presaG(K, 6.2, 2.2, i % 2 ? 0xf6eedc : 0xeae0c8), pc(pedraG(.6, i + 1).scale(1, .6, 1), L.neve, 1.4, 0xf4fbff, 1)]), x, z, a + 1.571); bloq(x, z, .6); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, x = S(a) * 5.6, z = C(a) * 5.6; ob(junta([pc(cx(2, .42, .62, 0, 0, 0), L.neve, 1.3, 0xb4dcf4), pc(cx(1.85, .12, .7, 0, .42, 0), L.pano, 1, [0x8a6a50, 0xd8d0c4, 0x6a5444, 0xa89078][i])]), x, z, a, .75); }
  for (const s of [-1, 1]) { const x = s * 6.9, z = -8.2; ob(junta(estG(K, s > 0 ? 0x23507e : 0x4a8ab0, 2)), x, z, Math.atan2(-x, -z)); bloq(x, z, .4); } }
/** tamareira */ const palmG = ({ pc, L }, h = 5, k = 0) => { const t = [S(k) * 1.1, h, C(k) * 1.1], c = new T.CatmullRomCurve3([[0, -.2, 0], [t[0] * .25, h * .5, t[2] * .25], t].map((q) => new T.Vector3(...q))), l = [pc(new T.TubeGeometry(c, 12, .2, 7), L.casca, 1.2, 0xb09068)]; for (let i = 0; i < 9; i++) { const g = new T.PlaneGeometry(.8, 3.2, 2, 6).translate(0, 1.6, 0), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j), u = y / 3.2, x = p.getX(j) * (1 - u * .75); p.setXYZ(j, x, S(u * 2.4) * .9 - u * u * 1.2 - Math.abs(x) * .4, y * .92); } g.computeVertexNormals(); const n = g.toNonIndexed ? g : g; l.push(pc(n.rotateY(i * .698 + k).translate(...t), L.reboco, 1, i % 2 ? 0x5a9a3c : 0x78b850)); } for (let i = 0; i < 4; i++) l.push(pc(new T.SphereGeometry(.17, 7, 5).translate(t[0] + C(i * 1.6) * .28, h - .25, t[2] + S(i * 1.6) * .28), L.madeira, 1, 0x9a5a28)); return l; };
/** jarros de barro */ const jarroG = ({ pc, L }, k = 0) => [0, 1, 2].flatMap((i) => { const e = i ? .62 : 1, a = i * 2.1 + k, x = S(a) * (i ? .62 : 0), z = C(a) * (i ? .62 : 0); return [pc(new T.LatheGeometry([[0, 0], [.24, .02], [.42, .4], [.36, .74], [.17, .95], [.24, 1.1], [.16, 1.1]].map(([u, v]) => new T.Vector2(u * e, v * e)), 16).translate(x, 0, z), L.reboco, 1.2, [0xc87848, 0xe0a870, 0x4ab0b0][(i + k) % 3])]; });
/** tapetes à venda, enrolados e esticados */ const tapG = ({ pc, L, cx, cil }) => [...[-1.2, 1.2].map((s) => pc(cil(.06, .08, 2.1, 7, s, 0, 0), L.madeira, 1, 0x9a6c44)), pc(cil(.05, .05, 2.7, 7).rotateZ(1.571).translate(1.35, 2.05, 0), L.madeira, 1, 0x9a6c44), pc(cx(1.05, 1.6, .05, -.58, .42, 0), L.pano, 1, 0xb8302a), pc(cx(.5, 1.1, .07, -.58, .66, 0), L.pano, 1, 0xffc860), pc(cx(1.05, 1.6, .05, .58, .42, 0), L.pano, 1, 0x1a7a80), pc(cx(.5, 1.1, .07, .58, .66, 0), L.pano, 1, 0xf4e4b8), ...[0, 1, 2].map((i) => pc(cil(.15, .15, 1.5, 10).rotateZ(1.571).translate(.75, .16 + (i > 1 ? .26 : 0), .5 + (i > 1 ? .16 : i * .32)), L.pano, 1, [0x8a2a5a, 0xd8882a, 0x2a5a9a][i]))];
/** estátua de escaravelho de ouro num pedestal */ const escaG = ({ pc, L, cx }) => { const o = (g) => pc(g, L.ouro, 1, 0xffd070), l = [pc(cx(1, .9, 1, 0, 0, 0), L.muro, 1.2, 0xf0d0a0), pc(cx(1.2, .18, 1.2, 0, .9, 0), L.muro, 1.2, 0xfff0d0), o(new T.SphereGeometry(.42, 14, 10).scale(1, .62, 1.3).translate(0, 1.3, 0)), o(new T.SphereGeometry(.24, 10, 8).translate(0, 1.32, .55)), pc(new T.SphereGeometry(.2, 12, 9).translate(0, 1.75, .15), L.luz, 1, 0x4ae0e0)]; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) l.push(o(new T.BoxGeometry(.5, .06, .07).rotateZ(-s * .35).translate(s * .5, 1.2, -.3 + i * .32))); return l; };
/** praça das Areias: o oásis da cidade, com espelho de água, obelisco de ouro no meio, tamareiras e tapetes */
function pracaA9(K) { const { ob, bloq, fogo, junta, pc, cx, cil, L, pedraG } = K, l = []; for (const [r, h, y, c] of [[3.9, .22, .11, 0xe0b47c], [3.4, .3, .36, 0xf4d8a8]]) l.push(pc(new T.CylinderGeometry(r, r + .1, h, 16).translate(0, y, 0), L.muro, 1.4, c)); l.push(pc(new T.TorusGeometry(3.05, .26, 8, 32).rotateX(1.571).translate(0, .62, 0), L.muro, 1.2, 0xffe8c0), pc(new T.CircleGeometry(2.95, 32).rotateX(-1.571).translate(0, .56, 0), L.luz, 1, 0x1a8a98), pc(new T.RingGeometry(1.5, 1.62, 32).rotateX(-1.571).translate(0, .575, 0), L.luz, 1, 0x6ad8dc), pc(new T.RingGeometry(2.3, 2.38, 32).rotateX(-1.571).translate(0, .575, 0), L.luz, 1, 0x4ab8c0)); l.push(pc(cx(1.7, .6, 1.7, 0, .4, 0), L.muro, 1.2, 0xf4d8a8), pc(new T.CylinderGeometry(.42, .7, 4.6, 4).rotateY(.785).translate(0, 3.3, 0), L.muro, 1.6, 0xffe4b4), pc(new T.ConeGeometry(.62, .95, 4).rotateY(.785).translate(0, 6.05, 0), L.ouro, 1, 0xffd060)); for (let i = 0; i < 4; i++) for (const y of [1.9, 2.8, 3.7, 4.6]) l.push(pc(new T.OctahedronGeometry(.13).scale(1, 1.3, .4).translate(0, y, .69 - (y - 1) * .062).rotateY(i * 1.571), L.luz, 1, y > 3 ? 0xffc040 : 0x4ae0e0)); for (let i = 0; i < 7; i++) { const a = i * .9 + .3; l.push(pc(new T.CircleGeometry(.24, 10, .4, 5.4).rotateX(-1.571).translate(S(a) * 2.45, .59, C(a) * 2.45), L.reboco, 1, 0x4a9a50)); if (i % 2) l.push(pc(new T.SphereGeometry(.1, 7, 5).translate(S(a) * 2.45, .68, C(a) * 2.45), L.pano, 1, 0xf080b0)); } ob(junta(l), 0, 0); bloq(0, 0, 3.6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52, x = S(a) * 8.8, z = C(a) * 8.8; ob(junta(palmG(K, 4.6 + (i % 3) * .7, i * 2)), x, z, 0, .45); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, x = S(a) * 6, z = C(a) * 6; ob(junta([pc(cx(2, .42, .66, 0, 0, 0), L.muro, 1.3, 0xf0d0a0), pc(cx(1.85, .12, .74, 0, .42, 0), L.pano, 1, [0xb8302a, 0x1a7a80, 0xd8882a, 0x8a2a5a][i])]), x, z, a, .75); }
  for (const s of [-1, 1]) { const x = s * 6.6, z = -8.6; ob(junta([pc(cil(.12, .2, 2.4, 8), L.ouro, 1, 0xffd070), pc(cil(.55, .22, .36, 10, 0, 2.4, 0), L.ouro, 1, 0xffd070)]), x, z, 0, .35); fogo(x, 2.85, z, 1.6); ob(junta(estG(K, s > 0 ? 0xb8302a : 0x1a7a80)), s * 8.4, -6, Math.atan2(-s * 8.4, 6)); } }
/** a praça do povo desta cidade */
export const praca9c = (tema, K) => ({ trolls: pracaT9, orcs: pracaO9, elfos: pracaE9, bruxas: pracaB9, dragoes: pracaD9, neve: pracaN9, areia: pracaA9 }[tema] || pracaT9)(K);
/** a praça dos trolls: fogueira grande no meio, roda de pedras de runas, bancos de tronco, totens e o caldeirão da festa */
function pracaT9(K) { const { ob, bloq, fogo, junta, pc, cx, cil, L, pedraG } = K, l = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; l.push(pc(pedraG(.46 + (i % 3) * .1, i + 1).scale(1, .8, 1).translate(S(a) * 2.15, .16, C(a) * 2.15), L.rocha, 1.5, 0xaab2bc, 1)); } l.push(pc(new T.CylinderGeometry(1.95, 1.95, .08, 24).translate(0, .06, 0), L.cinza || L.rocha, 1.2, 0x2c2622)); for (let i = 0; i < 7; i++) { const a = i * .9; l.push(pc(cil(.14, .17, 2.3, 7).rotateZ(1.05).translate(1.02, .1, 0).rotateY(a), L.casca, 1.2, 0x6a4a34)); } for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .3 + (i % 5) * .28; l.push(pc(new T.IcosahedronGeometry(.13, 0).translate(S(a) * r, .14, C(a) * r), L.luz, 1, i % 3 ? 0xff5a18 : 0xffb040)); } for (const [x, y, z, h, c] of [[0, .2, 0, 2.1, 0xffb040], [.45, .15, .2, 1.4, 0xff7a20], [-.4, .15, .3, 1.5, 0xff8a28], [.1, .15, -.5, 1.3, 0xff6a18]]) l.push(pc(new T.ConeGeometry(.42, h, 7, 3).translate(x, y + h / 2, z), L.luz, 1, c));
  ob(junta(l), 0, 0); bloq(0, 0, 2.5); fogo(0, 1.4, 0, 3.2); fogo(.5, .9, .4, 2); fogo(-.6, .9, -.3, 2);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52, x = S(a) * 8.6, z = C(a) * 8.6; ob(junta(runaG(i, K, i % 2 ? 0x5ad8ff : 0x9affc0)), x, z, a + 3.1416); bloq(x, z, .75); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, x = S(a) * 4.7, z = C(a) * 4.7; ob(junta([pc(cil(.3, .32, 2.3, 9).rotateZ(1.571).translate(1.15, .34, 0), L.casca, 1.3, 0x8a6444), ...[-.7, .7].map((s) => pc(pedraG(.24, i + 2).translate(s, .1, 0), L.rocha, 1.2, 0xa8b0b8, 1)), pc(cx(1.7, .05, .5, 0, .62, 0), L.pano, 1, [0x9a3a2a, 0x2c5a72, 0xd8a83a, 0x4a6a3a][i])]), x, z, a, .75); }
  for (const s of [-1, 1]) { const x = s * 7.2, z = -7.4; ob(junta(totemG(s, K)), x, z, Math.atan2(-x, -z)); bloq(x, z, .7); }
}
/** árvores, pedras e tochas nos cantos livres da cidade, sem tampar rua nem casa */
export function bosque9(o) { const { tema, ci, vg9, bloq, lamp, pinheiroG, arvoreG, pedraG, junta, pc, cx, cil, L, MURO } = o, K = { pc, L, cx, cil, pedraG }, fe = []; let n = 0; const pd = (c) => [0, 1].map((k) => junta([0, 1, 2].map((i) => pc(pedraG(.55 - i * .12, k * 4 + i, 1).translate(i * .6 - .5, .2, (i % 2) * .5), L.rocha, 1.6, c, 1)))), J = (l) => l.map((q) => junta(q)); /* cada povo com as suas árvores, marcos e pedras */
  const D = { trolls: () => ({ arv: [pinheiroG(0xffffff, 0), pinheiroG(0xe8f4ea, 1)], marco: J([0, 1, 2].map((k) => runaG(k + 7, K, [0x5ad8ff, 0x9affc0, 0xffd070][k]))), alto: J([totemG(3, K)]), pedra: pd(0xb0b8c0) }), orcs: () => ({ arv: [arvoreG(1, 0xffffff, true, 0), arvoreG(3, 0xffffff, true, 1)], marco: J([[presaG(K, 3.4)], cavG(K, 1.1), [0, 1, 2, 3, 4].map((i) => pc(cil(.03, .13, 1.7, 6).rotateX(.35).rotateY(i * 1.3).translate(S(i * 1.3) * .3, 0, C(i * 1.3) * .3), L.madeira, 1.2, 0x9a6a40))]), alto: J([estG(K, 0xb02a20, 1), estG(K, 0x3a3430, 1)]), pedra: pd(0xc08a70) }), elfos: () => ({ arv: [arvoreG(1, 0xd8a0ff, false, 0), arvoreG(2, 0x9ab8ff, false, 1)], marco: J([criG(K, 1), criG(K, 4, 0xd890ff), cogG(K, 2, 0x7ae8ff)]), alto: J([estG(K, 0x4a3a9a, 2), estG(K, 0x2a5a7a, 2)]), pedra: pd(0xa8a0c0) }), bruxas: () => ({ arv: [arvoreG(2, 0xffffff, true, 0), arvoreG(4, 0xd8c090, false, 1)], marco: J([cogG(K, 1), aboG(K, 2), caldG(K, .55, 0xc06aff), cogG(K, 5)]), alto: J([estG(K, 0x6a2a8a), estG(K, 0x3a6a3a)]), pedra: pd(0xa0a890) }), dragoes: () => ({ arv: [arvoreG(1, 0xffb868, false, 0), arvoreG(3, 0xff9a58, false, 1)], marco: J([ovoG(K, 1, 0xc8482a), garraG(K), ovoG(K, .85, 0x3a8a7a, 2), criG(K, 3, 0xffa040)]), alto: J([estG(K, 0xb8242a), estG(K, 0xc88a20)]), pedra: pd(0xa88868) }), neve: () => ({ arv: [pinheiroG(0xe4f0ff, 1), pinheiroG(0xb8d0e0, 1)], marco: J([criG(K, 1, 0x7fd8ff), igluG(K, .9), varalG(K), [presaG(K, 3.6, 1.4, 0xf4ecd8)]]), alto: J([estG(K, 0x23507e, 2), estG(K, 0x4a8ab0, 2)]), pedra: pd(0xdcecf8) }), areia: () => ({ arv: J([palmG(K, 5.2, 1), palmG(K, 6.2, 4)]), marco: J([jarroG(K), tapG(K), escaG(K), jarroG(K, 1)]), alto: J([estG(K, 0xb8302a), estG(K, 0x1a7a80)]), pedra: pd(0xe0b480) }) }[tema](); const p = D.arv, r9 = D.marco, tt = D.alto, pdr = D.pedra; /* nada de árvore nem pedra na frente da loja de uma casa (Evandro, 31/12/2026: nada pode tampar os itens) */ const lojas = Object.values(CID9).find((c) => c.tema === tema).CASAS.filter((h) => h[9]), naLoja = (x, z) => lojas.some((h) => { const g = h[8], dx = x - h[0], dz = z - h[1], u = (C(g) * dx - S(g) * dz) / 1.2, w = (S(g) * dx + C(g) * dz) / 1.2, [a0, a1] = AREA9(h[9]); return u > a0 - 2 && u < a1 + 2.5 && w > -1.5 && w < 11; });
  const livre = (x, z, f) => vg9(x, z, f) && !naLoja(x, z) && Math.hypot(x, z) < MURO - 3.4 && Math.hypot(x, z) > 13 && !fe.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + f);
  for (let t = 0; t < 900 && n < 74; t++) { const a = t * 2.39996, r = 13 + (MURO - 17) * Math.sqrt((t * .618034) % 1), x = S(a) * r, z = C(a) * r, k = n % 9; if (!livre(x, z, k < 5 ? 1.5 : 1)) continue; const e = .7 + ((t * 7) % 10) * .055; if (k < 5) { ci.poe(p[n % 2], x, 0, z, t, e); bloq(x, z, .5); fe.push([x, z, 2.2]); } else if (k === 5) { ci.poe(r9[n % r9.length], x, 0, z, Math.atan2(-x, -z), 1); bloq(x, z, .7); fe.push([x, z, 2]); } else if (k === 6) { lamp(x, z, t); fe.push([x, z, 5]); } else if (k === 7) { ci.poe(tt[n % tt.length], x, 0, z, Math.atan2(-x, -z), .85); bloq(x, z, .6); fe.push([x, z, 3]); } else { ci.poe(pdr[n % 2], x, 0, z, t, e * 1.3); bloq(x, z, .7); fe.push([x, z, 2]); } n++; } }
