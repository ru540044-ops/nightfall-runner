// 調整可能な値。DEV パネルと本体パッチ（Dy / ls / na など）が window.NRT を共有する。
// 既定値は元のゲームの定数と同じ（触らなければ挙動は変わらない）。
export const DEFAULTS = {
  walk: 5.8, run: 9.8, jump: 7.7, gravity: 21, stamina: 0.073, regen: 0.141,
  accelGround: 14, accelAir: 3.4, fovGain: 2.1, fovMax: 14, bob: 0.047, land: 0.024,
  climbTime: 0.43, mantleReach: 1.65, slideTime: 0.78, coyote: 0.2,
  hour: -1, tierAuto: true, tierFix: 0, fogMul: 1, exposure: 1, hemi: 1, uvRange: 1, bloom: 1, lampGlow: 1, grade: 1, nightLift: 1, halo: 1, wet: 1, photo: 1, rim: 1, win: 1, wound: 1, props: 1, deepLook: 1, dayFill: 1,
  god: false, dyn: true, dynAll: true, slowMs: 43, resMs: 25, psMin: 0.5, vol: 0.8, mute: false,
};

// スライダー定義: [キー, 表示名, 最小, 最大, 刻み, グループ]
export const SPEC = [
  ['walk', '歩く速度', 3, 10, 0.1, 'move'], ['run', '走る速度', 5, 16, 0.1, 'move'],
  ['jump', 'ジャンプ力', 4, 12, 0.1, 'move'], ['gravity', '重力', 8, 40, 0.5, 'move'],
  ['stamina', 'スタミナ消費/秒', 0, 0.3, 0.005, 'move'], ['regen', 'スタミナ回復/秒', 0.02, 0.4, 0.005, 'move'],
  ['accelGround', '加速（地上・慣性）', 3, 30, 0.5, 'nat'], ['accelAir', '加速（空中）', 1, 12, 0.2, 'nat'],
  ['fovGain', 'ダッシュ FOV 拡張', 0, 5, 0.1, 'nat'], ['fovMax', 'FOV 最大加算', 0, 30, 1, 'nat'],
  ['bob', 'カメラボブ', 0, 0.15, 0.005, 'nat'], ['land', '着地ディップ', 0, 0.08, 0.002, 'nat'],
  ['climbTime', 'マントル所要(秒)', 0.15, 1, 0.01, 'nat'], ['mantleReach', 'マントル届く高さ', 1, 2.6, 0.05, 'nat'],
  ['slideTime', 'スライド時間(秒)', 0.3, 1.4, 0.02, 'nat'], ['coyote', 'ジャンプ猶予(秒)', 0, 0.5, 0.01, 'nat'],
  ['fogMul', '霧の濃さ ×', 0, 4, 0.05, 'env'], ['exposure', '露出 ×', 0.4, 2, 0.02, 'env'],
  ['hemi', '環境光(GI) ×', 0, 3, 0.05, 'env'], ['uvRange', 'UV 照射範囲 ×', 0.3, 3, 0.05, 'env'],
  ['bloom', 'ブルームの強さ ×', 0, 3, 0.05, 'env'], ['lampGlow', '暖色ライト(街灯・炎) ×', 0, 3, 0.05, 'env'],
  ['grade', '色づくり(コントラスト・ビネット) ×', 0, 2, 0.05, 'env'], ['nightLift', '夜の黒の持ち上げ・霧の青み ×', 0, 3, 0.05, 'env'],
  ['halo', '光のにじみ(窓・街灯) ×', 0, 3, 0.05, 'env'], ['wet', '濡れた路面(水たまり) ×', 0, 3, 0.05, 'env'], ['photo', '実写の細部(路面・壁) ×', 0, 2, 0.05, 'env'], ['rim', 'ゾンビの輪郭の光 ×', 0, 3, 0.05, 'env'], ['win', '窓の灯り(夜) ×', 0, 3, 0.05, 'env'], ['wound', 'ゾンビの傷・血の跡 ×', 0, 2, 0.05, 'env'], ['props', '街の小物(バリア・消火栓・フェンス) ×', 0, 1, 0.05, 'env'], ['dayFill', '昼の日陰の明るさ ×', 0, 2, 0.05, 'env'], ['deepLook', '地下の光る苔・胞子・光の柱 ×', 0, 2, 0.05, 'env'],
];

export const createTuning = (over = {}) => ({ ...DEFAULTS, ...over });

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 時刻(0〜24h) → 昼夜値（1=昼 / 0=夜）。5〜7 時に夜明け、17〜20 時に日没
export function dayAt(h) {
  h = ((h % 24) + 24) % 24;
  if (h < 5 || h >= 20) return 0;
  if (h < 7) return smooth(5, 7, h);
  if (h < 17) return 1;
  return 1 - smooth(17, 20, h);
}
// ゲームの時計（1 日 = 380 秒: 昼 150・日没 40・夜 150・夜明け 40）→ 時刻(0〜24h)。dayAt と同じ区切り
export function hourOf(sec) {
  const K = [[0, 7], [150, 17], [190, 20], [340, 29], [380, 31]], s = ((sec % 380) + 380) % 380; let i = 0; while (s >= K[i + 1][0]) i++;
  return (K[i][1] + ((s - K[i][0]) / (K[i + 1][0] - K[i][0])) * (K[i + 1][1] - K[i][1])) % 24;
}
export const hourLabel = (h) => (h < 0 ? 'AUTO' : `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`);

// 既定値から変えたものだけ（または全部）を書き出す
const keysOf = (t, all) => Object.keys(DEFAULTS).filter((k) => all || t[k] !== DEFAULTS[k]);
export const toJson = (t, all = true) => JSON.stringify(Object.fromEntries(keysOf(t, all).map((k) => [k, t[k]])), null, 2);
export const toJs = (t, all = true) => `const NR_TUNING = {\n${keysOf(t, all).map((k) => `  ${k}: ${JSON.stringify(t[k])},`).join('\n')}\n};`;
// JSON から取り込む（未知のキー・型違いは無視）
export function applyJson(t, text) {
  let o; try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch { return 0; }
  let n = 0;
  for (const k of Object.keys(DEFAULTS)) {
    if (o && typeof o[k] === typeof DEFAULTS[k] && (typeof o[k] !== 'number' || Number.isFinite(o[k]))) { t[k] = o[k]; n++; }
  }
  return n;
}
export const resetTuning = (t) => { Object.assign(t, DEFAULTS); };
