// 画面全体の色づくり（カラーグレード）と、夜の見やすさ・濡れた路面の値。純ロジックとシェーダー文字列だけ（three には触らない）。
// 最後のパスは、トーンマップ・sRGB 変換のあと（表示用の色）に掛ける 1 回だけの全画面パス。
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/** night: 0 昼〜1 夜。grade / lift は DEV の倍率。touch ではグレインを切り、ビネットも控えめ */
export function gradeParams({ night, touch, grade, lift }) {
  const amt = clamp(grade, 0, 2), k = clamp(night, 0, 1)
  return { amt, night: k, vig: (touch ? 0.17 : 0.23) * amt, grain: touch ? 0 : 0.022 * amt, lift: clamp(lift, 0, 3) * k }
}

/** 濡れた路面の水たまりの広がり（元のシェーダーのしきい値に足す値）。夜ほど広い。上限あり */
export function wetValue(night, wet) { return clamp(wet, 0, 3) * 0.012 * (0.35 + 0.65 * clamp(night, 0, 1)) }

/** ゾンビの輪郭の光（フレネル）の強さ。夜ほど強い（月明かり・街の光が回り込む想定）。昼は弱く */
export function rimValue(night, rim) { return clamp(rim, 0, 3) * (0.3 + 0.7 * clamp(night, 0, 1)) }

/** 夜の霧の色を青紫に寄せる（c は {r,g,b}。元の色に毎フレーム上書きされるので、足し込みにならない） */
export function fogTint(c, night, amt) {
  const w = clamp(night, 0, 1) * clamp(amt, 0, 3) * 0.2
  if (w <= 0) return c
  c.r += (0.16 - c.r) * w; c.g += (0.15 - c.g) * w; c.b += (0.42 - c.b) * w
  return c
}

export const GRADE_FRAG = `
uniform sampler2D tDiffuse;
uniform float amt, night, vig, grain, lift, time;
varying vec2 vUv;
void main(){
  vec3 src = texture2D(tDiffuse, vUv).rgb;
  vec3 c = src;
  float l = dot(c, vec3(.2126, .7152, .0722));
  c = mix(c, c * c * (3. - 2. * c), .32);
  vec3 sh = mix(vec3(.92, 1.02, 1.07), vec3(.90, .95, 1.12), night);
  vec3 hi = mix(vec3(1.06, 1., .93), vec3(1.08, .98, .90), night);
  c *= mix(sh, hi, smoothstep(.12, .72, l));
  c += lift * (1. - smoothstep(0., .25, l)) * vec3(.020, .026, .050);
  float g2 = dot(c, vec3(.2126, .7152, .0722));
  c = mix(vec3(g2), c, 1.06 + .10 * night);
  c = mix(src, c, min(amt, 1.));
  vec2 d = (vUv - .5) * vec2(1.15, 1.);
  c *= 1. - vig * smoothstep(.28, .9, length(d));
  float n = fract(sin(dot(gl_FragCoord.xy + time * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5;
  c += n * grain * (.35 + .65 * (1. - l));
  gl_FragColor = vec4(max(c, 0.), 1.);
}`

/** 全画面パスを作る。ShaderPass は本体の three のクラス、vertexShader は本体の標準の頂点シェーダー */
export function createGradePass({ ShaderPass, vertexShader }) {
  const u = { tDiffuse: { value: null }, amt: { value: 1 }, night: { value: 0 }, vig: { value: 0.2 }, grain: { value: 0 }, lift: { value: 0 }, time: { value: 0 } }
  const pass = new ShaderPass({ uniforms: u, vertexShader, fragmentShader: GRADE_FRAG })
  return { pass, set(p, t) { u.amt.value = p.amt; u.night.value = p.night; u.vig.value = p.vig; u.grain.value = p.grain; u.lift.value = p.lift; u.time.value = t % 100 } }
}
