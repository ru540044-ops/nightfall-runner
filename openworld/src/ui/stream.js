// 生配信の画面（DOM）: LIVE の印・見ている人・炎上の目もり・投げ銭・流れるコメント
export function createStreamUi(root) {
  const el = (cls, p, tag = 'div', t = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (t) e.textContent = t; p.append(e); return e; }, box = el('live', root), top = el('lv', box); el('dot', top, 'b', 'LIVE'); const name = el('lt', box, 'span'), seen = el('', top, 'span', '0 人'), tips = el('tips', box, 'span'), heat = el('burn', box), hl = el('', heat, 'span', '炎上'), bar = el('', el('', heat, 'i'), 'u'), list = el('chat', root), key = el('livekey', root); el('', key, 'kbd', 'B'); el('', key, 'span', 'ネタ・終わる'); void hl; box.hidden = list.hidden = true; list.setAttribute('aria-hidden', 'true'); let was = {}; const muted = new Set(), put = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
  return {
    on(v, title = '') { box.hidden = list.hidden = !v; root.dataset.live = v ? '1' : ''; name.textContent = title; muted.clear(); if (v) list.replaceChildren(); },
    /** ブロック: その人の書きこみを消す */ mute(who) { muted.add(who); for (const e of [...list.children]) if (e.dataset.who === who) e.remove(); },
    show(v, yen, burn) { put('v', Math.round(v), (n) => { seen.textContent = n.toLocaleString('ja-JP') + ' 人'; }); put('y', yen, (t) => { tips.textContent = '投げ銭 ' + t; }); put('h', Math.round(burn), (n) => { bar.style.transform = `scaleX(${n / 100})`; heat.classList.toggle('hot', n >= 75); heat.setAttribute('aria-label', `炎上 ${n}`); }); },
    /** c = { who, text, yen 投げ銭, tier 金額の段 0..4, bad 荒らし } */
    say(c) { if (muted.has(c.who)) return; const e = document.createElement('p'), b = document.createElement('b'); b.textContent = c.who; e.dataset.who = c.who; e.append(b, c.yen ? ` ${c.yen}　${c.text}` : ' ' + c.text); if (c.ja) { const j = document.createElement('small'); j.textContent = c.ja; e.append(j); } if (c.yen) e.className = 'tip2 t' + (c.tier || 0); else if (c.bad) e.className = 'bad'; list.append(e); while (list.childElementCount > 6) list.firstElementChild.remove(); },
  };
}
