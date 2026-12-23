// 管理サイトの「開発ツール」から、埋め込まれたゲームを操作する窓口。
// 受け付けるのは: ① iframe に埋め込まれていて ② 送り元が親ウィンドウで ③ URL が許可リストにある、メッセージだけ。
import { validate, accept } from './admin-bridge-core.js';
import { createStats } from './admin-bridge-stats.js';
import { createHitbox } from './admin-bridge-hitbox.js';

// Lv n に必要な累計経験値（ゲームの式: 1 つ上がるごとに 30 + (n-1)*20）
const expFor = (lv) => 30 * (lv - 1) + 10 * (lv - 1) * (lv - 2);

export function createAdminBridge({ G, X, tune, TU, audio, win, lynel = () => null }) {
  const debug = /nrdebug/.test(win.location.search);
  const time = (win.__nrTime = win.__nrTime || { k: 1 });
  let origin = null, paused = false, stepLeft = 0, frozen = false, stats = null, hitbox = null;
  const send = (m) => { if (origin && win.parent !== win) { try { win.parent.postMessage(m, origin); } catch { /* 無視 */ } } };
  G.onPause(() => paused && stepLeft <= 0);

  const types = () => Object.keys(X.ne() || {});
  const hello = () => ({ nr: 'admin-hello', spec: TU.SPEC, tune: { ...tune }, types: types(), version: 1,
    sites: G.sites.map((s) => ({ id: s.id, name: s.name, x: s.x, z: s.z })), anims: win.__nrAnim ? win.__nrAnim.catalog : [], gore: win.__nrDis ? win.__nrDis.mode : 'normal', ropes: win.__nrRope ? win.__nrRope.count() : 0, tiers: [1, 2, 3, 4, 5, 6, 7, 8].map((t) => ({ t, name: X.tierName(t), list: X.tiers(t) })) });

  const addWeapon = (type) => {
    if (![1, 2, 3, 4, 5, 6, 7, 8].some((t) => X.tiers(t).includes(type))) return '知らない武器です';
    const d = G.gear.data(); if (d.weapons.length >= 20) return '持ち物がいっぱいです（20 本）';
    d.weapons.push({ type, grade: 'std', mat: null, dur: X.dur(type, 'std') }); G.gear.load(d); return null;
  };
  const cheat = (c) => {
    switch (c.what) {
      case 'level': { const pace = window.__nrPace, need = pace ? pace.expFor(c.value) : expFor(c.value); if (pace) pace.release(); const cur = G.level.total; G.level.earn(need - cur); if (pace) pace.release(); G.hp = Math.min(G.hp, G.maxHp); return `Lv ${G.level.lv}（経験値 ${need}）`; }
      case 'hp': { const v = Math.min(c.value, G.maxHp); G.hp = v; return `HP ${v}（最大 ${G.maxHp}）`; }
      case 'hppct': { const v = Math.max(1, Math.round(G.maxHp * c.value / 100)); G.hp = v; return `HP ${v}（${c.value}%）`; }
      case 'hpmax': { win.__nrHpBonus = c.value; G.hp = Math.min(G.hp, G.maxHp); return `最大 HP ${G.maxHp}（ボーナス +${c.value}）`; }
      case 'rope': { const r = win.__nrRope; if (!r) throw new Error('縄の機能がありません'); r.add(c.value); return `縄 +${c.value}（持 ${r.count()}）`; }
      case 'screws': G.gear.gain(c.value); return `ネジ ${c.value > 0 ? '+' : ''}${c.value}`;
      case 'heal': G.hp = G.maxHp; G.refillImmune(); X.player().energy = 1; X.player().tired = false; return '全回復';
      case 'weaponAll': {
        const d = G.gear.data(); let n = 0;
        for (let t = 8; t >= 1 && d.weapons.length < 20; t--) for (const type of X.tiers(t)) { if (d.weapons.length >= 20) break; if (d.weapons.some((w) => w.type === type)) continue; d.weapons.push({ type, grade: 'std', mat: null, dur: X.dur(type, 'std') }); n++; }
        G.gear.load(d); return `武器を ${n} 個追加（強い順に 20 本まで）`;
      }
      case 'weapon': { const e = addWeapon(c.value); if (e) throw new Error(e); return `武器: ${X.wname(c.value)}`; }
      case 'hour': tune.hour = c.value; return c.value < 0 ? '時刻: 自動' : `時刻: ${c.value}`;
      case 'god': tune.god = c.value; return `無敵 ${c.value ? 'ON' : 'OFF'}`;
      default: throw new Error('未対応のチート');
    }
  };
  const spawn = ({ kind, n }) => {
    const p = X.player().p, list = X.agents() || [];
    if (X.deepOn()) throw new Error('地下では、地上の敵は出せません（地上へ戻ってから）');
    if (kind === 'lynel') { const l = lynel(); if (!l || !l.summon(22)) throw new Error('ライネルの準備がまだです'); return 'ライネルを出した'; }
    if (!types().includes(kind)) throw new Error('知らない敵です');
    const pool = list.filter((a) => a.type === kind && !(a.hunt && a.p.distanceTo(p) < 40)).sort((a, b) => a.p.distanceTo(p) - b.p.distanceTo(p));
    let k = 0;
    for (const a of pool) {
      if (k >= n) break;
      const ang = (k / n) * Math.PI * 2 + 0.6, r = 9 + k * 1.5, x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
      a.dead = a.gone = false; a.hp = a.full ?? a.hp; a.hunt = true; a.home.set(x, p.y, z); a.p.copy(a.home); a.x = x; a.min = z - 6; a.max = z + 6; k++;
    }
    if (!k) throw new Error('出せる敵がいません（全員近くにいます）');
    return `${kind} を ${k} 体出した`;
  };
  const warp = (w) => {
    const P = G.player; let x = w.x, y = w.y, z = w.z;
    if (w.to) {
      if (w.to === 'start') { x = 0; y = 0; z = 6; }
      else if (w.to === 'lynel') { const l = lynel(), a = l && l.state().agent; if (!a) throw new Error('ライネルがいません'); x = a.p.x; y = a.p.y + 2; z = a.p.z - 14; }
      else { const s = G.sites.find((q) => q.id === w.to); if (!s) throw new Error('その場所はありません'); x = s.x; y = 3; z = s.z; }
    }
    P.p.set(x, y ?? P.p.y + 2, z); P.v.set(0, 0, 0); win.dispatchEvent(new win.Event('resize')); return `ワープ → ${x.toFixed(0)}, ${z.toFixed(0)}`;
  };
  function run(c) {
    switch (c.type) {
      case 'ping': return 'pong';
      case 'snapshot': send(hello()); send(stats.snap()); return 'ok';
      case 'set': tune[c.key] = c.value; if (c.key === 'vol' && audio && audio.applyMaster) audio.applyMaster(); return `${c.key} = ${c.value}`;
      case 'cheat': return cheat(c);
      case 'yen': { const h = win.__nrHome; if (!h) throw new Error('家の機能がありません'); if (c.add !== undefined) { h.yen.add(c.add); return `yen +${c.add}（${h.fmt(h.yen.balance)}）`; } h.yen.set(c.set); return `yen を ${h.fmt(h.yen.balance)} にした`; }
      case 'money': case 'market': { const M = win.__nrMoney; if (!M) throw new Error('お金と株の機能がありません'); return c.type === 'money' ? M.admin.give(c.cur, c.n) : M.admin.move(c.op); }
      case 'bank': { const b = win.__nrBank; if (!b) throw new Error('銀行の機能がありません'); return c.op === 'men' ? win.__nrDebt.call() : b.admin(c.op, c.n); }
      case 'world': { const F = win.__nrFly; if (!F) throw new Error('飛行機の機能がありません'); const r = F.go(c.to, { free: true }); if (!r.ok) throw new Error(r.msg); return r.msg; }
      case 'brain': { const A = win.__nrAi; if (!A) throw new Error('AI の機能がありません'); return A.admin(c.op, c.n); }
      case 'ruin': { const R = win.__nrRuin; if (!R) throw new Error('跡地の機能がありません'); if (c.op === 'raid') { if (!R.admin('raid')) throw new Error('取り返した跡地がないか、もう襲われています'); return '夜の襲撃を始めた'; } const t = c.no ? R.list()[c.no - 1] : null; R.admin(t ? t.id : 'all', c.stage); return `${t ? t.name : '跡地 10 か所'}を段階 ${c.stage} にした`; }
      case 'home': { const h = win.__nrHome; if (!h) throw new Error('家の機能がありません'); if (c.go) { const r = h.goHome({ free: true }); if (!r.ok) throw new Error(r.msg); return '家に帰った'; } const r = h.setTier(c.tier); if (!r.ok) throw new Error(r.msg); return `家を ${h.tierInfo.name} にした`; }
      case 'life': { const l = win.__nrLife; if (!l) throw new Error('家の暮らしの機能がありません');
        if (c.sleep) { const r = l.sleep({ free: true }); if (!r.ok) throw new Error(r.msg); return r.msg; }
        if (c.power !== undefined) { const r = l.setPower(c.power, { free: true }); if (!r.ok) throw new Error(r.msg); return r.msg; }
        if (c.dogs) { const r = l.follow(c.dogs); return `ついてくる犬: ${r.ids.length} 匹`; }
        const r = l.stock(c.meal, c.n); if (!r.ok) throw new Error(r.msg); return `食料庫へ入れた（${c.meal} ×${c.n}）`; }
      case 'ride': { const R = win.__nrRides; if (!R) throw new Error('乗り物の機能がありません'); const r = R.buy(c.kind, { free: true }); if (!r.ok) throw new Error(r.msg); return r.msg; }
      case 'spawn': return spawn(c);
      case 'clear': { let n = 0; for (const a of X.agents() || []) if (!a.dead && !a.gone) { a.dead = a.gone = true; a.hp = 0; n++; } return `敵を ${n} 体消した`; }
      case 'anim': { const a = win.__nrAnim; if (!a) throw new Error('攻撃アニメの機能がありません'); const id = a.play(c.index); return `攻撃アニメ ${c.index + 1}/120: ${id}`; }
      case 'gore': { const d = win.__nrDis; if (!d) throw new Error('欠損の機能がありません'); d.setMode(c.mode); const b = win.document.getElementById('nr-gore-btn'); if (b) b.textContent = d.label(); return d.label(); }
      case 'bind': { const r = win.__nrRope; if (!r) throw new Error('縄の機能がありません'); const P = X.player(); const a = r.nearest ? r.nearest(P) : null; if (!a || !r.bindAgent(a)) throw new Error('近くに縛れる敵がいません'); return `縛った（${a.type}）`; }
      case 'ai': frozen = c.frozen; return `敵の動き ${frozen ? '停止' : '再開'}`;
      case 'hitbox': hitbox.set(c.on); return `当たり判定 ${c.on ? '表示' : '非表示'}`;
      case 'deep': { if (c.on) { if (c.layer) { const L = win.__nrLayers; if (!L) throw new Error('第 2 層の機能がありません'); if (X.deepOn() && L.layer !== c.layer) throw new Error('地上へ戻ってから、もう一度押してください'); if (!L.select(c.layer, { force: true })) throw new Error('その層には降りられません'); } if (X.deepOn()) return '今も地下にいます'; const P = G.player; P.p.set(0, 1.2, 20.6); P.v.set(0, -1, 0); X.deepEnter(); return c.layer ? `地下 第 ${c.layer} 層へ降りた` : '地下へ降りた'; } if (!X.deepOn()) return '今も地上にいます'; X.deepExit(); return '地上へ戻った'; }
      case 'warp': if (X.deepOn() && c.to) X.deepExit(); return warp(c);
      case 'time':
        if (c.scale !== undefined) { time.k = c.scale; return `速度 ×${c.scale}`; }
        if (c.paused !== undefined) { paused = c.paused; return paused ? '一時停止' : '再開'; }
        stepLeft = 1; win.requestAnimationFrame(() => win.requestAnimationFrame(() => { stepLeft = 0; })); return '1 フレーム送り';
      default: throw new Error('未対応');
    }
  }
  function onMessage(ev) {
    if (!accept(ev, { win, debug })) return;
    const v = validate(ev.data, TU.SPEC);
    if (!v.ok) { if (ev.data && ev.data.nr === 'admin') { origin = ev.origin; send({ nr: 'admin-ack', id: v.id ?? null, ok: false, msg: v.why }); } return; }
    if (!origin) { origin = ev.origin; stats = stats || createStats({ G, X, tune, win, send }); hitbox = hitbox || createHitbox({ X }); }
    origin = ev.origin;
    try { const msg = run(v.cmd); send({ nr: 'admin-ack', id: v.id, ok: true, msg }); if (stats) stats.log('info', `操作: ${msg}`); }
    catch (e) { send({ nr: 'admin-ack', id: v.id, ok: false, msg: e.message || '失敗しました' }); }
  }
  // 最初の「hello」までは、状態の計測もログも動かさない（管理サイトの外では何もしない）
  stats = createStats({ G, X, tune, win, send }); hitbox = createHitbox({ X });
  win.addEventListener('message', onMessage);
  return {
    tick(dt) {
      if (!origin) return;
      if (frozen) for (const a of X.agents() || []) if (a.stun < 0.4) a.stun = 0.4;
      hitbox.tick(); if (!win.document.hidden) stats.tick(dt);
    },
    // ゲーム内コマンドセンターが、同じ命令を使うための入口（受け取るのは自分のゲームの中の呼び出しだけ。内容は同じ検証を通す）
    exec(msg) { const v = validate({ nr: 'admin', ...msg }, TU.SPEC); if (!v.ok) throw new Error(v.why); return run(v.cmd); },
    state: () => ({ origin, paused, frozen, k: time.k, hitbox: hitbox.on }),
    tune: () => ({ ...tune }),
    dispose() { win.removeEventListener('message', onMessage); stats.dispose(); hitbox.dispose(); },
  };
}
