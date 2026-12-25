// ほかの配信者の配信を見る画面（DOM）: 名前・見ている人・コメント・せりふ・贈り物・フォロー・次の人へ
import { ART } from './live-panel.js';
import { QUICK, TIPS, TIPS_US } from '../play/watch-cast.js';

/** on = { close, next, follow, send(文), tip(円), $ } */
export function createWatchUi(root, on) {
  const el = (tag, cls, p, t = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (t) e.textContent = t; p?.append(e); return e; }, btn = (cls, p, t, f, label = '') => { const b = el('button', cls, p, t); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', f); return b; };
  const box = el('section', 'watch', root); box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'ほかの人の配信'); for (const t of ['pointerdown', 'wheel', 'touchstart']) box.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
  const top = el('header', '', box), face = el('b', 'wf', top), who = el('div', 'wn', top), name = el('strong', '', who), title = el('small', '', who), live = el('span', 'wl', top); el('i', '', live, 'LIVE'); const seen = el('em', '', live, '0'), fol = btn('wo', top, 'フォロー', on.follow), nx = btn('wx', top, '次', on.next, '次の配信者へ'), x = btn('wx', top, '×', on.close, '配信を閉じる');
  const list = el('div', 'wchat', box), speech = el('p', 'wsay', box), air = el('div', 'wgifts', box), foot = el('footer', '', box), quick = el('div', 'wquick', foot), tips = el('div', 'wtips', foot), bar = el('form', 'wbar', foot), input = el('input', '', bar); list.setAttribute('aria-hidden', 'true'); speech.setAttribute('aria-live', 'polite'); input.type = 'text'; input.maxLength = 40; input.placeholder = 'コメントする…'; input.setAttribute('aria-label', 'コメント'); input.enterKeyHint = 'send'; input.autocomplete = 'off';
  const go = el('button', 'wsend', bar, '送る'); go.type = 'submit'; const gift = btn('wgift', bar, '¥', () => { tips.hidden = !tips.hidden; quick.hidden = !tips.hidden; gift.setAttribute('aria-pressed', !tips.hidden); }, '投げ銭'); bar.addEventListener('submit', (e) => { e.preventDefault(); const t = input.value; input.value = ''; input.blur(); on.send(t); }); for (const t of QUICK) btn('', quick, t, () => on.send(t)); const have = el('small', '', tips); let sums = TIPS; TIPS.forEach((y, i) => btn('', tips, '', () => on.tip(sums[i]))); tips.hidden = true;
  addEventListener('keydown', (e) => { if (box.hidden) return; if (e.code === 'Escape') { if (document.activeElement === input) input.blur(); else on.close(); } if (e.target !== input) e.stopImmediatePropagation(); }, true);
  return {
    el: box, show(v) { box.hidden = !v; root.classList.toggle('watching', v); list.replaceChildren(); air.replaceChildren(); speech.hidden = true; tips.hidden = true; quick.hidden = false; gift.setAttribute('aria-pressed', false); if (!v) input.blur(); }, cut() { box.classList.remove('cut'); void box.offsetWidth; box.classList.add('cut'); },
    head(o) { face.textContent = o.name.slice(0, 1); name.textContent = o.name; title.textContent = o.title + (o.heart ? `　なじみ ${'♥'.repeat(o.heart)}` : ''); fol.textContent = o.on ? 'フォロー中' : 'フォロー'; fol.classList.toggle('on', o.on); fol.setAttribute('aria-pressed', o.on); have.textContent = '持っているお金 ' + o.yen; sums = o.us ? TIPS_US : TIPS; [...tips.querySelectorAll('button')].forEach((b, i) => { b.textContent = on.$(sums[i]); }); },
    seen(v) { const t = Math.round(v).toLocaleString('ja-JP'); if (seen.textContent !== t) seen.textContent = t; },
    /** c = { who, text, ja, yen, me } */
    chat(c) { const e = el('p', c.me ? 'me' : c.yen ? 'gold' : '', null), b = el('b', '', e, c.who); void b; e.append(c.yen ? ` ${c.yen}　${c.text}` : ' ' + c.text); if (c.ja) el('small', '', e, c.ja); list.append(e); while (list.childElementCount > 7) list.firstElementChild.remove(); },
    say(t) { if (speech.textContent === t && speech.hidden === !t) return; speech.textContent = t; speech.hidden = !t; },
    gift(kind, w, n, yen) { while (air.childElementCount > 2) air.firstElementChild.remove(); const e = el('div', 'gift g-' + kind, air); e.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${ART[kind]}</svg>`; const p = el('p', '', e); el('b', '', p, w); p.append(` ${n}`); el('span', '', p, yen); setTimeout(() => e.remove(), 4200); },
  };
}
