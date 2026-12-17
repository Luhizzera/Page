// Morph de 7 estados na GPU.
// Cada estado é um atributo vec4: xyz = posição, w = escalar do mapa de cores.
attribute vec4 aS0;
attribute vec4 aS1;
attribute vec4 aS2;
attribute vec4 aS3;
attribute vec4 aS4;
attribute vec4 aS5;
attribute vec4 aS6;
attribute float aRandom;

uniform float uProgress;    // 0..6, contínuo, vindo do scroll (já suavizado)
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform float uTurbulence;  // amplitude do curl noise no meio da transição
uniform float uAmbient;     // amplitude do movimento em repouso

varying float vScalar;
varying float vAlpha;

#include <noise>

// Peso do estado `i` dado o segmento atual e o avanço local `t`.
// Sem indexação dinâmica de atributos (GLSL ES 1.0 não permite).
float weight(float i, float seg, float t) {
  return (1.0 - t) * step(abs(seg - i), 0.5) + t * step(abs(seg + 1.0 - i), 0.5);
}

void main() {
  float seg = min(floor(uProgress), 5.0);
  float frac = uProgress - seg;
  // Cada partícula tem sua própria janela de transição (efeito "cascata"),
  // mas TODAS chegam a 0 e 1 nas pontas: em repouso a forma fica nítida.
  float delay = aRandom * 0.45;
  float t = smoothstep(delay, delay + 0.55, frac);

  vec4 s = aS0 * weight(0.0, seg, t)
         + aS1 * weight(1.0, seg, t)
         + aS2 * weight(2.0, seg, t)
         + aS3 * weight(3.0, seg, t)
         + aS4 * weight(4.0, seg, t)
         + aS5 * weight(5.0, seg, t)
         + aS6 * weight(6.0, seg, t);

  vec3 pos = s.xyz;
  // Turbulência máxima no meio da viagem (sin(πt)), zero nas pontas.
  float amp = uAmbient + uTurbulence * sin(3.14159265 * t);
  pos += curlNoise(pos * 0.42 + vec3(0.0, uTime * 0.06, aRandom * 0.3)) * amp;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  // Atenuação por perspectiva: tamanho ∝ 1 / profundidade.
  // Limite superior: uma partícula perto da câmera não vira uma mancha.
  gl_PointSize = min(uSize * uPixelRatio * (0.55 + aRandom * 0.9) / -mv.z, 7.0 * uPixelRatio);

  vScalar = s.w;
  // Fade suave em profundidade: o que está longe some no papel.
  vAlpha = clamp(1.25 - (-mv.z - 4.0) * 0.12, 0.25, 1.0) * (0.55 + aRandom * 0.45);
}
