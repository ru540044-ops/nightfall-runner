// 乗り物の「中に入る・広げる・寝る」のボタン。停まっている時だけ、画面の下の真ん中に横に並べて出す（44px 以上）。
// 運転中はアクセル・ハンドル・「降りる」に重ならない高さへ上げる。
const CSS = `#nrRide{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 62px);z-index:5;display:none;gap:8px;flex-wrap:wrap;justify-content:center;width:max-content;max-width:min(56vw,460px);pointer-events:none}
.playing #nrRide.on{display:flex}.playing.bagged #nrRide,.playing.talking #nrRide,.playing.mapping #nrRide,.playing.building #nrRide,.playing.housing #nrRide{display:none}
#nrRide button{pointer-events:auto;min-height:44px;padding:0 14px;margin:0;border:1px solid #5fe8ffcc;border-radius:6px;background:#06141ce6;color:#5fe8ff;font:700 14px system-ui,sans-serif;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;white-space:nowrap}
body.nrRideFoot #hint{visibility:hidden}
#nrRide button.hot{border-color:#ffe45ecc;color:#ffe45e;background:#1a1606e6}
@media(orientation:portrait){#nrRide{max-width:92vw;bottom:calc(var(--bottom,20px) + 262px)}}`;
export function createRideUi({ doc, onAct }) {
  const css = doc.createElement('style'); css.textContent = CSS; doc.head.append(css); const el = doc.createElement('div'); el.id = 'nrRide'; doc.body.append(el); let shown = '';
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup']) el.addEventListener(ev, (e) => e.stopPropagation());
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); e.stopPropagation(); if (b) onAct(b.dataset.a); });
  return {
    /** list = [[id, 文字], …]。同じ内容なら何もしない。foot = 歩いている時（案内文と場所が重なるので、その間は案内文を隠す。運転中の速さの表示は隠さない） */
    show(list, foot = false) {
      doc.body.classList.toggle('nrRideFoot', foot && list.length > 0);
      const key = list.map((a) => a.join('|')).join(','); if (key === shown) return; shown = key; el.textContent = '';
      for (const [id, text] of list) { const b = doc.createElement('button'); b.type = 'button'; b.dataset.a = id; b.textContent = text; if (id === 'sleep' || id === 'seat') b.className = 'hot'; el.append(b); } el.classList.toggle('on', list.length > 0);
    },
    dispose() { el.remove(); css.remove(); },
  };
}
