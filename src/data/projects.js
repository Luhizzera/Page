/**
 * Fonte única de dados do portfólio.
 *
 * Por que um módulo de dados separado (em vez de texto direto nos .vue)?
 * - O mesmo registro alimenta DUAS camadas: o DOM (texto, chips, métricas)
 *   e a cena WebGL (`shape` escolhe a forma que as partículas assumem).
 * - Trocar/adicionar um projeto é editar UM arquivo, sem tocar em componente.
 * - Funciona como um "DAO estático": se um dia vier de uma API, só esta
 *   camada muda — os componentes continuam recebendo o mesmo formato.
 *
 * Todos os números abaixo foram medidos nos repositórios (dez/2026). Os do
 * EtherRise vêm do README da vitrine, porque o sistema completo é privado.
 * Repositórios privados ficam de fora de propósito: esta página é pública.
 */

export const profile = {
  handle: 'Luhizzera',
  github: 'https://github.com/Luhizzera',
  role: 'Desenvolvedor full-stack',
  focus: 'Vue · Node.js · MySQL · C++ numérico',
}

/**
 * @typedef {Object} Metric
 * @property {string} value  número em destaque
 * @property {string} label  o que o número mede
 *
 * @typedef {Object} Project
 * @property {string}   id
 * @property {string}   name
 * @property {string}   kind      categoria curta (eyebrow)
 * @property {string}   summary   uma frase: o que o sistema faz
 * @property {string[]} details   2–3 decisões técnicas que valem ser lidas
 * @property {string[]} stack
 * @property {Metric[]} metrics
 * @property {string}   repo      URL pública
 * @property {'flow'|'terrain'|'bars'|'layers'|'genetree'} shape  forma 3D (ver three/shapes)
 * @property {string}   caption   legenda da figura 3D (o que as partículas desenham)
 * @property {boolean}  [featured] projeto em destaque: layout maior, prévia e demo
 * @property {string}   [demo]     URL da demonstração ao vivo
 * @property {{ src: string, alt: string }} [preview]  captura da demo
 * @property {string}   [note]     aviso curto exibido junto da demo
 */

