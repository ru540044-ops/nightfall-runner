// 夜の壁の明るさ（シェーダー）: 街全体の照り返し（cityGlow は facade-far.js）・店から上へもれる光・古いビルを下から照らす灯り。昼は何もしない
export const NIGHT_GLSL = `
vec3 nightWall(int s, vec3 wall, float gy, float G, float door, float seed, float floors, float along) {
  if (uNight < .01) return vec3(0.); vec3 c = cityGlow(gy);
  if (door > .5 && door < 2.5) { float u = hh(vec2(floor(along / 5.4), seed)); c += mix(vec3(1., .78, .5), vec3(.85, .93, 1.), step(.7, u)) * (.18 + .26 * u) * exp(-max(gy - G, 0.) * .5) * smoothstep(G - 1.6, G - .2, gy) * uNight; }
  if (FZON[s].x > .5 && FZON[s].x < 1.5 && floors > 4.5 && hh(vec2(seed, 31.)) < .45) { float b = abs(fract(along / 5.) - .5) * 5., h = max(gy - G, 0.); c += vec3(1., .72, .42) * .62 * exp(-h * .085) * exp(-b * b * .8 / (1. + h * .08)) * step(G - .3, gy) * uNight; }
  return wall * c;
}`;
