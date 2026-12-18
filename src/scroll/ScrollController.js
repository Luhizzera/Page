import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { globalProgress } from './progress.js'

gsap.registerPlugin(ScrollTrigger)

const LEAD = 40 // vh: quanto a transição antecipa (ver abaixo)

/**
 * Liga as seções do DOM ao progresso da cena.
 *
 * Fluxo: scroll → ScrollTrigger → transitions[i] e dwells[i]
 *        → globalProgress() → onProgress(p, dwell) → Experience.setProgress
 *
 * Duas séries de gatilhos, que se alternam sem buraco no scroll:
 *   transição i  : topo da seção i+1 a LEAD abaixo da tela → chega a 30% da tela
 *   leitura   i  : topo da seção i em 30% → fim da seção a LEAD abaixo da tela
 * O fim da leitura de i é exatamente o início da transição seguinte (o fim
 * da seção i e o topo da i+1 são a mesma linha). Antes só havia transições,
 * de 70vh cada, e ~60% do scroll não mudava nada na cena.
 *
 * LEAD: a transição começa 40vh antes de a próxima seção aparecer, ainda no
 * fim da leitura. Janela de 110vh em vez de 70vh: a mesma mudança espalhada
 * em mais scroll, então cada passo muda menos (sem o "disparo").
 *
 * Esta camada não conhece WebGL; o Experience não conhece o DOM.
 * O acoplamento é um número (p) e um callback.
 *
 * @param {HTMLElement[]} sections uma por estado da cena, em ordem
 * @param {{ onProgress: (p: number, dwell: number) => void, reducedMotion?: boolean }} opts
 */
export function createScrollController(sections, { onProgress, reducedMotion = false }) {
  const transitions = new Array(Math.max(0, sections.length - 1)).fill(0)
  const dwells = new Array(Math.max(0, sections.length - 1)).fill(0)
  const triggers = []

  // O hero não tem leitura (a primeira transição começa no scroll 0),
  // então a soma das leituras começa em 1: o estado 0 já está "lido".
  const emit = () => onProgress(globalProgress(transitions), 1 + globalProgress(dwells))

  // Fronteira i: termina quando o topo da seção i+1 chega a 30% da tela,
  // a tempo de o texto já estar legível. onRefresh cobre recarregar a
  // página no meio do scroll.
  sections.slice(1).forEach((section, i) => {
    const update = (self) => {
      transitions[i] = self.progress
      emit()
    }
    triggers.push(
      ScrollTrigger.create({
        trigger: section,
        // A primeira fronteira não antecipa: o hero ocupa a tela inteira e,
        // com LEAD, a cena já começaria transformada no scroll 0.
        start: i === 0 ? 'top bottom' : `top ${100 + LEAD}%`,
        end: 'top 30%',
        onUpdate: update,
        onRefresh: update,
      }),
    )
  })

  // Leitura de cada forma depois de pronta (hero excluído, ver emit).
  const lastIndex = sections.length - 2
  sections.slice(1).forEach((section, i) => {
    // A última seção termina com a página: não há como o fim dela passar da tela.
    const end = i === lastIndex ? 'bottom bottom' : `bottom ${100 + LEAD}%`
    const update = (self) => {
      dwells[i] = self.progress
      emit()
    }
    triggers.push(
      ScrollTrigger.create({ trigger: section, start: 'top 30%', end, onUpdate: update, onRefresh: update }),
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
