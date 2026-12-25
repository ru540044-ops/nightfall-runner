// 手をにぎる形: 指の骨が無いので、指の所だけを丸めて「こぶし」にする。武器を持つ時と、けんかの時に使う
export const FIST = new Set(['guard', 'punch', 'punchL', 'hook', 'kick', 'swing', 'pistol', 'pistolWalk', 'rifle', 'rifleWalk', 'aim', 'run', 'film', 'filmWalk', 'sing', 'dance', 'toss']);
/** uHand = 右手首の場所と、手の大きさ（0.199 m を 1 とする） */
export const FIST_GLSL = `
uniform vec4 uHand;
void fist(inout vec3 p, inout vec3 n) {
  float side = aJ.x > 11.5 && aJ.x < 12.5 ? 1. : aJ.x > 7.5 && aJ.x < 8.5 ? -1. : 0.; if (side == 0. || aW.x < .45) return;
  vec3 h = vec3(uHand.x * side, uHand.yz), q = (p - h) / uHand.w; q.x *= side; n.x *= side;
  float th = smoothstep(.045, .07, q.z) * step(-.108, q.y) * step(.02, q.x);
  if (th > 0.) q += th * vec3(.012, -.016, -.036);
  else if (q.y < -.09) {
    float s = -.09 - q.y, a = min(s / .031, 3.35), r = .024, t = q.x - (.011 + .36 * s), c = cos(a), d = sin(a); q.z = mix(q.z, .012 + (q.z - .012) * .8, min(1., s / .04));
    q.x = .011 + r - (r - t) * c; q.y = -.09 - (r - t) * d; n = vec3(n.x * c - n.y * d, n.x * d + n.y * c, n.z);
  }
  q.x *= side; n.x *= side; p = h + q * uHand.w;
}`;
