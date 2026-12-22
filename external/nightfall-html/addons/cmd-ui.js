// ゲーム内コマンドセンターの画面（ボタンと全画面パネル）。タッチはゲームに渡さない。44px 以上、safe-area 対応、動きは使わない
import { byGroup } from './cmd-core.js';

const CSS = `#nrCmdBtn{position:fixed;left:calc(50% - 92px);bottom:calc(env(safe-area-inset-bottom,0px) + 4px);min-width:44px;min-height:44px;padding:0 10px;border:1px solid #ffe45ecc;border-radius:6px;background:#1a1606e6;color:#ffe45e;font:700 12px/1 system-ui,sans-serif;letter-spacing:.08em;z-index:60;touch-action:manipulation}
body.driving #nrCmdBtn,body.building #nrCmdBtn{display:none}
#nrCmd{position:fixed;left:0;right:0;top:0;height:100vh;height:100dvh;z-index:90;display:none;flex-direction:column;background:#05080cf5;color:#e6f3ff;font:14px/1.5 system-ui,sans-serif;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#nrCmd.on{display:flex}#nrCmd .nrCmdHd{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #ffe45e55}#nrCmd h2{margin:0;font-size:16px;letter-spacing:.1em;flex:1}
#nrCmd .body{flex:1;overflow:auto;padding:10px 14px;-webkit-overflow-scrolling:touch}#nrCmd h3{margin:14px 0 6px;font-size:12px;letter-spacing:.14em;color:#ffe45e}
#nrCmd .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#nrCmd button{min-height:44px;padding:0 10px;border:1px solid #5fe8ff88;border-radius:6px;background:#0b1118;color:#e6f3ff;font:600 13px system-ui,sans-serif;touch-action:manipulation}
#nrCmd button.close{min-width:44px;border-color:#ffe45e88;color:#ffe45e}#nrCmd details{margin:8px 0}#nrCmd summary{min-height:44px;display:flex;align-items:center;gap:8px;padding:0 6px;border-bottom:1px solid #ffe45e44;color:#ffe45e;font:700 13px system-ui,sans-serif;letter-spacing:.14em;cursor:pointer;touch-action:manipulation}#nrCmd summary span{color:#9db0c3;font-weight:400;letter-spacing:0}#nrCmd details>.grid{margin-top:8px}#nrCmd .note{color:#9db0c3;font-size:12px}#nrCmd ol{margin:4px 0 0;padding-left:1.3em;font-size:12px;color:#9db0c3}
#nrCmd form{display:flex;gap:8px;padding:8px 14px;border-bottom:1px solid #ffe45e55}#nrCmd input{flex:1;min-width:0;min-height:44px;padding:0 10px;border:1px solid #5fe8ff88;border-radius:6px;background:#0b1118;color:#e6f3ff;font:16px/1.2 ui-monospace,Menlo,monospace}#nrCmd pre.out{margin:0;padding:6px 14px;max-height:28dvh;overflow:auto;white-space:pre-wrap;font:12px/1.5 ui-monospace,Menlo,monospace;color:#9fe9ff;border-bottom:1px solid #ffe45e33}#nrCmd pre.out:empty{display:none}#nrCmd pre.out.err{color:#ff9a9a}`;

export function createCmdUi({ doc, onRun, onClose, onSlash }) {
  const css = doc.createElement('style'); css.textContent = CSS;
  const btn = doc.createElement('button'); btn.id = 'nrCmdBtn'; btn.type = 'button'; btn.textContent = 'CMD'; btn.hidden = true; btn.setAttribute('aria-label', 'コマンドセンターを開く');
  const panel = doc.createElement('div'); panel.id = 'nrCmd'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'コマンドセンター');
  const title = doc.createElement('h2'); const closeBtn = doc.createElement('button'); closeBtn.type = 'button'; closeBtn.className = 'close'; closeBtn.textContent = '閉じる';
  const head = doc.createElement('div'); head.className = 'nrCmdHd';   // <header> は元のゲームが画面の左上に固定するので使わない
  head.append(title, closeBtn);
  const form = doc.createElement('form'); form.autocomplete = 'off'; const input = doc.createElement('input'); input.type = 'text'; input.placeholder = '/help'; input.setAttribute('aria-label', 'コマンド入力（/ で始める）');
  input.autocapitalize = 'off'; input.autocomplete = 'off'; input.spellcheck = false; input.enterKeyHint = 'send'; input.setAttribute('autocorrect', 'off'); input.maxLength = 200;
  const go = doc.createElement('button'); go.type = 'submit'; go.textContent = '実行'; form.append(input, go);
  const out = doc.createElement('pre'); out.className = 'out'; out.setAttribute('role', 'log'); out.setAttribute('aria-live', 'polite');
  const body = doc.createElement('div'); body.className = 'body'; panel.append(head, form, out, body);
  for (const ev of ['keydown', 'keyup', 'keypress']) input.addEventListener(ev, (e) => e.stopPropagation());   // 文字入力でゲームのキー操作が動かないように
  input.addEventListener('keydown', (e) => {   // ゲームが Enter を先に取っても送れるよう、Enter は自分で送信する（日本語入力の確定の Enter は送信しない）
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return; e.preventDefault(); if (form.requestSubmit) form.requestSubmit(); else go.click();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const line = input.value.trim(); if (!line || !onSlash) return; input.value = ''; out.className = 'out'; out.textContent = '…';
    try { const r = await onSlash(line); out.textContent = r.text; out.className = r.ok ? 'out' : 'out err'; } catch { out.textContent = '失敗しました'; out.className = 'out err'; }
  });
  doc.head.append(css); doc.body.append(btn, panel);
  const stop = (e) => e.stopPropagation();
  for (const el of [btn, panel]) for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click']) el.addEventListener(ev, stop);
  const closed = new Set();
  const text = (tag, t, cls) => { const n = doc.createElement(tag); n.textContent = t; if (cls) n.className = cls; return n; };
  function render({ tierLabel, features, next, hist }) {
    title.textContent = `コマンドセンター　${tierLabel}`; body.replaceChildren(text('p', '使えるのは自分のゲームだけです（他の人・対戦・称号・報酬には影響しません）。', 'note'));
    for (const g of byGroup(features)) {
      const det = doc.createElement('details'); det.open = !closed.has(g.group);   // グループごとに折りたためる（開閉は描き直しても保つ）
      const sum = text('summary', g.group); sum.append(text('span', `${g.items.length} 個`)); det.append(sum);
      det.addEventListener('toggle', () => { if (det.open) closed.delete(g.group); else closed.add(g.group); });
      const grid = doc.createElement('div'); grid.className = 'grid';
      for (const f of g.items) { const b = text('button', f.label); b.type = 'button'; b.addEventListener('click', () => onRun(f)); grid.append(b); }
      det.append(grid); body.append(det);
    }
    if (next) body.append(text('p', `次の階級（${next.tier}）で、あと ${next.count} 個の機能が使えるようになります。`, 'note'));
    body.append(text('h3', '操作の履歴（直近 20 件）')); const ol = doc.createElement('ol'); for (const h of hist) ol.append(text('li', h)); body.append(ol);
  }
  btn.addEventListener('click', () => api.open()); closeBtn.addEventListener('click', () => { api.close(); onClose && onClose(); });
  const api = {
    render, open() { panel.classList.add('on'); }, close() { panel.classList.remove('on'); },
    get isOpen() { return panel.classList.contains('on'); }, showButton(v) { btn.hidden = !v; },
    dispose() { btn.remove(); panel.remove(); css.remove(); },
  };
  return api;
}
