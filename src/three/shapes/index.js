import { createRng } from './random.js'
import { generateGrid } from './grid.js'
import { generateFlow } from './flow.js'
import { generateTerrain } from './terrain.js'
import { generateBars } from './bars.js'
import { generateLayers } from './layers.js'
import { generateRest } from './rest.js'
import { generateGeneTree } from './genetree.js'

/**
 * Registro de formas: nome → gerador + enquadramento de câmera.
 *
 * Contrato de todo gerador: (count, rng) → Float32Array(count * 4) com
 * [x, y, z, escalar] por partícula, escalar ∈ [0, 1] (índice no mapa de cores).
 * Manter o contrato idêntico é o que permite o morph genérico no shader.
 *
 * `order(x, y, z, escalar)`: em que ordem as partículas saem e chegam nesta
 * forma (só importa a ordem relativa; ver choreography.computeOrder).
 * É o que dá sentido à transição: o escoamento se monta de montante para
 * jusante, as barras crescem da base, a árvore nasce da raiz.
 */
const radial = (x, y, z) => Math.hypot(x, y, z) // de dentro para fora
const planar = (x, y, z) => Math.hypot(x, z) // do centro para a borda, no chão
export const SHAPES = {
  grid: { generate: generateGrid, order: radial, camera: { position: [5.6, 3.9, 7.0], target: [0, 0, 0] } },
  flow: { generate: generateFlow, order: (x) => x, camera: { position: [1.2, 2.6, 8.4], target: [0, 0, 0] } },
  terrain: { generate: generateTerrain, order: (x, y) => y, camera: { position: [5.6, 4.4, 6.8], target: [0, -0.4, 0] } },
  bars: { generate: generateBars, order: (x, y) => y, camera: { position: [3.2, 1.9, 8.0], target: [0, -0.1, 0] } },
  layers: { generate: generateLayers, order: (x, y) => y, camera: { position: [5.6, 3.6, 5.8], target: [0, 0, 0] } },
  genetree: { generate: generateGeneTree, order: planar, camera: { position: [0.4, 6.6, 8.8], target: [0, -0.4, 0] } },
  rest: { generate: generateRest, order: planar, camera: { position: [0, 0.4, 7.5], target: [0, 0.4, 0] } },
}

/**
 * Gera todas as formas de uma sequência de estados.
 * Cada forma usa uma semente diferente (e fixa).
 * @param {string[]} states
 * @param {number} count
 */
export function buildShapes(states, count) {
  return states.map((name, i) => {
    const shape = SHAPES[name]
    if (!shape) throw new Error(`Forma desconhecida: "${name}". Registre-a em three/shapes/index.js.`)
    return shape.generate(count, createRng(0x5eed + i * 7919))
  })
}
