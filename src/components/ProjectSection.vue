<script setup>
/**
 * Um projeto = uma seção alta (≈190vh). A primeira parte da altura faz a
 * transição da cena; o resto deixa a forma parada enquanto a pessoa lê.
 * Desktop: quadro "sticky" de 100vh, com painel à esquerda e figura à direita.
 * Mobile: quadro em fluxo normal, com uma janela livre no topo para a figura. Componente só de apresentação:
 * recebe o registro pronto de data/projects.js e não busca nada.
 */
import { ref } from 'vue'

defineProps({
  project: { type: Object, required: true },
  figure: { type: Number, required: true },
})

// Só tem efeito no mobile (ver CSS): no desktop a lista está sempre visível.
const detailsOpen = ref(false)
</script>

<template>
  <section class="project" :class="{ 'project--featured': project.featured }" :aria-labelledby="`${project.id}-title`">
    <div class="project__frame">
      <article class="project__panel">
        <p v-if="project.featured" class="project__badge" data-reveal>Projeto em destaque</p>
        <p class="label" data-reveal>{{ project.kind }}</p>
        <h2 :id="`${project.id}-title`" class="project__name" tabindex="-1" data-reveal>{{ project.name }}</h2>
        <p class="project__summary" data-reveal>{{ project.summary }}</p>

        <!-- Prévia clicável: leva à demo ao vivo. A imagem é decorativa em
             relação ao link (o texto do link já diz para onde vai), mas o alt
             descreve a tela para quem não a vê. -->
        <a
          v-if="project.preview && project.demo"
          class="project__preview"
          :href="project.demo"
          target="_blank"
          rel="noopener"
          data-reveal
        >
          <img :src="project.preview.src" :alt="project.preview.alt" width="1440" height="900" loading="lazy" decoding="async" />
          <span class="project__preview-tag">Demo ao vivo<span aria-hidden="true"> ↗</span></span>
        </a>

        <button
          type="button"
          class="project__toggle"
          :aria-expanded="detailsOpen"
          :aria-controls="`${project.id}-details`"
          @click="detailsOpen = !detailsOpen"
        >
          {{ detailsOpen ? 'Ocultar detalhes técnicos' : 'Ver detalhes técnicos' }}
        </button>
        <ul :id="`${project.id}-details`" class="project__details" :class="{ 'is-open': detailsOpen }" data-reveal>
          <li v-for="d in project.details" :key="d">{{ d }}</li>
        </ul>

        <dl class="project__metrics" data-reveal>
          <div v-for="m in project.metrics" :key="m.label">
            <dt>{{ m.label }}</dt>
            <dd>{{ m.value }}</dd>
          </div>
        </dl>

        <div class="project__foot" data-reveal>
          <ul class="project__stack" aria-label="Tecnologias">
            <li v-for="s in project.stack" :key="s">{{ s }}</li>
          </ul>
          <div class="project__links">
            <a v-if="project.demo" class="project__cta" :href="project.demo" target="_blank" rel="noopener">
              Abrir a demo<span aria-hidden="true"> ↗</span>
            </a>
            <a class="project__link" :href="project.repo" target="_blank" rel="noopener">
              Ver código no GitHub<span aria-hidden="true"> ↗</span>
            </a>
          </div>
        </div>
        <p v-if="project.note" class="project__note" data-reveal>{{ project.note }}</p>
      </article>

      <p class="project__fig label">
        <span class="project__fig-n">fig. {{ figure }}</span> {{ project.caption }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.project {
  position: relative;
  min-height: 190vh;
}

.project__frame {
  position: sticky;
  top: 0;
  min-height: 100vh;
  min-height: 100svh;
  display: grid;
  grid-template-rows: 1fr auto;
  padding: clamp(2rem, 8vh, 5rem) var(--gutter) clamp(1.5rem, 5vh, 3rem);
  padding-left: calc(var(--axis-w) + var(--gutter));
}

.project__panel {
  align-self: center;
  max-width: var(--panel-w);
  position: relative;
  padding: clamp(1.5rem, 2.8vw, 2.25rem);
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--paper-raised) 78%, transparent),
    color-mix(in srgb, var(--paper) 70%, transparent)
  );
  backdrop-filter: blur(14px) saturate(1.2);
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  box-shadow:
    0 1px 0 rgb(255 255 255 / 0.04) inset,
    0 30px 60px -30px rgb(0 0 0 / 0.6);
}

