import { describe, it, expect } from 'vitest'
import { damp, sampleStates, mixVec3 } from '../src/three/math.js'
import { globalProgress, formatTime } from '../src/scroll/progress.js'

describe('damp (independente de frame rate)', () => {
  it('60 fps e 144 fps chegam ao mesmo valor depois de 1 s', () => {
    let a = 0
    let b = 0
    for (let i = 0; i < 60; i++) a = damp(a, 1, 4, 1 / 60)
    for (let i = 0; i < 144; i++) b = damp(b, 1, 4, 1 / 144)
    expect(a).toBeCloseTo(b, 10)
  })
})

describe('sampleStates', () => {
  const v = [[0, 0, 0], [10, 0, 0], [10, 10, 0]]
  it('nos inteiros devolve o estado exato', () => {
    expect(sampleStates(v, 0, mixVec3)).toEqual([0, 0, 0])
    expect(sampleStates(v, 1, mixVec3)).toEqual([10, 0, 0])
    expect(sampleStates(v, 2, mixVec3)).toEqual([10, 10, 0])
  })
  it('fora do intervalo é limitado (clamp)', () => {
    expect(sampleStates(v, -3, mixVec3)).toEqual([0, 0, 0])
    expect(sampleStates(v, 99, mixVec3)).toEqual([10, 10, 0])
  })
})

describe('globalProgress', () => {
  it('soma as transições e ignora NaN', () => {
    expect(globalProgress([1, 1, 0.5, 0, 0])).toBe(2.5)
    expect(globalProgress([1, NaN, 0.25])).toBe(1.25)
  })
  it('limita cada transição a [0,1]', () => {
    expect(globalProgress([1.2, -0.3])).toBe(1)
  })
  it('formatTime normaliza para t ∈ [0,1]', () => {
    expect(formatTime(2.5, 5)).toBe('0.50')
    expect(formatTime(7, 5)).toBe('1.00')
    expect(formatTime(1, 0)).toBe('0.00')
  })
})
