// 管理者ボスを倒したときの「おめでとう！」表示。画面中央に数秒。操作は邪魔しない（pointer-events:none）。動きは opacity / transform だけ
const CSS = `
#nrCong{position:fixed;left:50%;top:20%;transform:translate(-50%,-10px) scale(.96);opacity:0;pointer-events:none;text-align:center;z-index:95;max-width:92vw;transition:opacity .35s ease,transform .35s ease}
#nrCong.on{opacity:1;transform:translate(-50%,0) scale(1)}
#nrCong h1{margin:0;font:900 clamp(30px,9vw,56px)/1.1 system-ui,sans-serif;letter-spacing:.06em;color:#ffd24a;text-shadow:0 0 14px #ff9a1a,0 3px 0 #5a3a00}
#nrCong .t{margin:6px 0 0;font:800 clamp(16px,4.6vw,24px)/1.3 system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px #000}
#nrCong .r{margin:6px 0 0;font:700 clamp(13px,3.6vw,18px)/1.4 system-ui,sans-serif;color:#cfe9ff;text-shadow:0 1px 4px #000}
@media (prefers-reduced-motion:reduce){#nrCong{transition:none}}`;
export function createCongrats({ doc, ms = 5200 }) {
  const st = doc.createElement('style'); st.textContent = CSS; doc.head.append(st);
  const el = doc.createElement('div'); el.id = 'nrCong'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); doc.body.append(el);
  let tt = 0;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return {
    el,
    // title: 称号（初めて倒したときだけ）／name: 倒した相手／lines: 報酬の文
    show({ title = '', name = '', lines = [] }) {
      el.innerHTML = `<h1>おめでとう！</h1><p class="t">${esc(name)}を倒した！${title ? `　称号「${esc(title)}」を獲得` : ''}</p>${lines.map((l) => `<p class="r">${esc(l)}</p>`).join('')}`;
      el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), ms);
    },
    hide() { clearTimeout(tt); el.classList.remove('on'); },
    get shown() { return el.classList.contains('on'); },
    dispose() { clearTimeout(tt); el.remove(); st.remove(); },
  };
}