/* Acento no topo: um traço curto no lugar da antiga borda cheia. */
.project__panel::before {
  content: '';
  position: absolute;
  top: -1px;
  left: clamp(1.5rem, 2.8vw, 2.25rem);
  width: 3rem;
  height: 2px;
  background: linear-gradient(90deg, var(--warm), var(--cool));
  border-radius: 2px;
}

.project__name {
  margin: 0.25em 0 0.3em;
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 1.5rem + 3.6vw, 4.5rem);
  font-stretch: 62%;
  font-weight: 700;
  line-height: 0.92;
  letter-spacing: 0.005em;
  text-transform: uppercase;
}

.project__summary {
  margin: 0 0 1.25rem;
  font-size: 1.1875rem;
  line-height: 1.5;
  font-weight: 350;
}

.project__details {
  margin: 0 0 1.5rem;
  padding: 0 0 0 1.1rem;
  font-size: 0.94rem;
  line-height: 1.55;
  color: var(--ink-soft);
}

.project__details li + li {
  margin-top: 0.35rem;
}

.project__details li::marker {
  color: var(--warm);
}

.project__metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin: 0 0 1.5rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--hairline);
}

.project__metrics div {
  display: flex;
  flex-direction: column;
}

/* No HTML o rótulo (dt) vem antes do valor (dd), que é a ordem semântica.
   Visualmente o número vai para cima. Alinhado pelo topo: rótulos de 1 ou 2
   linhas não desalinham os números. */
.project__metrics dd {
  order: -1;
}

.project__metrics dd {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--step-2);
  font-weight: 400;
  color: var(--ink);
  white-space: nowrap;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.project__metrics dt {
  margin-top: 0.3rem;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  line-height: 1.35;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--graphite);
}

.project__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.project__stack {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.project__stack li {
  padding: 0.2rem 0.6rem;
  border: 1px solid var(--hairline);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.03);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--graphite);
}

.project__link {
  font-family: var(--font-mono);
  font-size: var(--step--1);
  font-weight: 500;
  color: var(--ink);
  text-decoration-thickness: 1px;
  text-decoration-color: var(--rule);
  text-underline-offset: 0.3em;
}

.project__link:hover {
  color: var(--warm);
  text-decoration-color: currentColor;
}

.project__fig {
  /* Na coluna do painel, embaixo dele. A figura é deslocada para a direita
     (Experience.shiftFor) e pode chegar até o canto inferior direito; à
     esquerda ela nunca chega, então a legenda não se sobrepõe a ela. */
  justify-self: start;
  max-width: var(--panel-w);
  margin: 0;
  padding-top: 0.75rem;
  text-transform: none;
  letter-spacing: 0.01em;
}

.project__fig-n {
  color: var(--ink);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.project__toggle {
  display: none;
}

.project__links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.25rem;
}

/* ---------- Destaque ----------
   Tudo por modificador de classe: o componente continua um só, e um projeto
   vira destaque mudando um campo em data/projects.js. */
.project--featured {
  min-height: 230vh; /* mais tempo de leitura com a forma parada */
}

.project--featured .project__panel {
  max-width: 40rem;
  border-color: color-mix(in srgb, var(--warm) 22%, var(--hairline));
  box-shadow:
    0 1px 0 rgb(255 255 255 / 0.05) inset,
    0 0 0 1px rgb(255 74 92 / 0.04),
    0 40px 80px -30px rgb(0 0 0 / 0.7),
    0 0 90px -40px rgb(79 111 255 / 0.45);
}

