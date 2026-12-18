import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { STAGES, pathParam, computeOrder, dwellOf, axisPosition, orbit } from '../src/three/choreography.js'
import { SHAPES } from '../src/three/shapes/index.js'
import { createRng } from '../src/three/shapes/random.js'

const grid = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]

describe('pathParam (estágios da transição)', () => {
  it('toda partícula começa na forma atual e termina na próxima', () => {
    for (const from of grid) for (const to of grid) for (const r of grid) {
      expect(pathParam(0, from, to, r)).toBe(0)
      expect(pathParam(1, from, to, r)).toBeCloseTo(1, 12)
    }
  })

  it('nunca anda para trás: scroll para frente = caminho para frente', () => {
    for (const from of grid) for (const to of grid) {
      let prev = 0
      for (let f = 0; f <= 1.0001; f += 0.01) {
        const u = pathParam(f, from, to, 0.5)
        expect(u).toBeGreaterThanOrEqual(prev - 1e-12)
        prev = u
      }
    }
  })

  it('a saída segue a ordem da forma atual', () => {
    // No começo da transição, quem tem ordem 0 já saiu mais que quem tem ordem 1.
    expect(pathParam(0.2, 0, 0.5, 0)).toBeGreaterThan(pathParam(0.2, 1, 0.5, 0))
  })

  it('a chegada segue a ordem da próxima forma', () => {
    expect(pathParam(0.7, 0.5, 0, 0)).toBeGreaterThan(pathParam(0.7, 0.5, 1, 0))
  })

  it('sem trecho parado: a nuvem anda em cada 2% do segmento (fora as pontas)', () => {
    // O defeito original era exatamente este: faixas de scroll sem mudança.
    // As pontas (~10%) aceleram e freiam suavemente, de propósito: é onde a
    // leitura da forma anterior passa a vez para a transição.
    const rng = createRng(7)
    const parts = Array.from({ length: 4000 }, () => [rng(), rng(), rng()])
    const mean = (f) => parts.reduce((s, [a, b, r]) => s + pathParam(f, a, b, r), 0) / parts.length
    let prev = mean(0)
    for (let i = 1; i <= 50; i++) {
      const m = mean(i / 50)
      if (i > 5 && i < 46) expect(m - prev).toBeGreaterThan(0.008)
      prev = m
    }
  })

  it('o shader usa as mesmas constantes (as duas cópias não podem divergir)', () => {
    const glsl = readFileSync(new URL('../src/three/shaders/particles.vert.glsl', import.meta.url), 'utf8')
    const s = STAGES
    expect(glsl).toContain(`aRandom * ${s.jitter}`)
    expect(glsl).toContain(`orderAt(seg) * ${s.leaveSpread} + j`)
    expect(glsl).toContain(`leave0 + ${s.leaveLength}`)
    expect(glsl).toContain(`${s.arriveStart} + orderAt(seg + 1.0) * ${s.arriveSpread} + j`)
    expect(glsl).toContain(`arrive0 + ${s.arriveLength}`)
    // A chegada mais tardia termina exatamente no fim do segmento.
    expect(s.arriveStart + s.arriveSpread + s.jitter + s.arriveLength).toBeCloseTo(1, 12)
  })
})

describe('computeOrder (ordem por posto)', () => {
  it('distribui uniformemente em [0,1] e preserva a ordem da chave', () => {
    const pts = new Float32Array([5, 0, 0, 0, -2, 0, 0, 0, 9, 0, 0, 0, 1, 0, 0, 0, 3, 0, 0, 0])
    const o = computeOrder(pts, (x) => x)
    expect(Array.from(o)).toEqual([0.75, 0, 1, 0.25, 0.5])
  })

  it('empates são decididos pelo índice (determinístico)', () => {
    const pts = new Float32Array(16) // 4 partículas na origem
    const o = computeOrder(pts, () => 0)
    ;[0, 1 / 3, 2 / 3, 1].forEach((v, i) => expect(o[i]).toBeCloseTo(v, 6))
  })

  for (const [name, shape] of Object.entries(SHAPES)) {
    it(`${name}: tem ordem definida e válida`, () => {
      expect(typeof shape.order).toBe('function')
      const pts = shape.generate(2000, createRng(3))
      const o = computeOrder(pts, shape.order)
      expect(o).toHaveLength(2000)
      expect(Math.min(...o)).toBe(0)
      expect(Math.max(...o)).toBe(1)
    })
  }
})

describe('leitura e eixo lateral', () => {
  it('dwellOf isola a leitura de um estado', () => {
    expect(dwellOf(2.4, 2)).toBeCloseTo(0.4)
    expect(dwellOf(2.4, 1)).toBe(1)
    expect(dwellOf(2.4, 3)).toBe(0)
  })

  it('o marcador anda em todo o scroll e não salta entre estágios', () => {
    // Simula o scroll: transição 0→1 (sem leitura no hero), depois
    // leitura k / transição k→k+1 alternadas, até o último estado.
    const last = 6
    const seq = []
    const steps = [...Array(21).keys()].map((i) => i / 20)
    for (const f of steps) seq.push([f, 1])
    for (let k = 1; k < last; k++) {
      for (const d of steps) seq.push([k, k + d])
      for (const f of steps) seq.push([k + f, k + 1])
    }
    let prev = 0
    for (const [p, d] of seq) {
      const a = axisPosition(p, d, last)
      expect(a).toBeGreaterThanOrEqual(prev - 1e-9)
      expect(a - prev).toBeLessThan(0.1) // nenhum salto
      prev = a
    }
    expect(prev).toBeCloseTo(last)
  })

  it('progresso ainda amortecendo não faz a leitura ser ignorada (sem salto)', () => {
    // p = 3 − ε com a leitura do estado 3 já em 50%: tem de dar ~3,2, não 3.
    expect(axisPosition(3 - 1e-5, 3.5, 6)).toBeCloseTo(3.2, 4)
  })

  it('cada marca de estado coincide com o estado pronto', () => {
    expect(axisPosition(3, 3, 6)).toBe(3)
    expect(axisPosition(3, 3.5, 6)).toBeCloseTo(3.2)
    expect(axisPosition(0.5, 1, 6)).toBeCloseTo(0.5) // hero: só transição
  })
})

describe('orbit', () => {
  it('gira em torno do alvo sem mudar altura nem distância', () => {
    const out = [0, 0, 0]
    const pos = [5.6, 3.9, 7.0]
    const target = [0, -0.4, 0]
    orbit(out, pos, target, 0.3)
    expect(out[1]).toBe(pos[1])
    expect(Math.hypot(out[0] - target[0], out[2] - target[2])).toBeCloseTo(Math.hypot(pos[0], pos[2]), 10)
    expect(orbit([0, 0, 0], pos, target, 0)).toEqual(pos)
  })
})
