<script setup>
import { profile } from '../data/projects.js'
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <div class="hero__inner">
      <p class="label" data-reveal>{{ profile.handle }} — {{ profile.role }}</p>
      <h1 id="hero-title" class="hero__title" tabindex="-1" data-reveal>Do solver<br />ao campo.</h1>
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
  font-weight: 800;
  line-height: 0.84;
  letter-spacing: -0.01em;
  text-transform: uppercase;
}

.hero__lede {
  max-width: 34rem;
  margin: 0;
  font-size: var(--step-1);
  line-height: 1.45;
}

.hero__meta {
  margin-top: 1.5rem;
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
    background: color-mix(in srgb, var(--paper) 72%, transparent);
    backdrop-filter: blur(3px);
  }
  .hero__fig {
    display: none;
  }
}
</style>
