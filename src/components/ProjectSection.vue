<script setup>
/**
 * Um projeto = uma seção alta (≈190vh) com um quadro "sticky" de 100vh.
 * A primeira parte da altura faz a transição da cena; o resto deixa a
 * forma parada enquanto a pessoa lê. Componente só de apresentação:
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
  <section class="project" :aria-labelledby="`${project.id}-title`">
    <div class="project__frame">
      <article class="project__panel">
        <p class="label" data-reveal>{{ project.kind }}</p>
        <h2 :id="`${project.id}-title`" class="project__name" tabindex="-1" data-reveal>{{ project.name }}</h2>
        <p class="project__summary" data-reveal>{{ project.summary }}</p>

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
          <a class="project__link" :href="project.repo" target="_blank" rel="noopener">
            Ver código no GitHub<span aria-hidden="true"> ↗</span>
          </a>
        </div>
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
  justify-self: end;
  max-width: 26rem;
  margin: 0;
  text-align: right;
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

@media (max-width: 959px) {
  .project__frame {
    padding-left: var(--gutter);
  }
  /* Painel embaixo, figura visível em cima. */
  .project__panel {
    align-self: end;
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
  .project__fig {
    justify-self: start;
    text-align: left;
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
