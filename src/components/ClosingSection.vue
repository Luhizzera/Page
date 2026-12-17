<script setup>
import { profile } from '../data/projects.js'
</script>

<template>
  <section class="closing" aria-labelledby="closing-title">
    <div class="closing__inner">
      <p class="label" data-reveal>Fim da simulação, t = 1</p>
      <h2 id="closing-title" class="closing__title" tabindex="-1" data-reveal>Tem um sistema para construir?</h2>
      <p class="closing__text" data-reveal>
        Todo o código está aberto no GitHub. Lá você também encontra os outros projetos e pode falar comigo.
      </p>
      <p data-reveal>
        <a class="closing__cta" :href="profile.github" target="_blank" rel="noopener">github.com/{{ profile.handle }}<span aria-hidden="true"> ↗</span></a>
      </p>
    </div>

    <footer class="colophon">
      <p class="label">Esta página</p>
      <p>
        Vue 3, Three.js com shaders próprios e GSAP ScrollTrigger. Até 39 mil partículas, 6 estados pré-calculados e o morph
        inteiro na GPU, em um único draw call. As linhas de corrente da fig. 1 são escoamento potencial real, integrado com RK4.
      </p>
      <a href="https://github.com/Luhizzera/Page" target="_blank" rel="noopener">Código desta página ↗</a>
    </footer>
  </section>
</template>

<style scoped>
.closing {
  min-height: 140vh;
  display: grid;
  grid-template-rows: 1fr auto;
  padding: var(--gutter);
  padding-left: calc(var(--axis-w) + var(--gutter));
}

.closing__inner {
  align-self: start;
  max-width: 44rem;
  padding-top: 22vh;
}

.closing__title {
  margin: 0.3em 0 0.4em;
  font-family: var(--font-display);
  font-size: var(--step-3);
  font-stretch: 62%;
  font-weight: 700;
  line-height: 0.92;
  text-transform: uppercase;
}

.closing__text {
  max-width: 32rem;
  font-size: var(--step-1);
  line-height: 1.5;
  font-weight: 350;
}

.closing__cta {
  display: inline-block;
  margin-top: 0.5rem;
  padding: 0.9rem 1.4rem;
  border: 1px solid color-mix(in srgb, var(--ink) 35%, transparent);
  border-radius: 999px;
  background: rgb(255 255 255 / 0.03);
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: var(--step-0);
  font-weight: 500;
  text-decoration: none;
  transition:
    background-color 0.3s var(--ease-out),
    border-color 0.3s var(--ease-out),
    color 0.3s var(--ease-out);
}

.closing__cta:hover {
  border-color: var(--warm);
  background: var(--warm);
  color: #fff;
}

.colophon {
  display: grid;
  grid-template-columns: 10rem minmax(0, 36rem) auto;
  gap: 1.5rem;
  align-items: baseline;
  padding-top: 1.25rem;
  border-top: 1px solid var(--hairline);
  font-size: 0.9rem;
  color: var(--graphite);
}

.colophon p {
  margin: 0;
}

.colophon a {
  font-family: var(--font-mono);
  font-size: var(--step--1);
  color: var(--ink);
  justify-self: end;
}

@media (max-width: 959px) {
  .closing {
    padding-left: var(--gutter);
  }
  .colophon {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }
  .colophon a {
    justify-self: start;
  }
}
</style>
