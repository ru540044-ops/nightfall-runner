// 画面全体の色づくり（カラーグレード）と、夜の見やすさ・濡れた路面の値。純ロジックとシェーダー文字列だけ（three には触らない）。
// 最後のパスは、トーンマップ・sRGB 変換のあと（表示用の色）に掛ける 1 回だけの全画面パス。
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/** night: 0 昼〜1 夜。grade / lift は DEV の倍率。touch ではグレインを切り、ビネットも控えめ */
export function gradeParams({ night, touch, grade, lift }) {
  const amt = clamp(grade, 0, 2), k = clamp(night, 0, 1)
  return { amt, night: k, sharp: 0.4 * Math.min(1, amt), vig: (touch ? 0.17 : 0.23) * amt, grain: touch ? 0 : 0.012 * amt, lift: clamp(lift, 0, 3) * k }
}

/** 濡れた路面の水たまりの広がり（元のシェーダーのしきい値に足す値）。夜は少し広い。昼は乾いた路面（マイナス = 水たまり無し）。DEV の「濡れた路面」を 1 より上げると、昼も濡れる */
export function wetValue(night, wet) {
  const k = clamp(night, 0, 1), w = clamp(wet, 0, 3), day = clamp((1 - k) * 1.6 - 0.6, 0, 1)   // 日没・夜明けの途中までは濡れたまま
  return w * 0.012 * (0.35 + 0.65 * k) * (1 - day) + day * (w > 1 ? (w - 1) * 0.012 : -0.09)
}

/** 昼の日陰の明るさ。空の明かり（hemi・env の倍率）と、その色（tint: 青すぎる空の色を、地面や壁の照り返しで少し白くする）。夜は必ず 1 倍 = 元のまま。inside = 部屋の中（0〜1）では足さない */
export function dayFill(night, amt, inside = 0) {
  const k = clamp(1 - night, 0, 1), d = k * k * (3 - 2 * k) * clamp(amt, 0, 2) * (1 - clamp(inside, 0, 1))
  return { d, hemi: 1 + 1.2 * d, env: 1 + 0.9 * d, exposure: 1 + 0.06 * d, tint(c) { const w = 0.55 * Math.min(1, d); c.r += (0.70 - c.r) * w; c.g += (0.70 - c.g) * w; c.b += (0.74 - c.b) * w } }
}

/** ゾンビの輪郭の光（フレネル）の強さ。夜ほど強い（月明かり・街の光が回り込む想定）。昼は弱く */
export function rimValue(night, rim) { return clamp(rim, 0, 3) * (0.3 + 0.7 * clamp(night, 0, 1)) }

export const GRADE_FRAG = `
uniform sampler2D tDiffuse;
uniform float amt, night, vig, grain, lift, time, sharp;
varying vec2 vUv;
void main(){
  vec3 src = texture2D(tDiffuse, vUv).rgb;
  // くっきり: 隣の 4 画素との差を少しだけ足す。もう差の大きい縁（窓の灯り・空との境）では弱めて、白い縁取りを出さない
  vec2 px = 1. / vec2(textureSize(tDiffuse, 0));
  vec3 n1 = texture2D(tDiffuse, vUv + vec2(px.x, 0.)).rgb, n2 = texture2D(tDiffuse, vUv - vec2(px.x, 0.)).rgb;
  vec3 n3 = texture2D(tDiffuse, vUv + vec2(0., px.y)).rgb, n4 = texture2D(tDiffuse, vUv - vec2(0., px.y)).rgb;
  vec3 df = src - (n1 + n2 + n3 + n4) * .25;
  float edge = max(max(abs(df.r), abs(df.g)), abs(df.b));
  vec3 c = clamp(src + df * sharp * (1. - smoothstep(.04, .16, edge)), 0., 1.);
  float l = dot(c, vec3(.2126, .7152, .0722));
  c = mix(c, c * c * (3. - 2. * c), .32);
  vec3 sh = mix(vec3(.92, 1.02, 1.07), vec3(.90, .95, 1.12), night);
  vec3 hi = mix(vec3(1.06, 1., .93), vec3(1.08, .98, .90), night);
  c *= mix(sh, hi, smoothstep(.12, .72, l));
  c += lift * (1. - smoothstep(0., .25, l)) * vec3(.014, .021, .038);
  float g2 = dot(c, vec3(.2126, .7152, .0722));
  c = mix(vec3(g2), c, 1.06 + .04 * night);
  c = mix(src, c, min(amt, 1.));
  vec2 d = (vUv - .5) * vec2(1.15, 1.);
  c *= 1. - vig * smoothstep(.28, .9, length(d));
  float n = fract(sin(dot(gl_FragCoord.xy + time * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5;
  c += n * grain * (.35 + .65 * (1. - l));
  gl_FragColor = vec4(max(c, 0.), 1.);
}`

/** 全画面パスを作る。ShaderPass は本体の three のクラス、vertexShader は本体の標準の頂点シェーダー */
export function createGradePass({ ShaderPass, vertexShader }) {
  const uniforms = { tDiffuse: { value: null }, amt: { value: 1 }, night: { value: 0 }, vig: { value: 0.2 }, grain: { value: 0 }, lift: { value: 0 }, time: { value: 0 }, sharp: { value: 0 } }
  const pass = new ShaderPass({ uniforms, vertexShader, fragmentShader: GRADE_FRAG })
  const u = pass.uniforms   // ShaderPass は渡した uniforms を複製して使う。元の方に書いても画面は変わらない
  return { pass, set(p, t) { for (const k of ['amt', 'night', 'vig', 'grain', 'lift', 'sharp']) u[k].value = p[k]; u.time.value = t % 100 } }
}
