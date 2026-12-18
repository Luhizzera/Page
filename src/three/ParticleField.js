import {
  BufferGeometry,
  BufferAttribute,
  Color,
  Points,
  ShaderMaterial,
  NormalBlending,
} from 'three'
import vertexSrc from './shaders/particles.vert.glsl?raw'
import fragmentSrc from './shaders/particles.frag.glsl?raw'
import noiseSrc from './shaders/noise.glsl?raw'
import { buildShapes, SHAPES } from './shapes/index.js'
import { computeOrder } from './choreography.js'
import { createRng } from './shapes/random.js'

export const MAX_STATES = 7 // = quantidade de atributos aS* no vertex shader

/**
 * Quantidade de partículas por dispositivo. Sempre um cubo perfeito,
 * porque o estado inicial é uma malha n×n×n.
 * Celular: 24³ ≈ 14 mil. Desktop: 34³ ≈ 39 mil.
 */
export function pickCount(viewportWidth, cores = 4) {
  const n = viewportWidth < 760 || cores <= 2 ? 24 : 34
  return n * n * n
}

/**
 * Nuvem de partículas com N estados pré-calculados.
 * A CPU gera as formas UMA vez; a cada frame só um uniform muda
 * (uProgress). Todo o morph acontece na GPU, em um único draw call.
 */
export class ParticleField {
  /**
   * @param {string[]} states nomes de forma (ver shapes/index.js)
   * @param {{ count: number, palette: { cool: string, ink: string, warm: string } }} opts
   */
  constructor(states, { count, palette }) {
    if (states.length !== MAX_STATES) {
      // Falha cedo e com mensagem clara, em vez de um shader que renderiza lixo.
      throw new Error(`ParticleField espera ${MAX_STATES} estados, recebeu ${states.length}.`)
    }
    this.count = count

    const shapes = buildShapes(states, count)
    const geometry = new BufferGeometry()
    // `position` só existe porque o three.js o usa para contar vértices.
    const position = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      position[i * 3] = shapes[0][i * 4]
      position[i * 3 + 1] = shapes[0][i * 4 + 1]
      position[i * 3 + 2] = shapes[0][i * 4 + 2]
    }
    geometry.setAttribute('position', new BufferAttribute(position, 3))
    shapes.forEach((data, i) => geometry.setAttribute(`aS${i}`, new BufferAttribute(data, 4)))

    // Ordem de saída/chegada por estado, empacotada em 2 vec4 (aO0 = estados
    // 0–3, aO1 = 4–6). Um float por estado em atributos separados gastaria 7
    // dos 16 slots de atributo que o WebGL garante; empacotado, gasta 2.
    const o0 = new Float32Array(count * 4)
    const o1 = new Float32Array(count * 4)
    shapes.forEach((data, k) => {
      const order = computeOrder(data, SHAPES[states[k]].order)
      const [dst, c] = k < 4 ? [o0, k] : [o1, k - 4]
      for (let i = 0; i < count; i++) dst[i * 4 + c] = order[i]
    })
    geometry.setAttribute('aO0', new BufferAttribute(o0, 4))
    geometry.setAttribute('aO1', new BufferAttribute(o1, 4))

    const rng = createRng(0xa11ce)
    const random = new Float32Array(count)
    for (let i = 0; i < count; i++) random[i] = rng()
    geometry.setAttribute('aRandom', new BufferAttribute(random, 1))

    this.material = new ShaderMaterial({
      vertexShader: vertexSrc.replace('#include <noise>', noiseSrc),
      fragmentShader: fragmentSrc,
      uniforms: {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uSize: { value: 20 },
        uPixelRatio: { value: 1 },
        uTurbulence: { value: 0.4 },
        uAmbient: { value: 0.006 },
        uSwirl: { value: 0.5 },
        uDwell: { value: 0 },
        uDwellState: { value: 0 },
        uCool: { value: new Color(palette.cool) },
        uInk: { value: new Color(palette.ink) },
        uWarm: { value: new Color(palette.warm) },
      },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    })

    this.geometry = geometry
    this.points = new Points(geometry, this.material)
    // A posição real vem do shader; a bounding sphere do CPU estaria errada.
    this.points.frustumCulled = false
  }

  set progress(v) { this.material.uniforms.uProgress.value = v }
  set time(v) { this.material.uniforms.uTime.value = v }
  set pixelRatio(v) { this.material.uniforms.uPixelRatio.value = v }
  set ambient(v) { this.material.uniforms.uAmbient.value = v }
  set turbulence(v) { this.material.uniforms.uTurbulence.value = v }
  set swirl(v) { this.material.uniforms.uSwirl.value = v }
  /** Leitura (0..1) do estado `state`: move a frente de varredura. */
  setDwell(state, v) {
    this.material.uniforms.uDwellState.value = state
    this.material.uniforms.uDwell.value = v
  }

  dispose() {
    this.geometry.dispose()
    this.material.dispose()
  }
}
