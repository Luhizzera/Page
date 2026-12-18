import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  IcosahedronGeometry,
  WireframeGeometry,
  LineSegments,
  LineBasicMaterial,
  Vector3,
} from 'three'
import { ParticleField, pickCount } from './ParticleField.js'
import { SHAPES } from './shapes/index.js'
import { clamp, damp, sampleStates, mixVec3 } from './math.js'

export class WebGLUnavailableError extends Error {
  constructor(cause) {
    super('WebGL indisponível neste navegador/dispositivo.')
    this.name = 'WebGLUnavailableError'
    this.cause = cause
  }
}

/**
 * Orquestra renderer, câmera e o loop de animação.
 *
 * Ciclo de vida explícito: constructor → start() → dispose().
 * O dispose libera GPU (geometria, material, contexto) e remove listeners.
 * Sem ele, cada hot reload do Vite ou desmontagem do componente vazaria
 * um contexto WebGL, e o navegador derruba o mais antigo depois de ~16.
 */
export class Experience {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{
   *   states: string[],
   *   palette: { cool: string, ink: string, warm: string },
   *   reducedMotion?: boolean,
   *   onFrame?: (progress: number) => void,
   * }} options
   */
  constructor(canvas, { states, palette, reducedMotion = false, onFrame }) {
    this.canvas = canvas
    this.states = states
    this.reducedMotion = reducedMotion
    this.onFrame = onFrame

    try {
      this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch (err) {
      throw new WebGLUnavailableError(err)
    }
    this.renderer.setClearColor(0x000000, 0) // fundo vem do CSS (papel)

    this.scene = new Scene()
    this.camera = new PerspectiveCamera(38, 1, 0.1, 60)

    try {
      this.field = new ParticleField(states, {
        count: pickCount(window.innerWidth, navigator.hardwareConcurrency),
        palette,
      })
    } catch (err) {
      // O renderer já existe: sem isto, um erro aqui deixaria um contexto
      // WebGL órfão (o caller nunca recebe a instância para chamar dispose).
      this.renderer.dispose()
      throw err
    }
    this.field.ambient = reducedMotion ? 0 : 0.006
    if (reducedMotion) this.field.turbulence = 0
    this.scene.add(this.field.points)

    // Obstáculo do escoamento: wireframe de icosaedro (malha triangulada).
    const flowIndex = states.indexOf('flow')
    this.flowIndex = flowIndex
    this.sphereMaterial = new LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0 })
    this.sphere = new LineSegments(new WireframeGeometry(new IcosahedronGeometry(0.74, 2)), this.sphereMaterial)
    this.scene.add(this.sphere)

    // Pré-extraído uma vez: o loop não aloca arrays novos a cada frame (menos GC).
    this.cameraPositions = states.map((s) => SHAPES[s].camera.position)
    this.cameraTargets = states.map((s) => SHAPES[s].camera.target)
    this.lookTarget = new Vector3()

    // Estado do loop
    this.targetProgress = 0
    this.progress = 0
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0 }
    this.elapsed = 0
    this.lastTime = 0
    this.raf = 0
    this.running = false

    this.handleResize = this.resize.bind(this)
    this.handlePointer = (e) => {
      this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      this.pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    this.handleContextLost = (e) => {
      // Sem preventDefault o navegador não tenta restaurar o contexto.
      e.preventDefault()
      console.warn('[Experience] contexto WebGL perdido; loop pausado.')
      this.stop()
    }
    this.handleContextRestored = () => {
      console.info('[Experience] contexto WebGL restaurado.')
      this.start()
    }
    this.tick = this.tick.bind(this)

    window.addEventListener('resize', this.handleResize)
    window.addEventListener('pointermove', this.handlePointer, { passive: true })
    canvas.addEventListener('webglcontextlost', this.handleContextLost)
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored)
    this.resize()
  }

  /** Progresso-alvo vindo do scroll (0..states.length-1). */
  setProgress(p) {
    this.targetProgress = clamp(p, 0, this.states.length - 1)
  }

  /**
   * Deslocamento do centro óptico por estado, em fração da tela: [x, y].
   * Desktop: texto à esquerda, então a figura vai para a direita.
   * Mobile: figura centrada; o painel rola por cima dela (sem deslocamento).
   * setViewOffset desloca a janela de projeção, não a cena: a perspectiva
   * continua centrada no objeto, sem distorção.
   */
  shiftFor(width) {
    const last = this.states.length - 1
    // Mobile: figura centrada. O painel não é sticky no mobile; ele rola por
    // cima da figura depois de uma janela livre de 46svh. No fim da transição
    // (topo da seção a 30% da tela) essa janela vai de 30% a 76%, e o centro
    // da figura (50%) cai dentro dela. Ver ProjectSection.vue.
    if (width < 960) return this.states.map(() => [0, 0])
    return this.states.map((s, i) => (i === last ? [0, 0] : [0.17, 0]))
  }

  resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2) // >2 custa GPU sem ganho visível
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.field.pixelRatio = dpr
    this.shifts = this.shiftFor(w)
    this.viewport = { w, h }
    this.applyCamera()
  }

  applyCamera() {
    const p = this.progress
    const position = sampleStates(this.cameraPositions, p, mixVec3)
    const target = sampleStates(this.cameraTargets, p, mixVec3)
    // Tela estreita (retrato): a câmera recua ao longo da mesma direção,
    // senão figuras largas como o escoamento ficam cortadas nas laterais.
    const back = clamp(1.15 / this.camera.aspect, 1, 1.9)
    const pos = position.map((v, i) => target[i] + (v - target[i]) * back)
    // Paralaxe sutil pelo ponteiro (desligada em reduced motion).
    const par = this.reducedMotion ? 0 : 0.35
    this.camera.position.set(pos[0] + this.pointer.sx * par, pos[1] - this.pointer.sy * par * 0.6, pos[2])
    this.lookTarget.set(target[0], target[1], target[2])
    this.camera.lookAt(this.lookTarget)

    const { w, h } = this.viewport
    const [sx, sy] = sampleStates(this.shifts, p, (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    this.camera.setViewOffset(w, h, -sx * w, sy * h, w, h)
    this.camera.updateProjectionMatrix()
  }

  start() {
    if (this.running) return
    this.running = true
    this.lastTime = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  tick(now) {
    if (!this.running) return
    // dt limitado: ao voltar de uma aba em segundo plano, dt seria enorme
    // e a animação "pularia" de uma vez.
    const dt = Math.min((now - this.lastTime) / 1000, 1 / 20)
    this.lastTime = now

    this.progress = damp(this.progress, this.targetProgress, this.reducedMotion ? 30 : 4.5, dt)
    if (Math.abs(this.progress - this.targetProgress) < 1e-4) this.progress = this.targetProgress
    this.pointer.sx = damp(this.pointer.sx, this.pointer.x, 3, dt)
    this.pointer.sy = damp(this.pointer.sy, this.pointer.y, 3, dt)
    if (!this.reducedMotion) this.elapsed += dt

    this.field.progress = this.progress
    this.field.time = this.elapsed

    // A esfera só aparece perto do estado "flow".
    const near = this.flowIndex >= 0 ? 1 - Math.min(Math.abs(this.progress - this.flowIndex), 1) : 0
    this.sphereMaterial.opacity = near * near * 0.32
    this.sphere.visible = near > 0.01
    this.sphere.rotation.y = this.elapsed * 0.08

    // Rotação lenta do conjunto: dá leitura 3D mesmo sem scroll.
    this.field.points.rotation.y = this.reducedMotion ? 0 : Math.sin(this.elapsed * 0.1) * 0.18

    this.applyCamera()
    this.renderer.render(this.scene, this.camera)
    this.onFrame?.(this.progress)
    this.raf = requestAnimationFrame(this.tick)
  }

  dispose() {
    this.stop()
    window.removeEventListener('resize', this.handleResize)
    window.removeEventListener('pointermove', this.handlePointer)
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost)
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored)
    this.field.dispose()
    this.sphere.geometry.dispose()
    this.sphereMaterial.dispose()
    this.renderer.dispose()
  }
}