.project--featured .project__panel::before {
  width: 6rem;
}

.project__badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 0 0.9rem;
  padding: 0.25rem 0.7rem 0.25rem 0.55rem;
  border: 1px solid color-mix(in srgb, var(--warm) 45%, transparent);
  border-radius: 999px;
  background: rgb(255 74 92 / 0.08);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink);
}

.project__badge::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--warm);
  box-shadow: 0 0 8px var(--warm);
}

.project__preview {
  position: relative;
  display: block;
  margin: 0 0 1.25rem;
  overflow: hidden;
  border: 1px solid var(--hairline);
  border-radius: calc(var(--radius) - 2px);
  aspect-ratio: 16 / 6.2;
  background: var(--paper-deep);
}

.project__preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 30%;
  transition: transform 0.6s var(--ease-out), filter 0.4s;
  filter: saturate(0.92) brightness(0.92);
}

.project__preview:hover img,
.project__preview:focus-visible img {
  transform: scale(1.03);
  filter: none;
}

.project__preview-tag {
  position: absolute;
  right: 0.6rem;
  bottom: 0.6rem;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: rgb(6 8 11 / 0.78);
  backdrop-filter: blur(6px);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  color: var(--ink);
}

.project__cta {
  display: inline-flex;
  align-items: center;
  gap: 0.35em; /* em flex o espaço antes do ↗ colapsa; o gap substitui */
  padding: 0.5rem 0.95rem;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--warm), color-mix(in srgb, var(--warm) 55%, var(--cool)));
  font-family: var(--font-mono);
  font-size: var(--step--1);
  font-weight: 600;
  color: #fff;
  text-decoration: none;
  transition: filter 0.2s, transform 0.2s var(--ease-out);
}

.project__cta:hover {
  filter: brightness(1.12);
  transform: translateY(-1px);
}

.project__note {
  margin: 1rem 0 0;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  color: var(--graphite);
}

/* No destaque a prévia ocupa o espaço da lista: os detalhes ficam atrás do
   botão também no desktop, senão o painel passa da altura da tela. */
.project--featured .project__toggle {
  display: block;
  margin: 0 0 1rem;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--font-mono);
  font-size: var(--step--1);
  color: var(--ink);
  text-decoration: underline;
  text-underline-offset: 0.25em;
  cursor: pointer;
}

.project--featured .project__details:not(.is-open) {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .project__preview img,
  .project__cta {
    transition: none;
  }
}

@media (max-width: 959px) {
  /* Sem sticky no mobile. Com o quadro preso numa tela, um painel mais alto
     que ~55% dela (o destaque, com selo, demo e nota) cobria a figura
     inteira. Em fluxo normal: os primeiros 46svh ficam livres para a figura
     (a cena sobe 24% via shiftFor), a legenda fica logo abaixo dela e o
     painel rola por cima depois, seja qual for a altura dele. */
  .project__frame {
    position: relative;
    min-height: 0;
    grid-template-rows: auto auto;
    align-content: start;
    padding-top: 46svh;
    padding-left: var(--gutter);
  }
  .project__panel {
    align-self: start;
  }
  .project__fig {
    order: -1;
    padding: 0 0 0.75rem;
  }
  .project__toggle {
    display: block;
    margin: 0 0 1rem;
    padding: 0;
    border: 0;
    background: none;
    font-family: var(--font-mono);
    font-size: var(--step--1);
    color: var(--ink);
    text-decoration: underline;
    text-underline-offset: 0.25em;
    cursor: pointer;
  }
  .project__details:not(.is-open) {
    display: none;
  }
  .project__summary {
    font-size: 1.0625rem;
  }
  /* No celular a figura 3D precisa do espaço de cima; a demo continua a um
     toque, pelo botão "Abrir a demo". */
  .project__preview {
    display: none;
  }
}

@media (max-width: 520px) {
  .project__metrics {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.6rem;
  }
  .project__details {
    font-size: 0.92rem;
  }
}
</style>
