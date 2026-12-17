import { range, writePoint, clamp01 } from './random.js'

/** Relevo determinístico: soma de senoides (barato e sem dependências). */
export function terrainHeight(x, z) {
  return (
    0.55 * Math.sin(x * 0.9 + 0.4) * Math.cos(z * 0.7 - 0.3) +
    0.25 * Math.sin(x * 2.1 - z * 1.3) +
    0.12 * Math.cos(x * 3.7 + z * 2.9)
  )
}

/** Locais de vistoria fixos: o desenho não muda a cada carregamento. */
export const SURVEY_SITES = [
  [-2.1, -1.2], [-1.2, 0.9], [-0.4, -0.5], [0.3, 1.6], [0.9, -1.5],
  [1.5, 0.4], [2.3, -0.3], [-2.4, 1.7], [2.0, 1.8],
]

export function generateTerrain(count, rng, { half = 3, base = -0.7, pinShare = 0.16, pinHeight = 1.1 } = {}) {
  const out = new Float32Array(count * 4)
  const pinCount = Math.floor(count * pinShare)
  const surfaceCount = count - pinCount

  for (let i = 0; i < surfaceCount; i++) {
    const x = range(rng, -half, half)
    const z = range(rng, -half, half)
    const h = terrainHeight(x, z)
    // Escalar do relevo na metade fria do mapa de cores (0..0,55).
    writePoint(out, i, x, base + h * 0.6, z, clamp01((h + 0.9) / 1.8) * 0.55)
  }

  for (let k = 0; k < pinCount; k++) {
    const [sx, sz] = SURVEY_SITES[k % SURVEY_SITES.length]
    const ground = base + terrainHeight(sx, sz) * 0.6
    const top = ground + pinHeight
    let x, y, z
    if (rng() < 0.7) {
      // haste vertical
      x = sx + range(rng, -0.02, 0.02)
      z = sz + range(rng, -0.02, 0.02)
      y = range(rng, ground, top)
    } else {
      // anel no topo (marcador)
      const th = rng() * Math.PI * 2
      const r = 0.14 + range(rng, -0.01, 0.01)
      x = sx + Math.cos(th) * r
      z = sz + Math.sin(th) * r
      y = top
    }
    writePoint(out, surfaceCount + k, x, y, z, 1)
  }
  return out
}
