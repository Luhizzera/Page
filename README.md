# Portfólio: do solver ao campo

Landing page com uma cena WebGL dirigida por scroll. Uma única nuvem de
partículas (até 39 mil) muda de forma a cada seção, e cada forma representa
um projeto:

| Estado | Seção | O que as partículas desenham |
|---|---|---|
| 0 | Início | Malha cartesiana uniforme, o `t = 0` da simulação |
| 1 | EtherRise (destaque) | Árvore genética radial: gênese no centro, um anel por geração |
| 2 | Aether CFD Engine | Linhas de corrente de escoamento potencial em torno de uma esfera (física real, integradas com RK4) |
| 3 | SurveyOS | Relevo com colunas nos pontos de vistoria |
| 4 | FinanceOS | Barras de receitas e despesas de 6 meses (dados ilustrativos) |
| 5 | Aula Market | As 4 camadas do curso, empilhadas na ordem das aulas |
| 6 | Contato | Repouso: as partículas assentam num plano |

## Rodar

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

## Arquitetura

```
src/
├── data/projects.js          FONTE ÚNICA: textos, métricas e a forma 3D de cada projeto
├── three/                    Cena 3D (não importa nada do Vue)
│   ├── Experience.js         renderer, câmera, loop, ciclo de vida (start/stop/dispose)
│   ├── ParticleField.js      geometria + ShaderMaterial; morph de 7 estados
│   ├── math.js               funções puras do loop (damp, sampleStates)
│   ├── choreography.js       estágios do scroll: ordem, caminho, leitura, eixo, órbita
│   ├── shapes/               geradores puros: (count, rng) → Float32Array(count*4)
│   └── shaders/              GLSL: morph, curl noise, mapa de cores
├── scroll/                   DOM → número (não importa nada do three)
│   ├── ScrollController.js   ScrollTrigger por transição e por leitura de seção
│   └── progress.js           funções puras (globalProgress, formatTime)
├── composables/useExperience.js   ponte Vue ↔ cena (montar, desmontar, fallback)
└── components/               apresentação pura: recebem dados por props
```

### Fluxo de um frame

```
scroll do usuário
  → ScrollTrigger.onUpdate (transições e leituras se alternam, sem buraco)
  → transitions[i], dwells[i] ∈ [0,1]
  → p = Σ transitions (0..6), dwell = 1 + Σ dwells     (contínuos)
  → Experience.setProgress(p, dwell)                   (só guarda os alvos)

requestAnimationFrame
  → progress, dwell = damp(..., λ, dt)                 (suavização independente de fps)
  → uniforms uProgress, uDwell, uDwellState            (3 floats para a GPU)
  → vertex shader: caminho curvo de aS[seg] a aS[seg+1],
    saída e chegada na ordem de cada forma             (39 mil partículas, 1 draw call)
  → câmera orbita durante a leitura
  → onFrame(progress, dwell) → TimeAxis.update()       (escrita direta no DOM)
```

### Estágios do scroll (os "nós")

Antes, cada forma ficava parada por ~120vh e trocava inteira em 70vh, com a
ordem das partículas sorteada: 60% dos passos de scroll não mudavam nada na
tela e o resto mudava de uma vez. Agora cada seção passa por quatro estágios:

| Estágio | Scroll | O que acontece |
|---|---|---|
| leitura | topo da seção a 30% → fim da seção 40vh abaixo da tela | forma completa; uma frente de luz percorre a forma na ordem dela e a câmera orbita ±12° |
| soltar | início da transição (110vh) | partículas deixam a forma na ordem dela (raiz → folhas, base → topo) |
| fluxo | meio | caminho curvo (Bézier com ponto de controle desviado por curl noise) |
| montar | fim | chegam na ordem da próxima forma (o escoamento se monta de montante para jusante) |

- A **ordem** de cada forma é uma função `order(x, y, z, escalar)` no registro
  de `shapes/index.js`, convertida em posto (`computeOrder`): cada fatia igual
  de scroll move a mesma quantidade de partículas.
