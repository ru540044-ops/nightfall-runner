// DEV パネル用の DOM 部品。タッチ操作がゲームに漏れない／ゲームのピンチ防止を邪魔しないことを前提にしている
const EVENTS = ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'click', 'wheel', 'keydown', 'keyup', 'contextmenu'];

// ゲーム側のリスナー（window / document）にイベントを渡さない。ブラウザ既定動作（スクロール・文字入力）は止めない
// キー入力は、文字を打つ欄（textarea / 数値入力）のときだけ遮断する（スライダーやボタンにフォーカスが残っても WASD は効く）
const TYPING = 'textarea,input[type=number],input[type=text]';
export function isolate(node) {
  for (const ev of EVENTS) {
    const key = ev === 'keydown' || ev === 'keyup';
    node.addEventListener(ev, (e) => { if (!key || (e.target.matches && e.target.matches(TYPING))) e.stopPropagation(); }, { passive: true });
  }
  return node;
}
export function el(doc, tag, props = {}, ...kids) {
  const n = doc.createElement(tag);
  for (const [k, v] of Object.entries(props)) (k === 'text' ? (n.textContent = v) : k === 'class' ? (n.className = v) : k.startsWith('on') ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v));
  for (const c of kids) n.append(c);
  return n;
}
export const CSS = `
#nrdev-btn{position:fixed;right:max(6px,env(safe-area-inset-right));top:42%;z-index:60;min-width:44px;min-height:44px;border-radius:12px;border:1px solid #7fe7ffcc;background:#0b2a3af2;color:#d8fbff;font:700 13px/1 system-ui,sans-serif;letter-spacing:.08em;opacity:1;touch-action:manipulation;box-shadow:0 0 0 1px #000a}
#nrdev-btn small{display:block;margin-top:4px;font:600 9px/1 system-ui,sans-serif;letter-spacing:0;color:#9fe;font-variant-numeric:tabular-nums}
#nrdev-btn.on{opacity:1;background:#0b2a3acc}
#nrdev{position:fixed;right:calc(max(6px,env(safe-area-inset-right)) + 56px);top:max(6px,env(safe-area-inset-top));max-height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom));z-index:59;width:min(88vw,300px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;padding:8px 10px 14px;border-radius:12px;background:#06101acc;border:1px solid #7fe7ff55;color:#dff7ff;font:12px/1.4 system-ui,sans-serif;-webkit-user-select:none;user-select:none}
#nrdev[hidden]{display:none}
#nrdev details.menu>summary{color:#ffe08a}
#nrdev details.menu details{margin-left:4px}
#nrdev h4{margin:10px 0 4px;font-size:12px;color:#ffd27a;letter-spacing:.06em}
#nrdev summary{min-height:36px;display:flex;align-items:center;font-weight:700;color:#ffd27a;cursor:pointer}
#nrdev .row{display:flex;align-items:center;gap:6px;min-height:34px}
#nrdev .row label{flex:0 0 112px;font-size:11px;color:#b7d4e0}
#nrdev .row input[type=range]{flex:1;min-width:0;height:28px}
#nrdev .row output{flex:0 0 46px;text-align:right;font-variant-numeric:tabular-nums;color:#fff}
#nrdev button,#nrdev input[type=number],#nrdev select{min-height:44px;border-radius:8px;border:1px solid #7fe7ff66;background:#0e2233;color:#e8fbff;font:inherit;padding:0 8px}
#nrdev button{touch-action:manipulation}
#nrdev a.btn{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:8px;border:1px solid #7fe7ff99;background:#12405a;color:#e8fbff;text-decoration:none;font-weight:700;margin:4px 0}
#nrdev button.on{background:#1b6b4f}
#nrdev button.warn{border-color:#ff8a6a;color:#ffb39e}
#nrdev .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:4px 0}
#nrdev .stat{font:11px/1.5 ui-monospace,Menlo,monospace;color:#9fe;white-space:pre-wrap}
#nrdev textarea{width:100%;min-height:90px;box-sizing:border-box;border-radius:8px;border:1px solid #7fe7ff66;background:#050c14;color:#dff;font:11px/1.4 ui-monospace,Menlo,monospace;-webkit-user-select:text;user-select:text}
#nrdev input[type=number]{width:0;flex:1;min-width:0}
`;

export function slider(doc, tune, [key, label, min, max, step], onChange) {
  const out = el(doc, 'output');
  const inp = el(doc, 'input', { type: 'range', min, max, step });
  const show = () => { out.textContent = String(+tune[key].toFixed(3)); inp.value = tune[key]; };
  inp.addEventListener('change', () => inp.blur());   // 指を離したらフォーカスを外す（キー入力をゲームへ戻す）
  inp.addEventListener('input', () => { tune[key] = +inp.value; out.textContent = String(+tune[key].toFixed(3)); onChange && onChange(key); });
  show();
  const row = el(doc, 'div', { class: 'row' }, el(doc, 'label', { text: label }), inp, out); row.refresh = show;
  return row;
}
export function toggle(doc, label, get, set) {
  const b = el(doc, 'button', { type: 'button' });
  const show = () => { b.classList.toggle('on', !!get()); b.textContent = `${label}: ${get() ? 'ON' : 'OFF'}`; };
  b.addEventListener('click', () => { set(!get()); show(); });
  show(); b.refresh = show; return b;
}
export const button = (doc, text, fn, cls = '') => el(doc, 'button', { type: 'button', text, class: cls, onclick: fn });

// クリップボード: navigator.clipboard → execCommand → 選択済みテキストエリア（iOS Safari の最終手段）の順
export async function copyText(doc, text, fallbackBox) {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return 'copied'; } } catch { /* 次へ */ }
  const ta = fallbackBox || doc.createElement('textarea');
  ta.value = text; if (!fallbackBox) { ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; doc.body.append(ta); }
  ta.focus(); ta.select(); try { ta.setSelectionRange(0, text.length); } catch { /* 無視 */ }
  let ok = false; try { ok = doc.execCommand('copy'); } catch { /* 無視 */ }
  if (!fallbackBox) ta.remove();
  return ok ? 'copied' : 'manual';
}
