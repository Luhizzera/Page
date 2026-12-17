precision highp float;

uniform vec3 uCool;
uniform vec3 uInk;
uniform vec3 uWarm;

varying float vScalar;
varying float vAlpha;

// Mapa de cores divergente que passa pela TINTA no meio. No tema escuro a
// tinta é clara, então o mapa vira o "cool to warm" clássico do ParaView
// (azul → quase branco → vermelho), que tem bom contraste sobre fundo escuro.
vec3 colormap(float s) {
  return s < 0.5 ? mix(uCool, uInk, s * 2.0) : mix(uInk, uWarm, (s - 0.5) * 2.0);
}

void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.32, d) * vAlpha;
  if (a < 0.02) discard;
  gl_FragColor = vec4(colormap(clamp(vScalar, 0.0, 1.0)), a);
}
