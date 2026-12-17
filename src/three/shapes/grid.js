import { writePoint } from './random.js'

/**
 * Estado inicial: uma malha cartesiana uniforme, a mesma ideia da
 * StructuredGrid3D do Aether. É o "t = 0" da página.
 *
 * Se `count` não for um cubo perfeito, a última camada fica incompleta.
 * Por isso a cena escolhe `count = n³` (ver ParticleField.pickCount).
 */
export function generateGrid(count, _rng, { size = 3.2 } = {}) {
  const out = new Float32Array(count * 4)
  const n = Math.max(2, Math.ceil(Math.cbrt(count)))
  const step = size / (n - 1)
  const half = size / 2

  for (let i = 0; i < count; i++) {
    const ix = i % n
    const iy = Math.floor(i / n) % n
    const iz = Math.floor(i / (n * n))
    const x = ix * step - half
    const y = iy * step - half
    const z = iz * step - half
    // Escalar quase neutro (tinta), com leve gradiente diagonal.
    const s = 0.5 + ((x + y) / (2 * size)) * 0.5
    writePoint(out, i, x, y, z, s)
  }
  return out
}
