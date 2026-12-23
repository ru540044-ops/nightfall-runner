// 借金取りとゲームの配線: 街の敵の枠を N 人ぶん借りて、黒い服の人として描く。近づくと話し、断ると戦う。なぐられると手持ちの yen を取られ、その分だけ借金が減る。
import { LINES, REPO, TUNE, createTimer, farAgent, lineOf, spotNear } from './debt-core.js';
import { createPanel } from './phone-ui.js';
import { fmt } from './yen-core.js';

const WEAR = { top: 0x0b0b0e, bot: 0x0a0a0c }, KINDS = ['suit', 'suit'];
export function createDebt({ G, X, bank, home, doc, scaler = () => null, busy = () => false, random = Math.random }) {
  const timer = createTimer(); let phase = 'none', crew = [], looks = [], count = 0, lost = 0, text = '', now = 0;
  const say = (m) => { try { G.toast(m); } catch { /* 無視 */ } }, P = () => G.player.p, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const panel = createPanel({ doc, label: '借金取り', onTab: () => {}, onAct: (id) => answer(id), onClose: () => answer('no') }); G.onPause(() => panel.isOpen);
  const can = () => X.active() && !X.deepOn() && !G.driving && G.hp > 0 && !X.safe() && !home.atHome() && !busy();
  const mine = (a) => a && a.type === REPO, live = () => crew.filter((a) => mine(a) && !a.dead), mul = () => { const s = scaler(); return s ? s.hpMul() : 1; };

  /** 借りた枠を、元の敵に戻して帰す */
  function giveBack(a) { if (!mine(a)) return; const Ne = X.ne(); a.type = a.was && a.was !== REPO ? a.was : 'walker'; a.hunt = a.night = false; a.full = Ne[a.type].hp; a.__nrMul = mul(); if (a.dead) return; a.hp = a.full; a.p.copy(a.home); a.dead = a.gone = true; a.rest = 0; }
  const spot = () => spotNear(P(), { solids: X.solids(), solid: (x, y, z) => X.solid(x, y, z), safe: (x, y, z) => X.safeAt({ x, y, z }), rand: random });
  function come(n) {
    const Ne = X.ne(), at = spot(); if (!at || !Ne[REPO]) return false; crew = []; looks = [];
    for (let i = 0; i < n; i++) {
      const a = farAgent(X.agents(), P()); if (!a) break; let x = at.x, z = at.z; for (let k = 0; k < 12 && i; k++) { const w = random() * 6.283, tx = at.x + Math.cos(w) * (1.2 + k * 0.15), tz = at.z + Math.sin(w) * (1.2 + k * 0.15); if (!X.solid(tx, at.y, tz)) { x = tx; z = tz; break; } }
      a.was = a.type; a.type = REPO; a.night = a.hunt = true; a.dead = a.gone = a.boss = false; a.lost = null; a.full = a.hp = Ne[REPO].hp; a.__nrMul = mul(); a.stun = a.rage = a.lift = a.leap = a.rest = 0; a.burn = null; if (a.kick && a.kick.setScalar) a.kick.setScalar(0); a.p.set(x, at.y, z); crew.push(a);
      looks.push({ a, st: 'live', age: 0, y: at.y, E: { x, z, yaw: 0, moving: true, phase: i * 2, seed: 11 + i * 5, role: 'resident', name: '借金取り', kind: KINDS[i % 2], wear: WEAR, scale: 1.02 + (i % 3) * 0.02, fall: 0 } });
    }
    if (!crew.length) return false; count = crew.length; lost = 0; phase = 'come'; G.announce('借金取りが来た', `借金 ${fmt(bank.debt)} を取り立てに来る`); G.sound(120, 70, 0.9, 0.2); return true;
  }
  /** 帰る: 枠は返し、姿だけ少しの間、歩いて離れる */
  function away(retry) { for (const l of looks) if (l.st === 'live') { l.st = 'bye'; l.age = 0; l.dir = Math.atan2(l.E.x - P().x, l.E.z - P().z); } for (const a of crew) giveBack(a); crew = []; phase = 'none'; if (retry) timer.retry(); else timer.reset(); }
  function paint() {
    const wait = bank.canWait, have = Math.min(bank.debt, home.yen.balance + bank.balance);
    panel.render({ title: '🕴 借金取り', chip: `借金 ${fmt(bank.debt)}`, blocks: [{ t: 'p', text: `「${text}」`, lead: 1 }, { t: 'kv', k: '手持ちの yen', v: fmt(home.yen.balance) }, { t: 'kv', k: '銀行の預金', v: fmt(bank.balance) },
      { t: 'btn', id: 'pay', label: have >= bank.debt ? `${fmt(have)} を返す` : `あるだけ返す（${fmt(have)}）`, sub: have >= bank.debt ? '借金はなくなり、もう来ません' : '足りない分は残ります。今日は帰ります', off: have < 1 },
      { t: 'btn', id: 'wait', label: '1 日だけ待ってもらう', sub: wait ? '1 回の借金につき 1 度だけ' : 'もう使いました', off: !wait }, { t: 'btn', id: 'no', label: '断る（戦う）', sub: 'なぐられると、手持ちの yen を取られます。取られた分だけ、借金は減ります' }] });
  }
  function answer(id) {
    if (phase !== 'talk') return; let end = '';
    if (id === 'pay') { const got = bank.repay('all'); if (!got) { text = LINES.none; paint(); return; } end = bank.debt ? LINES.part : LINES.paid; if (bank.debt) bank.leave(); } else if (id === 'wait') { if (!bank.wait()) { text = LINES.noWait; paint(); return; } end = LINES.wait; }
    panel.close(); if (end) { say(`借金取り「${end}」`); away(false); } else { phase = 'fight'; say(`借金取り「${LINES.no}」`); for (const a of live()) a.stun = 0.5; }
  }
  G.onReset(() => { if (phase !== 'none') { panel.close(); bank.leave(); away(false); } looks = []; });
  const api = {
    get phase() { return phase; }, get crew() { return live(); }, get looks() { return looks; }, get left() { return timer.left; },
    /** ゾンビの体で描かない敵を除く */
    rest(list) { return phase === 'none' && !list.some(mine) ? list : list.filter((a) => !mine(a)); },
    /** なぐられた: 手持ちの yen を取られる */
    hit() { if (phase !== 'fight') return; const v = bank.seize(); if (v) say(`${fmt(v)} を取られた（借金 ${fmt(bank.debt)}）`); if (!bank.debt) { say(`借金取り「${LINES.paid}」`); away(false); } },
    /** 倒した: 気を失って倒れる（体は少しして消える） */
    down(a) { const l = looks.find((q) => q.a === a); if (l) { l.st = 'down'; l.age = 0; } },
    hud() { return phase === 'fight' ? `借金取り　残り ${live().length} 人` : phase === 'come' ? '借金取りが近づいてくる' : ''; },
    call() { if (!bank.debt) bank.owe(10000); if (phase !== 'none') throw new Error('もう来ています'); if (!can()) throw new Error('安全な所・家・地下・乗り物では来ません'); if (!come(Math.max(3, bank.crew()))) throw new Error('近くに立てる場所がありません'); return `借金取りが ${count} 人来た`; },
    tick(dt) {
      now += dt; const p = P(), ok = can();
      if (phase === 'none') { if (timer.step(dt, bank.crew(), ok) && X.agents() && X.ne() && !come(bank.crew())) timer.reset(4); }
      else if (phase !== 'talk') {
        const l = live(); if (!l.length && crew.every((a) => a.dead || !mine(a))) { const won = looks.some((q) => q.st === 'down'); if (won) { bank.beaten(); G.announce('追い払った！', '借金は残っている。明日は、もっと大勢で来る'); } away(!won); }
        else {
          let near = 1e9; for (const a of l) near = Math.min(near, Math.hypot(flat(a.p, p), (a.p.y - p.y) * 0.7)); lost = ok && near < TUNE.far ? 0 : lost + dt;
          if (lost > TUNE.lose) { say('借金取りは引き上げた。また来るだろう'); away(true); } else if (phase === 'come' && ok && near < TUNE.talk) { phase = 'talk'; text = lineOf(count, random); paint(); panel.open(); } else if (phase === 'come' && l.some((a) => a.hp < a.full - 0.01)) { phase = 'fight'; say(`借金取り「${LINES.no}」`); }
        }
      }
      draw(dt, p);
    },
    dispose() { panel.dispose(); },
  };
  function draw(dt, p) {
    if (X.deepOn()) return; for (const a of X.agents() || []) if (mine(a) && !a.dead && !looks.some((l) => l.a === a && l.st === 'live')) looks.push({ a, st: 'live', age: 0, y: a.p.y, E: { x: a.p.x, z: a.p.z, yaw: 0, moving: true, phase: 0, seed: 31, role: 'resident', name: '借金取り', kind: KINDS[0], wear: WEAR, scale: 1.03, fall: 0 } });
    if (!looks.length) return; const V = doc.defaultView.__nrPeople;
    for (const l of looks) {
      const E = l.E; l.age += dt;
      if (l.st === 'live') { if (!mine(l.a) || l.a.dead) { l.st = 'down'; l.age = 0; continue; } const mx = l.a.p.x - E.x, mz = l.a.p.z - E.z, v = Math.hypot(mx, mz) / Math.max(dt, 1e-3); E.moving = v > 0.4; if (v < 30) E.phase += Math.hypot(mx, mz) * 2.6; E.x = l.a.p.x; E.z = l.a.p.z; l.y = l.a.p.y; E.yaw = Math.atan2(p.x - E.x, p.z - E.z); }
      else if (l.st === 'bye') { E.yaw = l.dir; E.moving = true; E.x += Math.sin(l.dir) * 2.2 * dt; E.z += Math.cos(l.dir) * 2.2 * dt; E.phase += 5.7 * dt; } else { E.moving = false; E.fall = Math.min(1, E.fall + dt * 3.2); }
      if (V && V.ready) V.town([E], l.y, p, l.st === 'live' && phase === 'fight' && Math.hypot(E.x - p.x, E.z - p.z) < 2.6 && Math.sin(now * 9 + E.seed) > 0 ? E : null);
    }
    looks = looks.filter((l) => l.st === 'live' || l.age < TUNE.bye);
  }
  return api;
}
