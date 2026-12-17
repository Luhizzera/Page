import { range, writePoint } from './random.js'

/**
 * Árvore genética radial do EtherRise: cada nó é um genoma, cada aresta uma
 * replicação com mutação. A raiz (gênese) fica no centro e cada geração
 * ocupa um anel mais afastado, como na aba "Árvore genética" do Pregão.
 *
 * Duas etapas, separadas de propósito:
 * 1. buildGeneTree: só topologia + layout (testável sem partículas).
 * 2. generateGeneTree: amostra partículas sobre arestas e nós.
 */

/**
 * @typedef {{ depth: number, parent: number, angle: number, x: number, y: number, z: number, leaf: boolean }} TreeNode
 */

/**
 * Gera a topologia e o layout radial.
 *
 * Layout por "fatia angular": cada nó recebe um intervalo de ângulo
 * proporcional ao número de folhas da sua subárvore. É o algoritmo clássico
 * de árvore radial: garante que irmãos nunca se cruzem.
 *
 * @param {() => number} rng
 * @param {{ maxDepth?: number, maxNodes?: number, ring?: number }} opts
 * @returns {TreeNode[]} nós em ordem de criação (pai sempre antes do filho)
 */
export function buildGeneTree(rng, { maxDepth = 6, maxNodes = 144, ring = 0.5 } = {}) {
  // 1) Topologia em largura (BFS): cada genoma replica 1–3 vezes;
  //    alguns morrem sem filhos (folhas antes da última geração).
  const nodes = [{ depth: 0, parent: -1, children: [] }]
  for (let i = 0; i < nodes.length && nodes.length < maxNodes; i++) {
    const n = nodes[i]
    if (n.depth >= maxDepth) continue
    // A gênese sempre gera vários filhos; depois a chance de morrer sem filho cresce.
    const kids = n.depth === 0 ? 5 : rng() < 0.18 ? 0 : 1 + Math.floor(rng() * 2.6)
    for (let k = 0; k < kids && nodes.length < maxNodes; k++) {
      n.children.push(nodes.length)
      nodes.push({ depth: n.depth + 1, parent: i, children: [] })
    }
  }

  // 2) Folhas por subárvore (de trás para frente: filhos vêm depois dos pais).
  const leaves = new Array(nodes.length).fill(0)
  for (let i = nodes.length - 1; i >= 0; i--) {
    leaves[i] = nodes[i].children.length === 0 ? 1 : nodes[i].children.reduce((s, c) => s + leaves[c], 0)
  }

  // 3) Fatias angulares, de cima para baixo.
  const span = new Array(nodes.length)
  span[0] = [0, Math.PI * 2]
  for (let i = 0; i < nodes.length; i++) {
    const [a0, a1] = span[i]
    let cursor = a0
    for (const c of nodes[i].children) {
      const w = ((a1 - a0) * leaves[c]) / leaves[i]
      span[c] = [cursor, cursor + w]
      cursor += w
    }
  }

  return nodes.map((n, i) => {
    const angle = (span[i][0] + span[i][1]) / 2
    const r = n.depth * ring
    // Leve cúpula: gerações novas descem um pouco, dando volume à figura.
    const y = 0.5 - 0.09 * n.depth * n.depth * 0.5
    return { depth: n.depth, parent: n.parent, angle, x: r * Math.cos(angle), y, z: r * Math.sin(angle), leaf: n.children.length === 0 }
  })
}

export function generateGeneTree(count, rng, { nodeShare = 0.32 } = {}) {
  const out = new Float32Array(count * 4)
  const tree = buildGeneTree(rng)
  const maxDepth = tree.reduce((m, n) => Math.max(m, n.depth), 1)
  const scalarOf = (depth) => 0.08 + (0.84 * depth) / maxDepth // gênese azul → geração nova vermelha

  // Arestas como curvas quadráticas: o ponto de controle fica no raio do pai,
  // mas no ângulo do filho (o "cotovelo" típico de árvore radial).
  const edges = tree.slice(1).map((child) => {
    const p = tree[child.parent]
    const rp = Math.hypot(p.x, p.z)
    const c = [rp * Math.cos(child.angle), p.y, rp * Math.sin(child.angle)]
    const len = Math.hypot(child.x - p.x, child.z - p.z) + 0.05
    return { p, child, c, len }
  })
  // Comprimento acumulado: partículas distribuídas por comprimento, não por aresta.
  const cum = []
  let total = 0
  for (const e of edges) cum.push((total += e.len))

  const nodeCount = Math.floor(count * nodeShare)
  const edgeCount = count - nodeCount

  for (let i = 0; i < edgeCount; i++) {
    const target = rng() * total
    let lo = 0
    let hi = cum.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cum[mid] < target) lo = mid + 1
      else hi = mid
    }
    const { p, child, c } = edges[lo]
    const t = rng()
    const u = 1 - t
    const x = u * u * p.x + 2 * u * t * c[0] + t * t * child.x
    const y = u * u * p.y + 2 * u * t * c[1] + t * t * child.y
    const z = u * u * p.z + 2 * u * t * c[2] + t * t * child.z
    const j = 0.012
    const s = scalarOf(p.depth + t * (child.depth - p.depth))
    writePoint(out, i, x + range(rng, -j, j), y + range(rng, -j, j), z + range(rng, -j, j), s)
  }

  // Nós: pequenos aglomerados. A gênese é o maior; folhas vivas da última
  // geração também se destacam (são os genomas que sobreviveram).
  for (let k = 0; k < nodeCount; k++) {
    const n = tree[k % tree.length]
    const radius = n.depth === 0 ? 0.16 : n.leaf && n.depth === maxDepth ? 0.075 : 0.045
    // Amostra uniforme dentro de uma esfera (raiz cúbica do raio).
    const r = radius * Math.cbrt(rng())
    const th = rng() * Math.PI * 2
    const ph = Math.acos(2 * rng() - 1)
    writePoint(
      out,
      edgeCount + k,
      n.x + r * Math.sin(ph) * Math.cos(th),
      n.y + r * Math.cos(ph),
      n.z + r * Math.sin(ph) * Math.sin(th),
      scalarOf(n.depth),
    )
  }
  return out
}
