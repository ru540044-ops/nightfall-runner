// 曲の設計図（純ロジック）: 局ごとの速さ・コード・リズム・メロディ。曲はその場で作る（録音した音は使わない）
const N = (s) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s), b = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return b + 12 * (+m[3] + 1); };
export const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const Q = { maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], maj: [0, 4, 7], m: [0, 3, 7], sus: [0, 5, 7], 5: [0, 7, 12] };
const C = (list) => list.split(' ').map((c) => { const [r, q] = c.split(':'); return { root: N(r), notes: Q[q].map((i) => N(r) + 12 + i) }; });
// drum: 1 小節 16 マス。x = 強い・o = 弱い。bass: 数字 = 根音からの半音（. = 休み）
export const STATIONS = [
  { id: 'pop', name: 'シティ 81.9', sub: '夜のドライブに、きらめくポップス', bpm: 112, swing: 0, land: 'jp', songs: [C('F3:maj7 E3:7 A3:m7 G3:m7'), C('D3:m9 G3:7 C3:maj9 A3:7'), C('Bb2:maj7 A2:m7 G2:m7 C3:7')], scale: [0, 2, 4, 7, 9], key: 'F', kick: 'x...x...x...x..o', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.xo', bass: '0..0..12.0.0.7.12.0', lead: 'bell', pad: 'epiano', stab: 1 },
  { id: 'lofi', name: 'よるの喫茶室 77.5', sub: '雨の日にも合う、ゆっくりした音', bpm: 78, swing: 0.17, land: 'jp', songs: [C('D3:m9 G2:7 C3:maj9 C3:maj9'), C('F2:maj9 E2:m7 D2:m9 E2:m7'), C('A2:m9 D3:7 G2:maj9 E2:7')], scale: [0, 2, 4, 7, 9], key: 'C', kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.oo', bass: '0.......7...0...', lead: 'soft', pad: 'epiano', dust: 1 },
  { id: 'rock', name: 'K-ROAD 98.7', sub: 'Classic drive. 昔ながらのロック', bpm: 124, swing: 0, land: 'us', songs: [C('A2:5 A2:5 D3:5 E3:5'), C('E2:5 G2:5 D3:5 A2:5'), C('G2:5 C3:5 G2:5 D3:5')], scale: [0, 3, 5, 7, 10], key: 'A', kick: 'x.x.....x.x...x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', bass: '0.0.0.0.0.0.0.0.', lead: 'lead', pad: 'guitar', chug: 1 },
  { id: 'house', name: 'PULSE 104.3', sub: '朝まで続く、四つ打ち', bpm: 124, swing: 0, land: '', songs: [C('A2:m7 F2:maj7 C3:maj7 G2:7'), C('D3:m9 Bb2:maj7 F2:maj7 C3:7'), C('E2:m7 C2:maj7 G2:maj7 D3:7')], scale: [0, 3, 5, 7, 10], key: 'A', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', bass: '..0...0...0..12..0.', lead: 'pluck', pad: 'saw', stab: 1 },
  { id: 'jazz', name: 'サンセット・ラウンジ 90.1', sub: 'ピアノとベースの、静かな夕暮れ', bpm: 104, swing: 0.3, land: 'us', songs: [C('D3:m7 G2:7 C3:maj7 A2:7'), C('G2:m7 C3:7 F2:maj7 D3:7'), C('E3:m7 A2:7 D3:m7 G2:7')], scale: [0, 2, 3, 5, 7, 9, 10], key: 'D', kick: 'x.......o.......', snare: '......o.......o.', hat: 'x...x..ox...x..o', bass: '0...4...7...10..', lead: 'piano', pad: 'piano', walk: 1 },
];
export const stationOf = (id) => STATIONS.find((s) => s.id === id) || null;
/** 「0..0..12.0」を 16 マスに分ける */
export function cells(p) { const o = []; for (let i = 0; i < p.length && o.length < 16; i++) { if (p[i] === '.') o.push(null); else { let v = p[i]; if (v === '1' && /[0-2]/.test(p[i + 1] || '')) v += p[++i]; o.push(+v); } } while (o.length < 16) o.push(null); return o; }
export const rng = (s) => { let v = (Math.floor(s) % 2147483646) + 1; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
/** bar 小節目に鳴らす音 [{ at 0..1（小節の中）, d 長さ（拍）, k 種類, n 音の高さ, g 強さ }]。同じ seed なら同じ曲 */
export function barOf(st, bar, seed) {
  const song = st.songs[seed % st.songs.length], ch = song[bar % song.length], sec = Math.floor(bar / 8) % 6, intro = bar < 4, full = sec !== 3, out = [], r = rng(seed * 977 + (bar % 16) * 131 + (sec > 3 ? 7 : 0)), at = (i) => (i + (i % 2 ? st.swing : 0)) / 16, add = (k, i, n, d, g) => out.push({ k, at: at(i), n, d, g });
  if (!intro || st.id === 'house') for (let i = 0; i < 16; i++) { const a = st.kick[i], b = st.snare[i], c = st.hat[i]; if (a !== '.' && full) add('kick', i, 0, 0.3, a === 'x' ? 1 : 0.6); if (b !== '.' && full) add('snare', i, 0, 0.3, b === 'x' ? 0.8 : 0.4); if (c !== '.') add('hat', i, 0, 0.1, c === 'x' ? 0.5 : 0.28); } if (bar % 8 === 7 && full) for (const i of [13, 14, 15]) add('snare', i, 0, 0.2, 0.35 + (i - 12) * 0.14);
  cells(st.bass).forEach((v, i) => { if (v !== null && !(intro && bar < 2)) add('bass', i, ch.root - (ch.root > 45 ? 12 : 0) + (st.walk && i === 12 ? 10 : v), st.walk ? 0.9 : 0.42, 0.8); });
  if (st.chug) for (const i of [0, 3, 6, 8, 11, 14]) add(st.pad, i, ch.notes.map((n) => n - 12), 0.5, 0.5); else if (st.stab) { add(st.pad, 0, ch.notes, 1.4, 0.55); for (const i of r() < 0.5 ? [6, 10] : [7, 11, 14]) add(st.pad, i, ch.notes, 0.35, 0.42); } else { add(st.pad, 0, ch.notes, st.walk ? 1.1 : 3.6, 0.6); if (r() < 0.6) add(st.pad, st.walk ? 7 : 10, ch.notes, 0.8, 0.38); }
  if (!intro && sec % 2 === 1 || sec === 4) { const key = N(st.key + '4'), sc = st.scale; let p = Math.floor(r() * sc.length) + 2, i = Math.floor(r() * 3); while (i < 15) { p = Math.max(0, Math.min(sc.length * 2 - 1, p + Math.floor(r() * 5) - 2)); const d = [2, 2, 3, 4, 6][Math.floor(r() * 5)]; let n = key + sc[p % sc.length] + 12 * Math.floor(p / sc.length); if (i % 8 === 0) { const c = ch.notes.map((q) => q + 12 * Math.round((n - q) / 12)); n = c.reduce((a, q) => (Math.abs(q - n) < Math.abs(a - n) ? q : a)); } if (r() < 0.82) add(st.lead, i, n, d / 4, 0.5); i += d; } }
  return out;
}
