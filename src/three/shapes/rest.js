import { range, writePoint } from './random.js'

/**
 * Encerramento: fim da simulação, as partículas assentam num plano largo
 * (sedimento). Fica na parte de baixo da tela e deixa o texto livre.
 *
 * Versão anterior: uma casca esférica em volta da câmera. Foi descartada
 * porque partículas muito perto da câmera viravam manchas enormes sobre o texto.
 */
export function generateRest(count, rng, { y = -2.7, halfX = 10, zNear = 4.5, zFar = -9 } = {}) {
  const out = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const x = range(rng, -halfX, halfX)
    const z = range(rng, zFar, zNear)
    // Ondulação leve, como areia depois do escoamento.
    const h = 0.06 * Math.sin(x * 1.3 + z * 0.4) + 0.03 * Math.sin(z * 2.2)
    writePoint(out, i, x, y + h + range(rng, -0.015, 0.015), z, range(rng, 0.3, 0.7))
  }
  return out
}
