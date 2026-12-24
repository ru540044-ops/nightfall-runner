// 生配信の画面（DOM）: LIVE の印・見ている人・炎上の目もり・投げ銭・流れるコメント
export function createStreamUi(root) {
  const el = (cls, p, tag = 'div', t = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (t) e.textContent = t; p.append(e); return e; }, box = el('live', root), top = el('lv', box); el('dot', top, 'b', 'LIVE'); const seen = el('', top, 'span', '0 人'), tips = el('tips', box, 'span'), heat = el('burn', box), hl = el('', heat, 'span', '炎上'), bar = el('', el('', heat, 'i'), 'u'), list = el('chat', root), key = el('livekey', root); el('', key, 'kbd', 'B'); el('', key, 'span', 'ネタ・終わる'); void hl; box.hidden = list.hidden = true; list.setAttribute('aria-hidden', 'true'); let was = {}; const put = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
  return {
    on(v) { box.hidden = list.hidden = !v; root.dataset.live = v ? '1' : ''; if (v) list.replaceChildren(); },
    show(v, yen, burn) { put('v', Math.round(v), (n) => { seen.textContent = n.toLocaleString('ja-JP') + ' 人'; }); put('y', yen, (t) => { tips.textContent = '投げ銭 ' + t; }); put('h', Math.round(burn), (n) => { bar.style.transform = `scaleX(${n / 100})`; heat.classList.toggle('hot', n >= 75); heat.setAttribute('aria-label', `炎上 ${n}`); }); },
    /** c = { who, text, yen 投げ銭 } */
    say(c) { const e = document.createElement('p'), b = document.createElement('b'); b.textContent = c.who; e.append(b, c.yen ? ` ${c.yen}　${c.text}` : ' ' + c.text); if (c.yen) e.className = 'tip2'; list.append(e); while (list.childElementCount > 6) list.firstElementChild.remove(); },
  };
}
