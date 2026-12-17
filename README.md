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
│   ├── shapes/               geradores puros: (count, rng) → Float32Array(count*4)
│   └── shaders/              GLSL: morph, curl noise, mapa de cores
├── scroll/                   DOM → número (não importa nada do three)
│   ├── ScrollController.js   ScrollTrigger por fronteira de seção
│   └── progress.js           funções puras (globalProgress, formatTime)
├── composables/useExperience.js   ponte Vue ↔ cena (montar, desmontar, fallback)
└── components/               apresentação pura: recebem dados por props
```

### Fluxo de um frame

```
scroll do usuário
  → ScrollTrigger.onUpdate (uma instância por fronteira entre seções)
  → transitions[i] ∈ [0,1]
  → globalProgress(transitions) = Σ transitions        (contínuo, 0..6)
  → Experience.setProgress(p)                          (só guarda o alvo)

requestAnimationFrame
  → progress = damp(progress, alvo, λ, dt)             (suavização independente de fps)
  → uniform uProgress = progress                       (1 float para a GPU)
  → vertex shader: mistura aS[seg] e aS[seg+1]          (39 mil partículas, 1 draw call)
  → onFrame(progress) → TimeAxis.update()              (escrita direta no DOM)
```

### Decisões e trade-offs

- **Morph na GPU com atributos pré-calculados.** As 7 formas são geradas uma
  vez na CPU e enviadas como 7 atributos `vec4` (xyz + escalar de cor). Custo:
  39 304 partículas × 128 bytes (7 `vec4` + `position` + `aRandom`) ≈ 5,0 MB de VRAM no desktop. Ganho: a cada frame só um `float` atravessa
  o barramento CPU→GPU. A alternativa (recalcular posições em JS a cada frame)
  custaria cerca de 39 mil × 3 operações por frame na thread principal, competindo
  com o scroll.
- **Limite de 7 estados.** O WebGL garante pelo menos 16 atributos por vértice;
  usamos 9. Um sexto projeto exige um atributo a mais no shader e em
  `MAX_STATES`. O `ParticleField` lança um erro claro se o número não bater.
- **Progresso por soma, não por "seção ativa".** A soma é contínua e não salta
  quando o usuário cruza uma fronteira devagar ou volta.
- **Hot path fora da reatividade.** O eixo `t` é atualizado a 60 fps escrevendo
  direto no DOM (`ref.style`), sem estado reativo do Vue.
- **Degradação graciosa.** Sem WebGL, o `useExperience` captura
  `WebGLUnavailableError`, esconde o canvas e mantém o eixo funcionando.
  O conteúdo é o texto; a cena é um extra.
- **Acessibilidade.** Com `prefers-reduced-motion`, o movimento ambiente, a
  paralaxe, a turbulência e as revelações de texto ficam desligados, e a transição de forma fica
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
   `shapes/index.js`, com a posição da câmera.
3. Rode `npm test`: o teste de contrato confere tamanho, `NaN`, limites e escalar
   de toda forma registrada.

Os repositórios privados ficam de fora de propósito, porque esta página é pública.

## Deploy

`.github/workflows/deploy.yml` roda os testes, gera o build e publica no GitHub
Pages a cada push na `main`. Em pull requests roda só o build, sem deploy.
As actions são fixadas pelo SHA completo do commit, uma exigência da política do
repositório. Para atualizar uma action, troque o SHA e o comentário de versão juntos. Para ativar: **Settings → Pages → Source: GitHub
Actions**. O `base: './'` do Vite faz o build funcionar em qualquer subcaminho.
