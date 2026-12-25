// 駅の文字の看板: 駅名の板・次の電車・入口の看板。近くの駅の分だけ、1 枚の絵に描いて 1 回で出す
import { BEND } from '../world/bend.js';
import { createSigns } from './signs.js';

const SIZE = 1024, TALL = 1184, NAMES = 6, F = '"Hiragino Sans","Noto Sans JP","Noto Sans CJK JP",sans-serif', US = '"Helvetica Neue",Arial,sans-serif';
/** 絵の中の場所 [x, y, 幅, 高さ] */
const cellOf = (id) => { const i = +id.slice(1); return id[0] === 'N' ? [(i % 2) * 512, Math.floor(i / 2) * 192, 512, 192] : id[0] === 'T' ? [(i % 2) * 512, 576 + Math.floor(i / 2) * 150, 512, 150] : [0, 1026, 1024, 158]; };
const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
export function createStationBoards(scene) {
  let c = null, last = '', G = null, count = 0;
  const init = () => { G = createSigns(scene, { size: SIZE, tall: TALL, draw: (q) => { c = q; }, rect: (id) => { const [x, y, w, h] = cellOf(id); return [(x + 2) / SIZE, 1 - (y + h - 2) / TALL, (w - 4) / SIZE, (h - 4) / TALL]; }, cap: 96, dim: 0, k: 0.95 }, 'station'); };
  const fit = (t, x, y, w, size, font, weight = 700) => { let s = size; do { c.font = `${weight} ${s}px ${font}`; s -= 2; } while (c.measureText(t).width > w && s > 10); c.fillText(t, x, y); };
  function name(i, q) {
    const [x, y, w, h] = cellOf('N' + i); if (q.us) { c.fillStyle = '#14171a'; c.fillRect(x, y, w, h); c.fillStyle = '#f4f4f0'; c.fillRect(x, y + 14, w, 5); c.textAlign = 'left'; c.textBaseline = 'middle'; fit(q.name, x + 24, y + 96, w - 48, 74, US); c.beginPath(); c.fillStyle = css(q.color); c.fillRect(x + 24, y + 150, w - 48, 14); return; }
    c.fillStyle = '#fafaf6'; c.fillRect(x, y, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#16181a'; fit(q.name, x + w / 2, y + 58, w - 60, 78, F, 800); c.fillStyle = css(q.color); c.fillRect(x, y + 112, w, 30); c.beginPath(); c.moveTo(x + w - 46, y + 100); c.lineTo(x + w - 14, y + 127); c.lineTo(x + w - 46, y + 154); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(x + w / 2 - 14, y + 113, 28, 28); c.fillStyle = '#3a3f44'; c.textAlign = 'left'; fit(q.prev || '', x + 18, y + 168, w * 0.42, 28, F); c.textAlign = 'right'; fit(q.next || '', x + w - 18, y + 168, w * 0.42, 28, F);
  }
  function train(i, q) {
    const [x, y, w, h] = cellOf('T' + i); c.fillStyle = '#0b0d0f'; c.fillRect(x, y, w, h); c.textBaseline = 'middle'; const f = q.us ? US : F; q.rows.forEach((r, k) => { const v = y + 42 + k * 66; c.textAlign = 'left'; c.fillStyle = k ? '#c8892a' : '#ffb03a'; fit(r[0], x + 18, v, 306, 40, f); c.textAlign = 'right'; c.fillStyle = r[2] ? '#ff5a4a' : k ? '#6aa85a' : '#8af06a'; fit(r[1], x + w - 16, v, 158, 38, f); });
  }
  function gate(q) { const [x, y, w, h] = cellOf('G0'); c.fillStyle = q.us ? '#14171a' : '#fafaf6'; c.fillRect(x, y, w, h); c.fillStyle = css(q.color); c.fillRect(x, y + (q.us ? 8 : h - 18), w, q.us ? 7 : 18); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = q.us ? '#f4f4f0' : '#16181a'; fit(q.us ? q.name : q.name + (/駅$/.test(q.name) ? '' : '駅'), x + w / 2, y + (q.us ? 88 : 72), w - 80, 104, q.us ? US : F, 800); }
  return {
    get count() { return count; },
    /** list = 近くのホーム [{ name, prev, next, color, us, rows: [[行き先, 時間, 赤か]…], boards }]、g = 近くの入口 { name, color, us, board } か null。同じ中身なら、描き直さない */
    set(list, g) {
      const L = list.slice(0, NAMES), key = JSON.stringify([L.map((q) => [q.i, q.rows]), g?.name]); if (key === last) return; last = key; if (!L.length && !g) { G?.set([]); count = 0; return; } if (!G) init(); const out = []; L.forEach((q, i) => { name(i, q); train(i, q); for (const b of q.boards) { const y = b.y - BEND.high(b.x, b.z), s = Math.sin(b.yaw), k = Math.cos(b.yaw), add = (e, d) => out.push([(b.t === 'name' ? 'N' : 'T') + i, b.x + s * d * e, y, b.z + k * d * e, b.w, b.h, b.yaw + (e < 0 ? Math.PI : 0)]); if (b.t === 'name') add(1, 0.012); else { add(1, 0.112); add(-1, 0.112); } } }); if (g) { gate(g); out.push(['G0', g.board.x, 0.14 + g.board.up, g.board.z, g.board.w, g.board.h, g.board.yaw]); } G.set(out); G.tex.needsUpdate = true; count = out.length;
    },
    lost() { last = ''; G?.set([]); count = 0; },
  };
}
