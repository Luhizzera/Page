import { range, writePoint, clamp01 } from './random.js'

/**
 * Escoamento potencial (invíscido) em torno de uma esfera de raio `a`,
 * com velocidade de corrente livre U na direção +x.
 *
 * Potencial: φ = U·x·(1 + a³ / (2r³))  →  u = ∇φ
 *   ux = U·(1 + a³/(2r³) − 3a³x²/(2r⁵))
 *   uy = −3U·a³·x·y / (2r⁵)
 *   uz = −3U·a³·x·z / (2r⁵)
 *
 * Verificações rápidas (estão nos testes):
 *   - ponto de estagnação (−a, 0, 0): |u| = 0
 *   - equador (0, a, 0): ux = 1,5·U (velocidade máxima)
 */
export function potentialFlowVelocity(x, y, z, a = 0.8, U = 1) {
  const r2 = x * x + y * y + z * z
  const r = Math.sqrt(r2)
  const r3 = r2 * r
  const r5 = r3 * r2
  const A = a * a * a
  const k = (-3 * U * A * x) / (2 * r5)
  return [U * (1 + A / (2 * r3) - (3 * A * x * x) / (2 * r5)), k * y, k * z]
}

/**
 * Integra uma linha de corrente com Runge-Kutta de 4ª ordem.
 * O passo é feito em comprimento de arco (velocidade normalizada), assim os
 * pontos saem igualmente espaçados mesmo onde o fluido é lento.
 */
export function integrateStreamline(seed, { a, ds = 0.03, maxSteps = 600, xEnd = 3.3 }) {
  const dir = (p) => {
    const u = potentialFlowVelocity(p[0], p[1], p[2], a)
    const m = Math.hypot(u[0], u[1], u[2]) || 1e-9 // evita divisão por zero na estagnação
    return [u[0] / m, u[1] / m, u[2] / m]
  }
  const pts = [seed.slice()]
  let p = seed.slice()
  for (let s = 0; s < maxSteps && p[0] < xEnd; s++) {
    const k1 = dir(p)
    const k2 = dir(p.map((v, j) => v + (ds / 2) * k1[j]))
    const k3 = dir(p.map((v, j) => v + (ds / 2) * k2[j]))
    const k4 = dir(p.map((v, j) => v + ds * k3[j]))
    p = p.map((v, j) => v + (ds / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
    pts.push(p)
  }
  return pts
}

export function generateFlow(count, rng, { a = 0.8, planes = 3, perPlane = 18, seedRadius = 1.6, xStart = -3 } = {}) {
  const out = new Float32Array(count * 4)

  // O escoamento é axissimétrico: cada linha de corrente fica num plano
  // meridional (que contém o eixo x). Semeando em 3 planos a 60°, a
  // figura mostra a deflexão em torno da esfera em vez de um cilindro de ruído.
  // Raio mínimo > 0: uma semente exatamente no eixo bateria no ponto de
  // estagnação e nunca contornaria a esfera.
  const streamlines = []
  for (let k = 0; k < planes; k++) {
    const phi = (k * Math.PI) / planes
    for (let l = 0; l < perPlane; l++) {
      const r = (l / (perPlane - 1) - 0.5) * 2 * seedRadius
      const rr = Math.sign(r || 1) * Math.max(Math.abs(r), 0.05)
      const pts = integrateStreamline([xStart, rr * Math.cos(phi), rr * Math.sin(phi)], { a, xEnd: -xStart })
      // Comprimento acumulado, para amostrar uniformemente ao longo da linha.
      const cum = [0]
      for (let i = 1; i < pts.length; i++) {
        const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])
        cum.push(cum[i - 1] + d)
      }
      streamlines.push({ pts, cum, length: cum[cum.length - 1] })
    }
  }
  const lines = streamlines.length

  for (let i = 0; i < count; i++) {
    const line = streamlines[i % lines]
    const target = rng() * line.length
    // Busca binária do segmento que contém `target`.
    let lo = 0
    let hi = line.cum.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (line.cum[mid] < target) lo = mid
      else hi = mid
    }
    const seg = line.cum[hi] - line.cum[lo] || 1
    const t = (target - line.cum[lo]) / seg
    const p0 = line.pts[lo]
    const p1 = line.pts[hi]
    const x = p0[0] + (p1[0] - p0[0]) * t
    const y = p0[1] + (p1[1] - p0[1]) * t
    const z = p0[2] + (p1[2] - p0[2]) * t
    const u = potentialFlowVelocity(x, y, z, a)
    const speed = Math.hypot(u[0], u[1], u[2])
    // Corrente livre (|u| = U) cai no centro do mapa (tinta); mais lento fica
    // azul (estagnação) e mais rápido fica vermelho (equador, até 1,5U).
    const s = clamp01(0.5 + (speed - 1) * 0.95)
    const j = 0.008
    writePoint(out, i, x + range(rng, -j, j), y + range(rng, -j, j), z + range(rng, -j, j), s)
  }
  return out
}
