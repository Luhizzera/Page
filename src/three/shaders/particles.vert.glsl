// Morph de 7 estados na GPU, em estágios (ver three/choreography.js).
// Cada estado é um atributo vec4: xyz = posição, w = escalar do mapa de cores.
attribute vec4 aS0;
attribute vec4 aS1;
attribute vec4 aS2;
attribute vec4 aS3;
attribute vec4 aS4;
attribute vec4 aS5;
attribute vec4 aS6;
// Ordem (0..1) da partícula em cada estado: aO0 = estados 0–3, aO1 = 4–6.
attribute vec4 aO0;
attribute vec4 aO1;
attribute float aRandom;

uniform float uProgress;    // 0..6, contínuo, vindo do scroll (já suavizado)
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform float uTurbulence;  // amplitude do curl noise animado no meio da viagem
uniform float uAmbient;     // amplitude do movimento em repouso
uniform float uSwirl;       // desvio do caminho curvo (estático: o scroll volta pelo mesmo caminho)
uniform float uDwell;       // leitura da forma parada, 0..1
uniform float uDwellState;  // qual estado está em leitura

varying float vScalar;
varying float vAlpha;
varying float vGlow;

#include <noise>

// Seleção sem indexação dinâmica de atributos (GLSL ES 1.0 não permite).
float is(float i, float k) { return step(abs(i - k), 0.5); }

vec4 stateAt(float i) {
  return aS0 * is(i, 0.0) + aS1 * is(i, 1.0) + aS2 * is(i, 2.0) + aS3 * is(i, 3.0)
       + aS4 * is(i, 4.0) + aS5 * is(i, 5.0) + aS6 * is(i, 6.0);
}

float orderAt(float i) {
  return dot(aO0, vec4(is(i, 0.0), is(i, 1.0), is(i, 2.0), is(i, 3.0)))
       + dot(aO1.xyz, vec3(is(i, 4.0), is(i, 5.0), is(i, 6.0)));
}

void main() {
  float seg = min(floor(uProgress), 5.0);
  float frac = uProgress - seg;

  // Estágios soltar → fluxo → montar. Mesmas constantes de STAGES em
  // choreography.js (pathParam), que é a versão testada desta conta.
  float j = aRandom * 0.05;
  float leave0 = orderAt(seg) * 0.3 + j;
  float arrive0 = 0.42 + orderAt(seg + 1.0) * 0.3 + j;
  float u = 0.5 * (smoothstep(leave0, leave0 + 0.25, frac) + smoothstep(arrive0, arrive0 + 0.23, frac));

  vec4 a = stateAt(seg);
  vec4 b = stateAt(seg + 1.0);

  // Bézier quadrática: A → (meio desviado) → B. O ponto de controle depende
  // só da posição e do segmento, não do tempo: voltar o scroll refaz o mesmo
  // caminho ao contrário, em vez de outro caminho aleatório.
  vec3 mid = 0.5 * (a.xyz + b.xyz);
  vec3 ctrl = mid + curlNoise(mid * 0.32 + vec3(seg * 3.7)) * uSwirl;
  float iu = 1.0 - u;
  vec3 pos = iu * iu * a.xyz + 2.0 * u * iu * ctrl + u * u * b.xyz;
  float scalar = mix(a.w, b.w, u);

  // Turbulência animada máxima no meio da viagem (sin(πu)), zero nas pontas.
  float amp = uAmbient + uTurbulence * sin(3.14159265 * u);
  pos += curlNoise(pos * 0.42 + vec3(0.0, uTime * 0.06, aRandom * 0.3)) * amp;

  // Leitura: uma frente percorre a forma na ordem dela. Só com a forma em
  // repouso (rest = 1 nas pontas do segmento) e com envelope nas pontas da
  // leitura, para não "estalar" ao entrar ou sair do estágio.
  float rest = 1.0 - smoothstep(0.0, 0.04, min(frac, 1.0 - frac));
  float front = mix(-0.12, 1.12, uDwell);
  float od = orderAt(uDwellState) - front;
  float env = smoothstep(0.0, 0.08, uDwell) * smoothstep(1.0, 0.92, uDwell);
  float glow = exp(-od * od / 0.006) * env * rest;
  pos.y += glow * 0.1;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  // Atenuação por perspectiva: tamanho ∝ 1 / profundidade.
  // Limite superior: uma partícula perto da câmera não vira uma mancha.
  gl_PointSize = min(uSize * uPixelRatio * (0.55 + aRandom * 0.9) * (1.0 + glow * 0.9) / -mv.z, 7.0 * uPixelRatio);

  vScalar = scalar;
  vGlow = glow;
  // Fade suave em profundidade: o que está longe some no papel.
  vAlpha = clamp(1.25 - (-mv.z - 4.0) * 0.12, 0.25, 1.0) * (0.55 + aRandom * 0.45);
}
