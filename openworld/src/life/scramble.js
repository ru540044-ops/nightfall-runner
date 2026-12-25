// お金の取り合い（純ロジック）: 気づく → 走る → しゃがんで拾う → よろこぶ。crowd の人の動きのかわりに呼ばれる。子どもは来ない
import { HANDS, wants } from '../play/cash-rules.js';

const SEE = ['マジで！？', 'お金だ！', 'えっ、本物！？', 'うそでしょ！？', '拾え拾え！'], RUSH = ['それ、私の！', 'どいて！', '早い者勝ち！', 'こっちにもある！'], GLAD = ['ありがとう！', '今日ツイてる！', 'やったー！', '神様ですか！？', 'ごちそうさまです！'], RICH = ['家が買える！', '仕事やめる！', '人生変わった！', '夢じゃないよね！？'];
/** pile = 落ちているお金、react = 街の人の動きの道具、say(p, 文, 秒) */
export function createScramble({ pile, react, say, most = 26, rnd = Math.random }) {
  const men = [], pick = (a) => a[Math.floor(rnd() * a.length)]; let quiet = 0; const talk = (p, a, sec = 2.2) => { if (quiet > 0) return; quiet = 0.55; say(p, pick(a), sec); };
  const busy = (p) => p.stun > 0 || p.up > 0 || p.duck > 0 || p.mad > 0 || p.fear > 0;
  function free(p) { const c = p.cash; p.cash = null; if (p.mind === mind) p.mind = c?.was || react.mind; }
  /** いちばん取りやすい物。同じ物をねらう人が多いほど、後回し */
  function aim(p) { let b = null, s = 1e9; for (const q of pile.pool) { if (!q.on || !q.low) continue; const d = Math.hypot(q.x - p.x, q.z - p.z) + q.w * 1.6 + p.seed * 0.4 - (q.k === 'pile' ? 5 : q.k === 'wad' ? 2.5 : 0); if (d < s) { s = d; b = q; } } if (b) b.w++; return b; }
  function mind(p, dt, play, env) {
    const c = p.cash; if (!c) { p.mind = react.mind; return false; } if (busy(p)) { free(p); return p.fear > 0 ? false : p.mind(p, dt, play, env); }
    if (c.wait > 0) { c.wait -= dt; react.turn(p, c.x, c.z, dt, 5); p.v = 0; play(p, 'idle'); if (c.wait <= 0 && c.first) talk(p, SEE); return true; }
    if (c.end > 0) { c.end -= dt; p.v = 0; react.settle(p, dt, env); play(p, c.clip); if (c.end <= 0) { free(p); if (c.got >= 1_000_000) { p.fear = 6; p.fx = c.x; p.fz = c.z; if (p.state === 'stay') p.state = 'walk'; } } return true; }
    let q = c.q; if (q && (!q.on || c.id !== q.id)) { if (c.bend > 0 && rnd() < 0.5) talk(p, RUSH, 1.6); q = c.q = null; c.bend = 0; } if (!q) { if (c.n < HANDS) q = c.q = aim(p); if (!q) { c.end = 1.5 + rnd() * 1.2; c.clip = c.got ? (rnd() < 0.5 ? 'jump' : 'wave') : 'idle2'; if (c.got) talk(p, c.got >= 10_000_000 ? RICH : GLAD, 2.4); return true; } c.id = q.id; c.go = 0; }
    const d = Math.hypot(q.x - p.x, q.z - p.z); if (d > 0.62 && !(c.bend > 0)) { if ((c.go += dt) > 14) { c.q = null; c.n = HANDS; return true; } react.go(p, q.x, q.z, d < 1.4 ? 2.6 : p.kind === 'elder' ? 2.4 : 4.5 + p.seed, dt, env, 11); play(p, p.v > 2.8 ? 'run' : p.v > 0.3 ? 'walk' : 'idle'); return true; }
    p.v = 0; react.turn(p, q.x, q.z, dt, 6); react.settle(p, dt, env); if (!pile.down(q)) { play(p, 'idle2'); return true; } play(p, 'gather'); const was = c.bend; c.bend += dt; const need = q.k === 'pile' ? 1.5 : q.k === 'wad' ? 0.7 : 0.42; if (was < need && c.bend >= need) { c.got += pile.take(q); c.n++; c.q = null; c.bend = 0; if (rnd() < 0.12) talk(p, GLAD, 1.8); } return true;
  }
  const S = {
    men, mind, get count() { return men.length; },
    /** 呼ぶ。was = 終わった後の動き（ヤンキーなど） */
    join(p, x, z, i = 0) { if (men.length >= most || p.cash || !wants(p, i)) return false; p.fear = p.gawk = 0; p.cash = { x, z, was: p.mind && p.mind !== react.mind ? p.mind : null, wait: 0.12 + rnd() * 0.7, first: men.length < 4 || rnd() < 0.25, q: null, id: 0, n: 0, got: 0, go: 0, bend: 0, end: 0, clip: 'idle' }; p.mind = mind; p.phone = false; if (p.state === 'stay') p.state = 'walk'; men.push(p); return true; },
    /** (x, z) から r m の人を、近い順に呼ぶ */
    call(list, x, z, r, i) { let n = 0; const L = list.filter((p) => !p.cash && (!p.mind || p.mind === react.mind) && wants(p, i) && Math.hypot(p.x - x, p.z - z) < r).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)); for (const p of L) if (S.join(p, x, z, i)) n++; return n; },
    step(dt, list) { quiet -= dt; for (const q of pile.pool) q.w = 0; for (let i = men.length - 1; i >= 0; i--) { const p = men[i]; if (!p.cash || p.mind !== mind || p.dead || p.down > 0 || !list.includes(p)) { if (p.cash) free(p); men.splice(i, 1); } else if (p.cash.q?.on) p.cash.q.w++; } },
    clear() { for (const p of men) if (p.cash) free(p); men.length = 0; },
  }; return S;
}
