import { range, writePoint } from './random.js'

/**
 * As 4 aulas do Aula Market como camadas empilhadas, de baixo para cima:
 * Alicerce (Firebase) → Fiação (Pinia) → Portas (Router) → Armário (Firestore).
 * Cada camada tem um padrão próprio para ser reconhecível sem texto.
 */
const W = 3.0
const D = 2.0
const LEVELS = [-1.35, -0.45, 0.45, 1.35]
const SCALARS = [0.1, 0.36, 0.64, 0.9]

// Portas: três aberturas recortadas na placa.
const DOORS = [[-0.9, 0], [0, 0.45], [0.9, -0.3]]
const inDoor = (x, z) => DOORS.some(([dx, dz]) => Math.abs(x - dx) < 0.22 && Math.abs(z - dz) < 0.32)

function sampleLayer(rng, layer) {
  for (;;) {
    let x = range(rng, -W / 2, W / 2)
    let z = range(rng, -D / 2, D / 2)
    switch (layer) {
      case 0: // Alicerce: placa cheia
        return [x, z]
      case 1: // Fiação: fios paralelos
        z = Math.round((z / D) * 10) * (D / 10) + range(rng, -0.008, 0.008)
        return [x, z]
      case 2: // Portas: placa com recortes
        if (!inDoor(x, z)) return [x, z]
        break
      default: { // Armário: contornos de células 6×4
        const cx = (x + W / 2) / (W / 6)
        const cz = (z + D / 2) / (D / 4)
        const fx = cx - Math.round(cx)
        const fz = cz - Math.round(cz)
        if (Math.abs(fx) < 0.06 || Math.abs(fz) < 0.06) return [x, z]
      }
    }
  }
}

export function generateLayers(count, rng, { pillarShare = 0.06 } = {}) {
  const out = new Float32Array(count * 4)
  const pillarCount = Math.floor(count * pillarShare)
  const layerCount = count - pillarCount

  for (let i = 0; i < layerCount; i++) {
    const layer = i % 4
    const [x, z] = sampleLayer(rng, layer)
    writePoint(out, i, x, LEVELS[layer] + range(rng, -0.01, 0.01), z, SCALARS[layer])
  }
  // Pilares nos cantos: as camadas dependem umas das outras.
  const corners = [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]]
  for (let k = 0; k < pillarCount; k++) {
    const [x, z] = corners[k % 4]
    writePoint(out, layerCount + k, x, range(rng, LEVELS[0], LEVELS[3]), z, 0.5)
  }
  return out
}
