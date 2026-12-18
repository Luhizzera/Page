import { onMounted, onBeforeUnmount, ref } from 'vue'
import { Experience, WebGLUnavailableError } from '../three/Experience.js'
import { createScrollController } from '../scroll/ScrollController.js'

/**
 * Ponte Vue ↔ cena 3D.
 *
 * O Vue cuida do ciclo de vida (montar/desmontar). As classes de three/ e
 * scroll/ não importam nada do Vue, então poderiam ir para React ou JS
 * puro sem mudança. É a mesma ideia de separar controller de service.
 *
 * @param {import('vue').Ref<HTMLCanvasElement|null>} canvasRef
 * @param {import('vue').Ref<HTMLElement[]>} sectionsRef
 * @param {{ states: string[], palette: object, onFrame?: (p: number, dwell: number) => void }} options
 */
export function useExperience(canvasRef, sectionsRef, { states, palette, onFrame }) {
  const webgl = ref(true)
  let experience = null
  let scroll = null

  onMounted(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    try {
      experience = new Experience(canvasRef.value, { states, palette, reducedMotion, onFrame })
      experience.start()
    } catch (err) {
      // A página precisa funcionar sem WebGL: o conteúdo é o texto,
      // a cena é um extra. Logamos com contexto e seguimos sem ela.
      webgl.value = false
      if (err instanceof WebGLUnavailableError) {
        console.warn('[portfolio] WebGL indisponível, usando a versão estática.', err.cause)
      } else {
        console.error('[portfolio] falha ao iniciar a cena 3D:', err)
      }
    }

    const sections = sectionsRef.value
    if (sections.length !== states.length) {
      console.error(`[portfolio] ${sections.length} seções para ${states.length} estados: a cena ficará dessincronizada.`)
    }

    scroll = createScrollController(sections, {
      reducedMotion,
      onProgress: (p, dwell) => {
        experience?.setProgress(p, dwell)
        // Sem WebGL, o eixo lateral ainda acompanha o scroll.
        if (!experience) onFrame?.(p, dwell)
      },
    })

    // Fontes web mudam a altura do texto e, com isso, as posições do scroll.
    document.fonts?.ready.then(() => scroll?.refresh())
  })

  onBeforeUnmount(() => {
    scroll?.dispose()
    experience?.dispose()
    scroll = null
    experience = null
  })

  return { webgl }
}