/** @type {Project[]} */
export const projects = [
  {
    // Primeiro da lista de propósito: é o primeiro projeto que a pessoa vê
    // depois da abertura, e o único com demonstração que roda no navegador.
    id: 'etherrise',
    name: 'EtherRise',
    kind: 'Vida artificial · simulação de mercado',
    summary:
      'Agentes de trading com genoma e capital próprio que nascem, operam, replicam com mutação e morrem, numa simulação determinística. O Pregão mostra a arena como um salão 3D.',
    details: [
      'Arena como função pura: (spec, candles, entradas) → lotes de eventos com hash. Ao reiniciar, o runner re-simula e confere cada hash, então qualquer desvio aparece na hora.',
      'Máquina do tempo sem custo de rede: cada evento já carrega o estado do agente, e o cliente indexa a história uma vez e faz busca binária nela.',
      'EMA, RSI e ATR incrementais: backtest e arena alimentam o mesmo motor em ordem, equivalentes por construção.',
    ],
    stack: ['TypeScript', 'Node 24', 'PostgreSQL 17', 'pg-boss', 'Vitest', 'Three.js'],
    metrics: [
      { value: '428', label: 'testes automatizados' },
      { value: '34', label: 'ADRs registradas' },
      { value: '9,4k', label: 'linhas de TypeScript' },
    ],
    repo: 'https://github.com/Luhizzera/etherrise-vitrine',
    demo: 'https://luhizzera.github.io/etherrise-vitrine/',
    preview: {
      // new URL(..., import.meta.url): o Vite copia o arquivo para o build com
      // hash no nome; no Node (testes) vira um file:// válido, sem quebrar o import.
      src: new URL('../assets/etherrise-pregao.jpg', import.meta.url).href,
      alt: 'Pregão do EtherRise: salão 3D com as mesas dos agentes, resumo da colônia, ranking e atividades recentes.',
    },
    note: 'Dados sintéticos. Nenhum capital real é operado.',
    featured: true,
    shape: 'genetree',
    caption: 'Árvore genética radial. A gênese fica no centro e cada anel é uma geração; a cor vai do azul (gênese) ao vermelho (mais nova).',
  },
  {
    id: 'aether',
    name: 'Aether CFD Engine',
    kind: 'Motor de simulação de fluidos',
    summary:
      'Núcleo numérico em C++ que resolve Navier-Stokes incompressível em 2D e 3D, com camada Python para orquestração, API e IA.',
    details: [
      'Malha staggered (MAC) em 3D: divergência na ordem de 1e-13, sem o checkerboard da malha colocalizada.',
      'Turbulência em camadas: comprimento de mistura, k-ε, k-ω SST, LES de Smagorinsky e DES, validados contra a lei da parede.',
      'Tetraedralização de Delaunay (Bowyer-Watson) com predicados robustos e marching cubes no pós-processamento.',
    ],
    stack: ['C++17', 'CMake', 'Python', 'pybind11', 'CUDA', 'OpenGL 3.3'],
    metrics: [
      { value: '33k', label: 'linhas de C++' },
      { value: '11', label: 'suítes de teste C++' },
      { value: '5', label: 'solvers lineares (CG → BiCGSTAB)' },
    ],
    repo: 'https://github.com/Luhizzera/win3d',
    shape: 'flow',
    caption: 'Escoamento potencial em torno de uma esfera, integrado com RK4. A cor indica a velocidade local.',
  },
  {
    id: 'surveyos',
    name: 'SurveyOS',
    kind: 'Operações de campo',
    summary:
      'Sistema de ordens de serviço para equipes de campo: vistoria, manutenção e certificação, do backlog no mapa ao relatório exportado.',
    details: [
      'Execução mobile por etapas, com fotos georreferenciadas anexadas à ordem.',
      'Relatórios gerados no cliente em PDF, DOCX e XLSX a partir do mesmo modelo de dados.',
      'Fluxos críticos (login, manutenção ponta a ponta, exportação) cobertos por testes Playwright.',
    ],
    stack: ['React', 'TypeScript', 'Supabase', 'Tailwind', 'Playwright'],
    metrics: [
      { value: '3', label: 'fluxos de ordem de serviço' },
      { value: '25', label: 'migrations de banco' },
      { value: '3', label: 'formatos de exportação' },
    ],
    repo: 'https://github.com/Luhizzera/Relator_zaaz1.0',
    shape: 'terrain',
    caption: 'Relevo com pontos de vistoria. Cada coluna marca um local visitado pela equipe.',
  },
  {
    id: 'financeos',
    name: 'FinanceOS',
    kind: 'Finanças pessoais',
    summary:
      'Painel de receitas, despesas e metas com sincronização em tempo real e indicadores calculados no cliente.',
    details: [
      'Estado em Pinia com getters derivados: saldo, saúde financeira e gastos por categoria.',
      'Leitura em tempo real com onSnapshot do Firestore, e listeners cancelados ao sair.',
      'Rotas protegidas por guarda de autenticação no Vue Router.',
    ],
    stack: ['Vue 3', 'Pinia', 'Firebase', 'Chart.js', 'Vite'],
    metrics: [
      { value: '6', label: 'meses no resumo mensal' },
      { value: '4', label: 'telas autenticadas' },
      { value: '0', label: 'servidores próprios' },
    ],
    repo: 'https://github.com/Luhizzera/FinanceOS',
    shape: 'bars',
    caption: 'Resumo de seis meses com dados ilustrativos. Azul são as receitas, vermelho as despesas.',
  },
  {
    id: 'aula-market',
    name: 'Aula Market',
    kind: 'Projeto didático',
    summary:
      'Loja em Vue construída em quatro aulas. Cada uma acrescenta uma camada de arquitetura e explica por que ela existe.',
    details: [
      '1. Alicerce: Firebase configurado em um único módulo.',
      '2. Fiação: usuário em Pinia, com authIsReady para evitar que telas protegidas pisquem.',
      '3. Portas: meta.requiresAuth e beforeEach no Vue Router.',
      '4. Armário: CRUD no Firestore, sempre salvando o userId como dono do dado.',
    ],
    stack: ['Vue 3', 'Pinia', 'Vue Router', 'Firestore'],
    metrics: [
      { value: '4', label: 'aulas em sequência' },
      { value: '3', label: 'stores Pinia' },
      { value: '5', label: 'telas' },
    ],
    repo: 'https://github.com/Luhizzera/Aula_Market',
    shape: 'layers',
    caption: 'As quatro camadas da aplicação, empilhadas na ordem em que são ensinadas.',
  },
]

/**
 * Sequência de estados da cena, na ordem do scroll.
 * Índice no array = valor inteiro de `progress` na cena.
 * hero → projetos → encerramento.
 */
export const sceneStates = ['grid', ...projects.map((p) => p.shape), 'rest']
