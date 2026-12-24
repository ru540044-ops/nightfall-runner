// 目もりを止める遊び（DOM）: 動く針を、緑の所で止める。釣り・クレーン・カラオケ・筋トレで使う
export function createGauge(root, I) {
  const el = document.createElement('section'), b = document.createElement('b'), s = document.createElement('small'), bar = document.createElement('div'), zone = document.createElement('i'), pin = document.createElement('u'); el.className = 'gauge'; el.hidden = true; bar.append(zone, pin); el.append(b, s, bar); root.append(el); let o = null, t = 0, n = 0, hits = 0, a = 0, wide = 0, pause = 0;
  const lay = () => { wide = Math.max(0.07, o.wide * (1 - 0.09 * n)); a = 0.12 + Math.random() * (0.76 - wide); zone.style.left = a * 100 + '%'; zone.style.width = wide * 100 + '%'; s.textContent = `緑の所で押す（${n + 1} / ${o.times}）`; }, at = () => { const q = (t * o.speed) % 2; return q < 1 ? q : 2 - q; };
  const D = {
    get open() { return !!o; },
    /** o = { title, times 回数, wide 緑の幅 0..1, speed 1 秒に進む量, done(当たった回数) } */
    start(q) { o = { times: 3, wide: 0.24, speed: 0.8, ...q }; t = Math.random(); n = hits = 0; pause = 0.25; b.textContent = o.title; el.classList.toggle('low', !!o.low); el.hidden = false; lay(); },
    hit() { if (!o || pause > 0) return; const p = at(), ok = p > a - 0.012 && p < a + wide + 0.012; if (ok) hits++; zone.style.background = ok ? '#7ff0a4' : '#c0483a'; pause = o.rest || 0.42; n++; o.beat?.(ok); },
    step(dt) { if (!o) return; if (pause > 0) { pause -= dt; if (pause <= 0) { zone.style.background = ''; if (n >= o.times) { const q = o; o = null; el.hidden = true; q.done(hits); return; } lay(); } return; } t += dt; pin.style.transform = `translateX(${at() * (bar.clientWidth - 5)}px)`; if (I.take('use') || I.take('jump') || I.take('hit')) D.hit(); },
    stop() { o = null; el.hidden = true; },
  }; el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); D.hit(); }); return D;
}
