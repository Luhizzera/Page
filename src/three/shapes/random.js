/**
 * Gerador pseudoaleatório determinístico (mulberry32).
 *
 * Por que não Math.random()? Duas razões de engenharia:
 * 1. Reprodutibilidade: a mesma semente gera a mesma nuvem de partículas,
 *    então um bug visual pode ser reproduzido sempre igual.
 * 2. Testabilidade: os testes conferem formas exatas, sem flakiness.
 *
 * @param {number} seed inteiro de 32 bits
 * @returns {() => number} função que devolve um float em [0, 1)
 */
export function createRng(seed) {
  let a = seed >>> 0
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Float em [min, max). */
export const range = (rng, min, max) => min + (max - min) * rng()

/** Escreve um ponto (x, y, z, escalar) no buffer intercalado de stride 4. */
export function writePoint(out, i, x, y, z, s) {
  const o = i * 4
  out[o] = x
  out[o + 1] = y
  out[o + 2] = z
  out[o + 3] = s
}

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
