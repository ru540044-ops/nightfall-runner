// 跡地とゲームの配線: 巣の敵・残り数の表示・取り返した時のお礼・住人の入れ替え・家賃・夜の襲撃・金庫・地図の印。
import { RUINS, ruinOf } from './ruin-list.js';
import { createRuins } from './ruin-core.js';
import { ruinBoxes } from './ruin-parts2.js';
import { ruinMats } from './ruin-kit.js';
import { ruinChat, ruinGreet } from './ruin-folk.js';
import { createNest, gateSpots, isBigOne, openSpots } from './ruin-nest.js';
const NIGHT_LS = 0.35, NEAR = 70, WAKE = 17, FAR = 130, HELD = { S: 2000, M: 3500, L: 6000 };
const gap = (s, p) => Math.hypot(Math.max(s.x0 - p.x, 0, p.x - s.x1), Math.max(s.z0 - p.z, 0, p.z - s.z1)), yenText = (n) => `¥${n.toLocaleString('en-US')}`;

export function createRuin({ G, X, storage, reset, yen = () => null, bank = () => null, money = () => null, random = Math.random }) {
  const sites = new Map((G.sites || []).filter((s) => s.cls === 'ruin').map((s) => [s.id, s])), nest = createNest({ X, random }), todo = [], spots = new Map(); let acc = 0, at = null, seen = null, wait = 0;
  const say = (m) => { try { G.toast(m); } catch { /* 無視 */ } }, name = (id) => ruinOf(id).name, stockYen = (n) => { const y = yen(); if (y) y.add(n); };
  /** 段階と人数を、集落の表（地図・看板・安全地帯・住人）へ写す */
  const sync = (id) => { const s = sites.get(id); if (!s) return; s.stage = R.stage(id); s.pop = R.pop(id); s.off = !s.stage; s.open = s.off || !!(R.raid && R.raid.id === id); s.bank = !!ruinOf(id).bank; };
  const rebuild = (id) => { sync(id); todo.push(id); };   // 組み直すのは次のコマ（敵の処理の途中で、壁の一覧を変えないため）
  const R = createRuins({ storage, random, on(ev, id, v) {
    const mail = globalThis.__nrMail, kind = ev === 'grown' ? v === 3 && 'town' : ['taken', 'held', 'lost'].includes(ev) && ev; if (mail && kind) mail.send(kind, name(id), v); if (globalThis.__nrAi && (ev === 'taken' || ev === 'held')) globalThis.__nrAi.earn(ev === 'taken' ? 'ruin' : 'held');
    if (ev === 'taken') { G.reward(v.screws, v.exp); stockYen(v.yen); G.announce('取り返した！', `${name(id)} に人が帰ってくる`); say(`お礼: ネジ +${v.screws}　${yenText(v.yen)}（取り返した跡地 ${R.taken().length} / ${R.total}）`); G.sound(330, 990, 0.8, 0.2); rebuild(id); const s = sites.get(id); if (s) nest.leave(id, s.x1 + 14, s.z); }
    else if (ev === 'grown') { say(v === 3 ? `🏘 ${name(id)} が町になった！ 住人 ${R.pop(id)} 人` : `🏠 ${name(id)} の暮らしが始まった。住人 ${R.pop(id)} 人`); rebuild(id); }
    else if (ev === 'rent') { const b = bank(); if (b) b.income(v, '家賃'); else stockYen(v); say(`🏠 取り返した町の家賃 +${yenText(v)}${b ? '（銀行へ）' : ''}`); }
    else if (ev === 'raid') { sync(id); G.announce('群れが来る！', `${name(id)} を守れ（夜明けまで）`); say(`${name(id)} に群れが向かっている。${v} 体倒せば守れる`); G.sound(180, 60, 1.2, 0.25); }
    else if (ev === 'held') { sync(id); const y = HELD[ruinOf(id).rank]; G.reward(80, 120); stockYen(y); G.announce('守りきった！', `${name(id)}　お礼 ${yenText(y)}`); const s = sites.get(id); if (s) nest.leave(id, s.x1 + 40, s.z); }
    else if (ev === 'lost') { say(`${name(id)} は、住人が ${v} 人避難した（明日には戻る）`); rebuild(id); }
    else rebuild(id);
  } });
  for (const id of sites.keys()) sync(id);
  const openAt = (id) => { if (!spots.has(id)) { const s = sites.get(id); spots.set(id, openSpots(ruinBoxes(id, 0), (s.x1 - s.x0) / 2, (s.z1 - s.z0) / 2)); } return spots.get(id); };
  /** 敵を足す所。from 〜 to の距離で、ばらばらに選ぶ */
  const spotFor = (s, list, p, from, to) => { let best = null; for (let k = 0; k < 24; k++) { const [a, b] = list[Math.min(list.length - 1, Math.floor(random() * list.length))], x = s.x + a, z = s.z + b, d = Math.hypot(x - p.x, z - p.z); if (d >= from && d <= to) return [x, z]; if (d >= from && (!best || d < best[2])) best = [x, z, d]; } return best; };
  function step(p) {   // 0.4 秒ごと
    const old = at; at = null; let raidSite = R.raid && sites.get(R.raid.id);
    for (const [id, s] of sites) { const d = gap(s, p); if (d > FAR || Math.abs(p.y + 18) > 60) { if (seen === id) { nest.of(id).forEach(nest.wipe); seen = null; } continue; } if (d <= 0) at = id; if (s.off && d < NEAR) hunt(id, s, p, d); }
    if (raidSite && gap(raidSite, p) < 45) defend(raidSite, p);
    if (at && at !== old) { const s = sites.get(at); if (s.off) G.announce(`跡地　${name(at)}`, R.phase(at) === 'big' ? '巣の主を倒せ' : `ゾンビの巣　残り ${R.left(at)}`); }
    const r = at && ruinOf(at); if (r && r.vault && R.vaultLeft(at) && !sites.get(at).off) { const s = sites.get(at); if (Math.hypot(p.x - s.x - r.vault[0], p.z - s.z - r.vault[1]) < 3.2 && R.takeVault(at)) { const m = money(), t = m && m.crate ? m.crate(3) : ''; G.announce('金庫が開いた！', name(at)); if (t) say(`金庫の中身: ${t}`); G.chest(); } }
  }
  function hunt(id, s, p, d) {
    seen = id; const live = nest.of(id), size = R.size(id), phase = R.phase(id), inside = d <= 0;
    for (const a of live) {   // 近づくと起きる。引っかかって来られない敵は、別の所から出直す
      if (Math.hypot(a.home.x - s.x, a.home.z - s.z) > 110) { nest.wipe(a); continue; } const q = a.p.distanceTo(p); if (!a.hunt && q < WAKE) a.hunt = true; a.ruinT = a.hunt && q > 5 && q >= (a.ruinD ?? 1e9) - 0.6 ? (a.ruinT || 0) + 0.4 : 0; a.ruinD = q;
      if (a.ruinT > 9) { const t = spotFor(s, openAt(id), p, 18, 40); if (t) { a.home.set(t[0], -18, t[1]); a.p.copy(a.home); a.x = t[0]; a.min = t[1] - 6; a.max = t[1] + 6; a.ruinT = 0; a.ruinD = 1e9; } }
    }
    const big = phase === 'big', want = big ? 4 : Math.min(size.at, R.left(id)); if (big && !live.some((a) => a.ruinBig)) { const t = spotFor(s, openAt(id), p, 16, 60); if (t && nest.call(id, t[0], t[1], p, { big: size.big, hunt: inside })) { G.announce('巣の主が現れた！', '倒せば、この場所を取り返せる'); G.sound(90, 45, 1.4, 0.3); } return; }
    if (live.length < want) { const first = live.length === 0 && !inside, t = spotFor(s, openAt(id), p, first ? 10 : 20, 90); if (t) nest.call(id, t[0], t[1], p, { hunt: inside && !first && random() < 0.6 }); }
  }
  function defend(s, p) { const live = nest.of(s.id); if (live.length >= Math.min(7, R.raid.left)) return; const t = spotFor(s, gateSpots((s.x1 - s.x0) / 2, (s.z1 - s.z0) / 2), p, 12, 80); if (t) nest.call(s.id, t[0], t[1], p, { hunt: true }); }
  const api = {
    core: R, sites, mats: ruinMats, stage: R.stage, boxes: (id) => ruinBoxes(id, R.stage(id)), greet: (p) => ruinGreet(p, R.stage(p.site.id)), smallTalk: (p) => ruinChat(p, R.stage(p.site.id)),
    /** 銀行の中など、歩く住人が入らない所 */
    inside(site, x, z, m = 0) { const h = ruinOf(site.id); return !!(h && h.hall) && Math.abs(x - site.x - h.hall[0]) < h.hall[2] / 2 + m && Math.abs(z - site.z - h.hall[1]) < h.hall[3] / 2 + m; },
    /** 敵が 1 体倒れた時。跡地の敵か、跡地の中で倒した敵を数える */
    kill(a) {
      if (!a || !a.p || a.type === 'repo' || X.deepOn()) return; let id = a.ruin || null; if (!id) for (const [k, s] of sites) if (gap(s, a.p) <= (R.raid && R.raid.id === k ? 25 : 0)) { id = k; break; }
      const big = isBigOne(a); if (a.ruin) nest.wipe(a); if (!id) return; const before = R.left(id); if (R.kill(id, big) && R.phase(id) === 'nest' && before !== R.left(id) && R.left(id) % 5 === 0) say(`跡地　${name(id)}　残り ${R.left(id)}`);
    },
    tick(dt) {
      if (todo.length) for (const id of new Set(todo.splice(0))) reset(id, true); if (!X.agents() || !X.scene()) return; R.tick(dt); if ((acc += dt) < 0.4) return; acc = 0; if (X.deepOn()) { at = null; return; }
      const p = G.player.p, night = X.ls() < NIGHT_LS; let near = null, nd = 1500; for (const [id, s] of sites) if (!s.off) { const d = gap(s, p); if (d < nd) { nd = d; near = id; } } R.night(night, near); step(p);
    },
    /** 画面の 1 行。跡地の中か、襲撃の時だけ */
    hud() { if (at && sites.get(at).off) return `跡地 ${name(at)}　${R.phase(at) === 'big' ? '巣の主を倒せ' : `残り ${R.left(at)}`}`; if (R.raid) return `${name(R.raid.id)} を守れ　残り ${R.raid.left}`; return ''; },
    /** 地図の印（襲撃されている町だけ。跡地は地図の色で分かる） */
    marks() { const s = R.raid && sites.get(R.raid.id); return s ? [{ x: s.x, z: s.z, kind: 'tower', color: '#ff5a4a' }] : []; },
    list: () => RUINS.map((r) => { const s = sites.get(r.id); return { id: r.id, name: r.name, stage: R.stage(r.id), pop: R.pop(r.id), left: R.left(r.id), phase: R.phase(r.id), x: s ? s.x : 0, z: s ? s.z : 0 }; }),
    admin(id, n) { return id === 'raid' ? R.startRaid(n && R.stage(n) ? n : R.taken()[0]) : id === 'all' ? RUINS.map((r) => R.set(r.id, n)).length : R.set(id, n); },
  };
  return api;
}
