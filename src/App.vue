<script setup>
import { ref } from 'vue'
import { projects, sceneStates } from './data/projects.js'
import { useExperience } from './composables/useExperience.js'
import TimeAxis from './components/TimeAxis.vue'
import HeroSection from './components/HeroSection.vue'
import ProjectSection from './components/ProjectSection.vue'
import ClosingSection from './components/ClosingSection.vue'

const canvas = ref(null)
const axis = ref(null)
const sections = ref([]) // um elemento <section> por estado da cena, em ordem

// Função de ref: guarda o elemento raiz de cada componente na posição certa.
const collect = (i) => (c) => {
  if (c) sections.value[i] = c.$el
}

// O shader usa as mesmas cores do CSS: uma única fonte de verdade (tokens.css).
const css = getComputedStyle(document.documentElement)
const token = (name) => css.getPropertyValue(name).trim()
const palette = { cool: token('--cool'), ink: token('--ink'), warm: token('--warm') }

const { webgl } = useExperience(canvas, sections, {
  states: sceneStates,
  palette,
  onFrame: (p, dwell) => axis.value?.update(p, dwell),
})

const axisLabels = ['Início', ...projects.map((p) => p.name), 'Contato']

function jump(i) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const el = sections.value[i]
  if (!el) return
  // Mesmo ponto em que o ScrollController encerra a transição ('top 30%'):
  // ao chegar, a forma já está completa e o texto legível.
  const top = i === 0 ? 0 : el.offsetTop - window.innerHeight * 0.3
  window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' })
  el.querySelector('h1, h2')?.focus?.({ preventScroll: true })
}
</script>

<template>
  <canvas ref="canvas" class="scene" :class="{ 'scene--off': !webgl }" aria-hidden="true"></canvas>
  <TimeAxis ref="axis" :labels="axisLabels" @jump="jump" />
  <main>
    <HeroSection :ref="collect(0)" />
    <ProjectSection v-for="(p, i) in projects" :key="p.id" :ref="collect(i + 1)" :project="p" :figure="i + 1" />
    <ClosingSection :ref="collect(projects.length + 1)" />
  </main>
</template>

<style>
.scene {
  position: fixed;
  inset: 0;
  z-index: -1;
  width: 100vw;
  height: 100vh;
  height: 100lvh; /* altura "grande": não pula quando a barra do navegador mobile some */
  display: block;
}

.scene--off {
  display: none;
}
</style>
