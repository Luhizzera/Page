/**
 * Converte o avanço de cada transição (0..1) num progresso global contínuo.
 *
 * transições = [t1, t2, ..., tn], uma por fronteira entre seções.
 * progresso = soma das transições.
 *
 * Por que somar em vez de "pegar a seção ativa"? Porque a soma é contínua:
 * não existe salto quando o usuário cruza uma fronteira devagar ou volta.
 * E é uma função pura, então dá para testar sem navegador.
 *
 * @param {number[]} transitions valores em [0, 1]
 */
export function globalProgress(transitions) {
  let sum = 0
  for (const t of transitions) {
    if (!Number.isFinite(t)) continue // ScrollTrigger pode reportar NaN antes do primeiro refresh
    sum += Math.min(1, Math.max(0, t))
  }
  return sum
}

/** "t = 0.42": progresso normalizado com 2 casas, para o eixo lateral. */
export function formatTime(progress, maxProgress) {
  if (maxProgress <= 0) return '0.00'
  return (Math.min(1, Math.max(0, progress / maxProgress))).toFixed(2)
}
