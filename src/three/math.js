/** Funções puras usadas pelo loop de render (testadas em tests/math.test.js). */

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smoothstep = (t) => t * t * (3 - 2 * t)

/**
 * Amortecimento exponencial INDEPENDENTE de frame rate.
 *
 * O erro clássico é `current += (target - current) * 0.1` por frame:
 * a 144 Hz a animação fica 2,4× mais rápida que a 60 Hz.
 * Aqui o fator depende do tempo real decorrido (dt, em segundos).
 */
export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt))
}

/**
 * Interpola um valor por estado (array) num progresso contínuo.
 * Ex.: values = [a, b, c], progress = 1.5 → meio caminho entre b e c (com easing).
 */
export function sampleStates(values, progress, mix) {
  const last = values.length - 1
  if (last < 1) return values[0]
  const p = clamp(progress, 0, last)
  const i = Math.min(Math.floor(p), last - 1)
  return mix(values[i], values[i + 1], smoothstep(p - i))
}

export const mixVec3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
