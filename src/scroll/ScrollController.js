import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { globalProgress } from './progress.js'

gsap.registerPlugin(ScrollTrigger)

/**
 * Liga as seções do DOM ao progresso da cena.
 *
 * Fluxo: scroll → ScrollTrigger (um por fronteira) → transitions[i]
 *        → globalProgress() → onProgress(p) → Experience.setProgress(p)
 *
 * Esta camada não conhece WebGL; o Experience não conhece o DOM.
 * O acoplamento é um número (p) e um callback.
 *
 * @param {HTMLElement[]} sections uma por estado da cena, em ordem
 * @param {{ onProgress: (p: number) => void, reducedMotion?: boolean }} opts
 */
export function createScrollController(sections, { onProgress, reducedMotion = false }) {
  const transitions = new Array(Math.max(0, sections.length - 1)).fill(0)
  const triggers = []

  const emit = () => onProgress(globalProgress(transitions))

  // Fronteira i: começa quando a seção i aparece embaixo e termina quando
  // o topo dela chega a 30% da tela, a tempo de o texto já estar legível.
  sections.slice(1).forEach((section, i) => {
    triggers.push(
      ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'top 30%',
        onUpdate: (self) => {
          transitions[i] = self.progress
          emit()
        },
        // onRefresh cobre o caso de recarregar a página no meio do scroll.
        onRefresh: (self) => {
          transitions[i] = self.progress
          emit()
        },
      }),
    )
  })

  // Revelação do texto: só opacidade/deslocamento, uma vez por seção.
  const reveals = []
  if (!reducedMotion) {
    sections.forEach((section) => {
      const items = section.querySelectorAll('[data-reveal]')
      if (!items.length) return
      reveals.push(
        gsap.from(items, {
          opacity: 0,
          y: 28,
          duration: 0.9,
          ease: 'power3.out',
          stagger: 0.07,
          scrollTrigger: { trigger: section, start: 'top 70%', toggleActions: 'play none none reverse' },
        }),
      )
    })
  }

  emit()

  return {
    refresh: () => ScrollTrigger.refresh(),
    dispose() {
      triggers.forEach((t) => t.kill())
      reveals.forEach((tw) => {
        tw.scrollTrigger?.kill()
        tw.revert() // devolve o estilo original (sem opacity: 0 "preso")
      })
    },
  }
}
