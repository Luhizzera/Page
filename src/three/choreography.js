/**
 * Coreografia do scroll: os "nós" entre uma forma e a próxima.
 *
 * Antes, cada forma ficava parada por ~120vh e depois trocava inteira numa
 * janela curta, com a ordem das partículas sorteada. Agora o scroll de cada
 * seção passa por estágios, sempre com movimento:
 *
 *   leitura   → a forma está completa; uma frente de varredura percorre a
 *               ordem da forma e a câmera orbita (uDwell, 0..1)
 *   soltar    → as partículas deixam a forma na ORDEM dela (raiz → folhas,
 *               base → topo, montante → jusante)
 *   fluxo     → caminho curvo por um ponto de controle desviado por curl noise
 *   montar    → chegam na ORDEM da próxima forma
 *
 * As funções aqui são a referência em JS do que o vertex shader faz
 * (particles.vert.glsl). O shader não roda em teste; esta cópia roda, e os
 * testes garantem as propriedades que importam: começa em 0, termina em 1 e
 * nunca anda para trás. Se mudar uma constante, mude nos dois lugares.
 */

import { clamp } from './math.js'

/** Janelas da transição, em fração do segmento (mesmos valores do shader). */
export const STAGES = {
  leaveSpread: 0.3, // quanto a ordem atrasa a saída
  leaveLength: 0.25, // duração da saída de cada partícula
  arriveStart: 0.42, // a chegada começa antes de a saída terminar: sem pausa no meio
  arriveSpread: 0.3,
  arriveLength: 0.23,
  jitter: 0.05, // pequena variação aleatória para a frente não parecer uma régua
}

const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

/**
 * Parâmetro de caminho de uma partícula (0 = forma atual, 1 = próxima).
 * Metade vem da saída (ordenada pela forma atual), metade da chegada
 * (ordenada pela próxima). Soma de duas funções crescentes: monotônica.
 *
 * @param {number} frac avanço do segmento, 0..1
 * @param {number} orderFrom ordem da partícula na forma atual, 0..1
 * @param {number} orderTo ordem da partícula na próxima forma, 0..1
 * @param {number} random 0..1, fixo por partícula
 */
export function pathParam(frac, orderFrom, orderTo, random) {
  const s = STAGES
  const j = random * s.jitter
  const leave0 = orderFrom * s.leaveSpread + j
  const arrive0 = s.arriveStart + orderTo * s.arriveSpread + j
  const leave = smooth(leave0, leave0 + s.leaveLength, frac)
  const arrive = smooth(arrive0, arrive0 + s.arriveLength, frac)
  return 0.5 * (leave + arrive)
}

/**
 * Ordem de cada partícula numa forma, por POSTO (rank), em [0, 1].
 *
 * Por que posto e não (v - min) / (max - min)? Com min-max, poucos pontos
 * extremos comprimem todo o resto numa faixa estreita, e a frente andaria
 * rápido em um trecho e devagar em outro. Com posto, cada fatia igual de
 * scroll move a mesma quantidade de partículas: o fluxo é uniforme.
 *
 * @param {Float32Array} points [x, y, z, escalar] por partícula
 * @param {(x: number, y: number, z: number, s: number) => number} key
 * @returns {Float32Array} um valor por partícula
 */
export function computeOrder(points, key) {
  const n = points.length / 4
  const keys = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    keys[i] = key(points[i * 4], points[i * 4 + 1], points[i * 4 + 2], points[i * 4 + 3])
  }
  const idx = new Uint32Array(n)
  for (let i = 0; i < n; i++) idx[i] = i
  // Desempate pelo índice: ordenação estável, resultado determinístico.
  idx.sort((a, b) => keys[a] - keys[b] || a - b)
  const order = new Float32Array(n)
  const den = Math.max(1, n - 1)
  for (let r = 0; r < n; r++) order[idx[r]] = r / den
  return order
}

/**
 * Leitura de uma forma específica: quanto do trecho "forma parada" já passou.
 * `dwell` é a soma das leituras de todas as seções (contínua, como o
 * progresso). O estado k está em leitura quando dwell ∈ [k, k+1].
 */
export function dwellOf(dwell, state) {
  return clamp(dwell - state, 0, 1)
}

/**
 * Posição no eixo lateral (0..últimoEstado), com marcador sempre em movimento.
 *
 * Cada trecho entre duas marcas é dividido: `share` para a leitura da forma
 * e o resto para a transição. O hero não tem leitura (a primeira transição
 * começa no scroll 0), então o share dele é 0. O último estado não tem trecho
 * depois dele: o marcador para na última marca.
 *
 * Soma por trecho, e não "em qual trecho estou?": progresso e leitura são
 * amortecidos separadamente, então p pode valer 0,9999 enquanto a leitura do
 * estado 1 já andou. Com um if por trecho, a leitura seria ignorada até p
 * virar 1 e o marcador saltaria. A soma é contínua nas duas variáveis.
 *
 * @param {number} progress 0..last (transições)
 * @param {number} dwell soma das leituras
 * @param {number} last índice do último estado
 * @param {number} share fração do trecho dedicada à leitura
 */
export function axisPosition(progress, dwell, last, share = 0.4) {
  let a = 0
  for (let k = 0; k < last; k++) {
    const sk = k === 0 ? 0 : share
    a += sk * dwellOf(dwell, k) + (1 - sk) * clamp(progress - k, 0, 1)
  }
  return a
}

/**
 * Câmera orbitando o alvo no eixo vertical, sem alocar (escreve em `out`).
 * Preserva a altura e a distância ao alvo: só gira.
 */
export function orbit(out, position, target, yaw) {
  const dx = position[0] - target[0]
  const dz = position[2] - target[2]
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  out[0] = target[0] + dx * c - dz * s
  out[1] = position[1]
  out[2] = target[2] + dx * s + dz * c
  return out
}
