<script setup>
import { computed, ref } from 'vue'
import { formatTime } from '../scroll/progress.js'
import { axisPosition } from '../three/choreography.js'

/**
 * Eixo "t" à esquerda: o scroll é o tempo da simulação.
 * Cada marca é um estado da cena; clicar nela leva até a seção.
 * Os pontos menores são os nós entre elas: fim da leitura (a forma começa a
 * se soltar) e meio da transição (fluxo). O marcador anda em todos os
 * trechos, então o eixo também mostra o tempo de leitura de cada forma.
 *
 * Atualizado a ~60 fps: por isso `update()` escreve direto no DOM em vez de
 * usar estado reativo. Reatividade aqui faria o Vue reconciliar o
 * componente a cada frame, sem nenhum ganho.
 */
const props = defineProps({
  labels: { type: Array, required: true },
})
const emit = defineEmits(['jump'])

const SHARE = 0.4 // fração de cada trecho dedicada à leitura (ver axisPosition)
const knots = computed(() => {
  const last = props.labels.length - 1
  const out = []
  for (let k = 0; k < last; k++) {
    const start = k === 0 ? 0 : SHARE // o hero não tem leitura
    if (k > 0) out.push(k + start) // nó: começa a soltar
    out.push(k + start + (1 - start) * 0.5) // nó: meio do fluxo
  }
  return out.map((v) => (v / last) * 100)
})

const marker = ref(null)
const readout = ref(null)
const bar = ref(null)
let lastText = ''

function update(progress, dwell = 1) {
  const max = props.labels.length - 1
  const a = axisPosition(progress, dwell, max, SHARE)
  const f = max > 0 ? a / max : 0
  if (marker.value) marker.value.style.transform = `translateY(${(f * 100).toFixed(3)}cqh)`
  if (bar.value) bar.value.style.transform = `scaleX(${f.toFixed(4)})`
  const text = formatTime(a, max)
  if (text !== lastText && readout.value) {
    readout.value.textContent = text // só toca no texto quando ele muda
    lastText = text
  }
}

defineExpose({ update })
</script>

<template>
  <nav class="axis" aria-label="Seções">
    <p class="axis__readout" aria-hidden="true"><span class="axis__t">t</span> = <span ref="readout">0.00</span></p>
    <div class="axis__track">
      <span ref="marker" class="axis__marker" aria-hidden="true"></span>
      <span v-for="top in knots" :key="top" class="axis__knot" :style="{ top: `${top}%` }" aria-hidden="true"></span>
      <ol class="axis__ticks">
        <li v-for="(label, i) in labels" :key="label" :style="{ top: `${(i / (labels.length - 1)) * 100}%` }">
          <button type="button" class="axis__tick" @click="emit('jump', i)">
            <span class="axis__label">{{ label }}</span>
          </button>
        </li>
      </ol>
    </div>
  </nav>
  <div class="progressbar" aria-hidden="true"><span ref="bar"></span></div>
</template>

<style scoped>
.axis {
  position: fixed;
  z-index: 10;
  inset: 0 auto 0 0;
  width: var(--axis-w);
  padding: 2.25rem 0 2.5rem 1.6rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  pointer-events: none;
}

.axis__readout {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--step--1);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.axis__t {
  font-style: italic;
  font-family: var(--font-body);
  font-size: 1.1em;
}

.axis__track {
  position: relative;
  flex: 1;
  container-type: size; /* habilita a unidade cqh no marcador */
  border-left: 1px solid var(--rule);
}

.axis__marker {
  position: absolute;
  left: -5px;
  top: -5px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--warm);
  box-shadow: 0 0 0 3px rgb(255 74 92 / 0.18), 0 0 12px rgb(255 74 92 / 0.55);
  will-change: transform;
}

.axis__knot {
  position: absolute;
  left: -2px;
  width: 3px;
  height: 3px;
  margin-top: -1.5px;
  border-radius: 50%;
  background: var(--graphite);
  opacity: 0.7;
}

.axis__ticks {
  list-style: none;
  margin: 0;
  padding: 0;
}

.axis__ticks li {
  position: absolute;
  left: 0;
  transform: translateY(-50%);
}

.axis__tick {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.35rem 0.5rem 0.35rem 0;
  border: 0;
  background: none;
  color: var(--graphite);
  cursor: pointer;
  font: inherit;
}

.axis__tick::before {
  content: '';
  width: 10px;
  height: 1px;
  background: var(--graphite);
  transition: width 0.25s var(--ease-out), background-color 0.25s;
}

.axis__tick:hover::before,
.axis__tick:focus-visible::before {
  width: 16px;
  background: var(--ink);
}

.axis__label {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.25s var(--ease-out), transform 0.25s var(--ease-out);
}

.axis__tick:hover .axis__label,
.axis__tick:focus-visible .axis__label {
  opacity: 1;
  transform: none;
  color: var(--ink);
}

.progressbar {
  display: none;
}

@media (max-width: 959px) {
  .axis {
    display: none;
  }
  .progressbar {
    display: block;
    position: fixed;
    z-index: 10;
    inset: 0 0 auto 0;
    height: 2px;
    background: var(--rule);
  }
  .progressbar span {
    display: block;
    height: 100%;
    background: linear-gradient(90deg, var(--cool), var(--warm));
    transform-origin: left;
    transform: scaleX(0);
  }
}
</style>
