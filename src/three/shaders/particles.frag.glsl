precision highp float;

uniform vec3 uCool;
uniform vec3 uInk;
uniform vec3 uWarm;

varying float vScalar;
varying float vAlpha;
varying float vGlow;

// Mapa de cores divergente que passa pela TINTA no meio. No tema escuro a
// tinta é clara, então o mapa vira o "cool to warm" clássico do ParaView
// (azul → quase branco → vermelho), que tem bom contraste sobre fundo escuro.
vec3 colormap(float s) {
  return s < 0.5 ? mix(uCool, uInk, s * 2.0) : mix(uInk, uWarm, (s - 0.5) * 2.0);
}

void main() {
  float d = length(gl_PointCoord - 0.5);
  // A frente de leitura acende as partículas por onde passa (mais tinta e opacidade).
  float a = smoothstep(0.5, 0.32, d) * mix(vAlpha, 1.0, vGlow);
  if (a < 0.02) discard;
  vec3 col = mix(colormap(clamp(vScalar, 0.0, 1.0)), uInk, vGlow * 0.7);
  gl_FragColor = vec4(col, a);
}
