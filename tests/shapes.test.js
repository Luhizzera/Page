import { describe, it, expect } from 'vitest'
import { SHAPES, buildShapes } from '../src/three/shapes/index.js'
import { potentialFlowVelocity, integrateStreamline } from '../src/three/shapes/flow.js'
import { createRng } from '../src/three/shapes/random.js'
import { sceneStates } from '../src/data/projects.js'

const COUNT = 24 ** 3

describe('contrato dos geradores de forma', () => {
  for (const [name, shape] of Object.entries(SHAPES)) {
    it(`${name}: Float32Array(count*4), finito, escalar em [0,1], cena em [-12,12]`, () => {
      const out = shape.generate(COUNT, createRng(1))
      expect(out).toBeInstanceOf(Float32Array)
      expect(out.length).toBe(COUNT * 4)
      for (let i = 0; i < out.length; i += 4) {
        // Um NaN aqui vira um ponto invisível ou um triângulo gigante na GPU.
        expect(Number.isFinite(out[i]) && Number.isFinite(out[i + 1]) && Number.isFinite(out[i + 2])).toBe(true)
        // Limite da cena: o plano de repouso chega a x = ±10; a câmera vê até 60.
        expect(Math.abs(out[i]) < 12 && Math.abs(out[i + 1]) < 12 && Math.abs(out[i + 2]) < 12).toBe(true)
        expect(out[i + 3]).toBeGreaterThanOrEqual(0)
        expect(out[i + 3]).toBeLessThanOrEqual(1)
      }
    })
  }

  it('é determinístico: mesma semente, mesma forma', () => {
    const a = SHAPES.terrain.generate(1000, createRng(42))
    const b = SHAPES.terrain.generate(1000, createRng(42))
    expect(a).toEqual(b)
  })

  it('a sequência da página só usa formas registradas', () => {
    expect(() => buildShapes(sceneStates, 64)).not.toThrow()
    expect(sceneStates).toHaveLength(6) // = MAX_STATES do ParticleField
  })

  it('forma desconhecida falha com mensagem clara', () => {
    expect(() => buildShapes(['grid', 'nope'], 8)).toThrow(/Forma desconhecida: "nope"/)
  })
})

describe('escoamento potencial em torno da esfera', () => {
  const a = 0.8

  it('velocidade zero no ponto de estagnação (−a, 0, 0)', () => {
    const [ux, uy, uz] = potentialFlowVelocity(-a, 0, 0, a)
    expect(Math.hypot(ux, uy, uz)).toBeCloseTo(0, 12)
  })

  it('velocidade 1,5·U no equador', () => {
    const [ux] = potentialFlowVelocity(0, a, 0, a)
    expect(ux).toBeCloseTo(1.5, 12)
  })

  it('tende à corrente livre longe da esfera', () => {
    const [ux, uy, uz] = potentialFlowVelocity(50, 30, -20, a)
    expect(ux).toBeCloseTo(1, 3)
    expect(Math.abs(uy) + Math.abs(uz)).toBeLessThan(1e-3)
  })

  it('linhas de corrente nunca entram na esfera', () => {
    const line = integrateStreamline([-3.3, 0.05, 0.02], { a })
    const minR = Math.min(...line.map(([x, y, z]) => Math.hypot(x, y, z)))
    expect(minR).toBeGreaterThan(a * 0.98)
    expect(line.at(-1)[0]).toBeGreaterThan(3) // e chegam do outro lado
  })
})
