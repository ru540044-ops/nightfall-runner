// 画質（自動 / 高画質 / 軽量）。描く細かさの上限と、重い時の下限だけを決める。形・敵・当たり判定には関係ない。
//   自動  : スマホは長辺 1400 画素、パソコンは 2560 画素まで。重ければ動的解像度（dyn-scale.js）が下げる
//   高画質: スマホは 2000、パソコンは 3840（4K）。パソコンでは画面より細かく描いて縮める
//   軽量  : 自動調整の前の細かさ（スマホ 1120・パソコン 1600）。影は小さく、暖色の光は弱く（品質の段 2 から始める）
export const MODES = ['auto', 'high', 'light'];
export const KEY = 'nr-display-v1';
const TABLE = {
  auto: { edge: [1400, 2560], dpr: [2, 2], psMin: 0.5, base: 0 },
  high: { edge: [2000, 3840], dpr: [3, 4], psMin: 0.6, base: 0 },
  light: { edge: [1120, 1600], dpr: [1.15, 1.5], psMin: 0.6, base: 2 },
};
export const labelOf = (mode, touch) => ({ auto: '自動', high: touch ? '高画質' : '高画質 4K', light: '軽量' })[mode];
export const nextMode = (mode) => MODES[(MODES.indexOf(mode) + 1) % MODES.length];

/** 描く細かさ（CSS の 1 画素あたり何画素で描くか）。maxTex は端末が扱える画像の大きさ */
export function ratioOf(mode, w, h, dpr, touch, maxTex = 8192) {
  const t = TABLE[mode] || TABLE.auto, i = touch ? 0 : 1, long = Math.max(w, h, 1);
  const own = mode === 'high' && !touch ? t.dpr[i] : Math.min(dpr || 1, t.dpr[i]);
  return Math.min(own, t.edge[i] / long, maxTex / long);
}

export function createDisplay({ tune, storage = null, doc = null, isTouch = () => false, onChange = () => {} }) {
  let mode = 'auto', btn = null, box = null;
  const put = (m) => { mode = MODES.includes(m) ? m : 'auto'; tune.psMin = TABLE[mode].psMin; };
  try { put(storage && storage.getItem(KEY)); } catch { put('auto'); }
  const api = {
    mode: () => mode,
    base: () => TABLE[mode].base,
    ratio: (w, h, dpr, maxTex) => ratioOf(mode, w, h, dpr, !!isTouch(), maxTex),
    set(m) { put(m); try { storage && storage.setItem(KEY, mode); } catch { /* 保存できなくても使える */ } onChange(mode); api.render(); },
    // メニュー（タイトルと一時停止）のボタン。スマホは他の小さいボタンの列、パソコンは専用の行に置く
    render() {
      const menu = doc && doc.getElementById('menu'), row = doc && doc.getElementById('options'); if (!menu || !row) return;
      if (!btn) {
        btn = doc.createElement('button'); btn.type = 'button'; btn.id = 'nrVideo';
        btn.onclick = (e) => { e.stopPropagation(); api.set(nextMode(mode)); btn.blur(); };
        box = doc.createElement('div'); box.id = 'nrVideoRow'; menu.append(box);
      }
      const home = isTouch() ? row : box; if (btn.parentNode !== home) home.append(btn);
      const text = `画質：${labelOf(mode, !!isTouch())}`; if (btn.textContent !== text) btn.textContent = text;
    },
  };
  return api;
}