- O caminho curvo depende só da posição, não do tempo: voltar o scroll refaz o
  mesmo caminho ao contrário.
- `choreography.js` tem a cópia em JS da conta que o shader faz. Os testes
  conferem que toda partícula começa em 0 e termina em 1, que nunca anda para
  trás, que não há trecho parado e que as constantes do shader são as mesmas.
- O eixo lateral mostra os nós como pontos menores, e o marcador anda também
  durante a leitura.

### Decisões e trade-offs

- **Morph na GPU com atributos pré-calculados.** As 7 formas são geradas uma
  vez na CPU e enviadas como 7 atributos `vec4` (xyz + escalar de cor). Custo:
  39 304 partículas × 160 bytes (7 `vec4` de forma + 2 `vec4` de ordem + `position` + `aRandom`) ≈ 6,3 MB de VRAM no desktop. Ganho: a cada frame só um `float` atravessa
  o barramento CPU→GPU. A alternativa (recalcular posições em JS a cada frame)
  custaria cerca de 39 mil × 3 operações por frame na thread principal, competindo
  com o scroll.
- **Limite de 7 estados.** O WebGL garante pelo menos 16 atributos por vértice;
  usamos 11 (a ordem dos 7 estados vai empacotada em 2 `vec4`). Um sexto projeto exige um atributo a mais no shader e em
  `MAX_STATES`. O `ParticleField` lança um erro claro se o número não bater.
- **Progresso por soma, não por "seção ativa".** A soma é contínua e não salta
  quando o usuário cruza uma fronteira devagar ou volta.
- **Hot path fora da reatividade.** O eixo `t` é atualizado a 60 fps escrevendo
  direto no DOM (`ref.style`), sem estado reativo do Vue.
- **Degradação graciosa.** Sem WebGL, o `useExperience` captura
  `WebGLUnavailableError`, esconde o canvas e mantém o eixo funcionando.
  O conteúdo é o texto; a cena é um extra.
- **Acessibilidade.** Com `prefers-reduced-motion`, o movimento ambiente, a
  paralaxe, a turbulência, a órbita da câmera, o desvio do caminho e as revelações de texto ficam desligados, e a transição de forma fica
  quase instantânea, presa ao scroll que o usuário controla. Há foco visível e
  ordem semântica (`dt`/`dd`, `aria-expanded`), e o eixo lateral funciona como navegação.

### Projeto em destaque

`featured: true` num registro de `projects.js` muda só a apresentação: selo,
painel mais largo e com brilho, prévia clicável (`preview`), botão para a demo
(`demo`) e um aviso curto (`note`). O componente é o mesmo, por modificador de
classe. Hoje o destaque é o EtherRise, primeiro da lista para ser o primeiro
projeto visto depois da abertura. A prévia é uma captura da demo pública
(`src/assets/etherrise-pregao.jpg`) e some no celular, onde a figura 3D
precisa do espaço.

### Como adicionar ou trocar um projeto

1. Edite `src/data/projects.js`.
2. Se precisar de uma forma nova, crie `src/three/shapes/minhaForma.js` seguindo
   o contrato `(count, rng) → Float32Array(count * 4)` e registre-a em
   `shapes/index.js`, com a posição da câmera e a função `order` (em que
   ordem as partículas saem e chegam nela).
3. Rode `npm test`: o teste de contrato confere tamanho, `NaN`, limites e escalar
   de toda forma registrada.

Os repositórios privados ficam de fora de propósito, porque esta página é pública.

## Deploy

`.github/workflows/deploy.yml` roda os testes, gera o build e publica no GitHub
Pages a cada push na `main`. Em pull requests roda só o build, sem deploy.
As actions são fixadas pelo SHA completo do commit, uma exigência da política do
repositório. Para atualizar uma action, troque o SHA e o comentário de versão juntos. Para ativar: **Settings → Pages → Source: GitHub
Actions**. O `base: './'` do Vite faz o build funcionar em qualquer subcaminho.
