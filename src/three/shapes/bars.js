import { range, writePoint } from './random.js'

/**
 * Dados ILUSTRATIVOS (não são finanças reais) de 6 meses, no mesmo formato
 * que o `resumoMensal` do FinanceOS: { receitas, despesas } por mês.
 */
export const SAMPLE_MONTHS = [
  { receitas: 0.62, despesas: 0.48 },
  { receitas: 0.70, despesas: 0.66 },
  { receitas: 0.58, despesas: 0.40 },
  { receitas: 0.84, despesas: 0.52 },
  { receitas: 0.77, despesas: 0.61 },
  { receitas: 0.95, despesas: 0.57 },
]

/** Ponto aleatório na SUPERFÍCIE de uma caixa, sorteando a face pela área. */
function pointOnBox(rng, cx, cz, w, h, d, y0) {
  const areas = [w * h, w * h, d * h, d * h, w * d]
  const total = areas.reduce((a, b) => a + b, 0)
  let pick = rng() * total
  let face = 0
  while (pick > areas[face]) pick -= areas[face++]
  const u = rng() - 0.5
  const v = rng()
  switch (face) {
    case 0: return [cx + u * w, y0 + v * h, cz - d / 2]
    case 1: return [cx + u * w, y0 + v * h, cz + d / 2]
    case 2: return [cx - w / 2, y0 + v * h, cz + u * d]
    case 3: return [cx + w / 2, y0 + v * h, cz + u * d]
    default: return [cx + u * w, y0 + h, cz + (rng() - 0.5) * d] // tampa
  }
}

export function generateBars(count, rng, { months = SAMPLE_MONTHS, maxHeight = 2.6, floorShare = 0.12 } = {}) {
  const out = new Float32Array(count * 4)
  const y0 = -1.3
  const w = 0.34
  const d = 0.34
  const gap = 0.95
  const startX = -((months.length - 1) * gap) / 2

  const bars = []
  months.forEach((m, i) => {
    const cx = startX + i * gap
    bars.push({ cx: cx - 0.2, h: m.receitas * maxHeight, s: 0.06 })
    bars.push({ cx: cx + 0.2, h: m.despesas * maxHeight, s: 0.94 })
  })
  // Pontos proporcionais à área de cada barra: densidade visual uniforme.
  const areaOf = (b) => 2 * (w + d) * b.h + w * d
  const totalArea = bars.reduce((a, b) => a + areaOf(b), 0)

  const floorCount = Math.floor(count * floorShare)
  const barCount = count - floorCount
  let i = 0
  bars.forEach((b, bi) => {
    const n = bi === bars.length - 1 ? barCount - i : Math.round((areaOf(b) / totalArea) * barCount)
    for (let k = 0; k < n && i < barCount; k++, i++) {
      const [x, y, z] = pointOnBox(rng, b.cx, 0, w, b.h, d, y0)
      writePoint(out, i, x, y, z, b.s)
    }
  })
  // Eixo/piso: linhas de base em tom de tinta (escalar 0,5).
  const span = months.length * gap
  for (; i < count; i++) {
    const onAxis = rng() < 0.5
    const x = range(rng, -span / 2, span / 2)
    const z = onAxis ? range(rng, -0.01, 0.01) : Math.round(range(rng, -2, 2)) * 0.35
    writePoint(out, i, x, y0 - 0.02, z, 0.5)
  }
  return out
}
