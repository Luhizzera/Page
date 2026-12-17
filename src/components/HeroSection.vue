<script setup>
import { profile } from '../data/projects.js'
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero__inner">
      <p class="label" data-reveal>{{ profile.handle }} — {{ profile.role }}</p>
      <h1 id="hero-title" class="hero__title" tabindex="-1" data-reveal>Do solver<br /><span class="hero__title-alt">ao campo.</span></h1>
      <p class="hero__lede" data-reveal>
        Construo sistemas inteiros: o núcleo numérico em C++, a API, o banco de dados e a tela que alguém usa todo dia.
        Cada projeto abaixo é um estado desta mesma simulação. Role a página para avançar o tempo.
      </p>
      <p class="hero__meta label" data-reveal>{{ profile.focus }}</p>
    </div>
    <p class="hero__fig label" aria-hidden="true">fig. 0 — malha cartesiana, t = 0</p>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  min-height: 100vh;
  min-height: 100svh;
  display: grid;
  align-items: end;
  padding: var(--gutter);
  padding-left: calc(var(--axis-w) + var(--gutter));
  padding-bottom: clamp(3rem, 10vh, 7rem);
}

.hero__inner {
  max-width: 46rem;
}

.hero__title {
  margin: 0.4em 0 0.35em;
  font-family: var(--font-display);
  font-size: var(--step-4);
  font-stretch: 62%;
  font-weight: 700;
  line-height: 0.86;
  letter-spacing: -0.005em;
  text-transform: uppercase;
}

/* Segunda linha em contorno: mesmo peso visual, menos massa de tinta. */
.hero__title-alt {
  color: transparent;
  -webkit-text-stroke: 1.5px var(--ink);
}

@supports not (-webkit-text-stroke: 1px black) {
  .hero__title-alt {
    color: var(--ink);
  }
}

.hero__lede {
  max-width: 34rem;
  margin: 0;
  font-size: var(--step-1);
  line-height: 1.5;
  font-weight: 350;
}

.hero__meta {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 2rem;
}

.hero__meta::before {
  content: '';
  width: 2rem;
  height: 1px;
  background: var(--warm);
}

.hero__fig {
  position: absolute;
  right: var(--gutter);
  bottom: clamp(3rem, 10vh, 7rem);
  margin: 0;
}

@media (max-width: 959px) {
  .hero {
    padding-left: var(--gutter);
    align-items: center;
  }
  .hero__inner {
    padding: 1.25rem;
    margin: -1.25rem;
    background: color-mix(in srgb, var(--paper) 68%, transparent);
    backdrop-filter: blur(6px);
    border-radius: var(--radius);
  }
  .hero__fig {
    display: none;
  }
}
</style>
