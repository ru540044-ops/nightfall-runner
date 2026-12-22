// 新しい乗り物 3 台の本体（ゲームとの配線）: 買う・中に入る・出る・広げる・寝る。形は ride-view.js、部屋は ride-cabin.js、数字は ride-table.js。
// 元のゲームの乗り物の仕組み（運転・呼ぶ・降りる・保存）をそのまま使う。持っているかどうかは、元と同じ保存（nr-save の rides）に入る。
import { TABLE, INFO, isNew, keyOf, gap, fit, widthOf, actions, kmh } from './ride-table.js';
import { createRideView } from './ride-view.js';
import { createRideUi } from './ride-ui.js';

export function createRides({ G, X, cabin, doc, home = () => null, life = () => null, phone = () => null, coat = null }) {
  const view = createRideView({ X, coat }), rides = () => X.rides(), P = () => G.player.p, toast = (m) => { try { G.toast(m); } catch { /* 無視 */ } }, bad = (msg) => { toast(msg); return { ok: false, msg }; };
  let back = null, fade = null, acc = 0, rackKey = '', target = null; const open = new Map();   // open: 車 → { t: 0〜1, to: 0 か 1 }
  const land = G.land, safe0 = land && land.safe; if (typeof safe0 === 'function') land.safe = function (t, ...rest) { return safe0.call(this, t, ...rest) || cabin.has(t); };
  const black = (ms = 350) => { if (!fade) { fade = doc.createElement('div'); fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:95;transition:opacity .3s'; doc.body.append(fade); } fade.style.opacity = '1'; setTimeout(() => { fade.style.opacity = '0'; }, ms); };
  const put = (p, yaw) => { const q = G.player; q.p.set(p.x, p.y, p.z); if (q.v && q.v.set) q.v.set(0, 0, 0); q.peak = p.y; q.fallDamage = 0; if (yaw !== undefined) { q.yaw = yaw; q.pitch = 0; } };
  const stopped = (v) => Math.abs(v.speed) < 0.4 && Math.abs(v.vy || 0) < 0.3;   // 空では止まれないので、これで「地面か屋上に停まっている」になる
  /** いま相手にする車: 運転中の車か、いちばん近くに停まっている車（3.2 m 以内） */
  function pick() { const d = rides().driving; if (d) return isNew(d.type) ? d : null; let best = null, m = 3.2; for (const v of rides().garage.values()) if (isNew(v.type) && Math.abs(P().y - v.p.y) < 2.5) { const g = gap(v, P().x, P().z); if (g < m) { m = g; best = v; } } return best; }
  const slot = (v) => { let o = open.get(v); if (!o) open.set(v, (o = { t: 0, to: 0, fit: [0, 0] })); return o; };

  const api = {
    view, cabin, has: (type) => view.has(type), build: (type, rider) => view.build(type, rider), get inside() { return cabin.inside; }, openOf: (v) => (open.get(v) || { t: 0 }).t,
    owned: (type) => rides().data().includes(keyOf(type)), info: () => Object.keys(TABLE).map((t) => ({ type: t, name: TABLE[t].names[1], kmh: kmh(t), yen: INFO[t].yen, text: INFO[t].text, owned: api.owned(t) })),
    /** yen で買う。free = 命令（階級のある人）から。買ったらすぐ近くへ呼ぶ。狭くて出せない時も、持ち物にはなる */
    buy(type, { free = false } = {}) {
      if (!isNew(type)) return { ok: false, msg: 'その乗り物はありません' }; if (X.deepOn()) return { ok: false, msg: '地下では呼べません' }; const h = home(), had = api.owned(type), n = TABLE[type].names[1];
      if (!had) { if (!free && !(h && h.yen.spend(INFO[type].yen))) return { ok: false, msg: `yen が足りません（${INFO[type].yen.toLocaleString('ja-JP')} 円）` }; rides().load([keyOf(type)]); } else if (!free) return { ok: false, msg: 'もう持っています' };
      const out = !cabin.inside && !rides().driving && rides().call(type, 'std'); return { ok: true, msg: `${n}${had ? 'を' : 'を手に入れた。'}${out ? '近くへ呼びました' : '広い道で「呼ぶ」を押してください'}` };
    },
    enter(v = pick()) {
      if (cabin.inside || !v || INFO[v.type].bed !== 'room') return { ok: false, msg: '入れる乗り物が近くにありません' }; if (!stopped(v)) return bad('停まってから入ってください'); if (X.deepOn()) return { ok: false, msg: '地下では使えません' };
      if (rides().driving && !rides().leave()) return { ok: false, msg: '降りられません' }; back = { x: P().x, y: P().y, z: P().z, yaw: G.player.yaw }; const s = cabin.enter(v.type, v); put(s, s.yaw); rackKey = ''; black(); toast(v.type === 'jet' ? '客室に入った（感染が止まる）' : '要塞の中に入った（感染が止まる）'); return { ok: true };
    },
    /** 外へ出る。drive = そのまま運転席へ */
    exit({ drive = false } = {}) { const c = cabin.inside; if (!c) return { ok: false, msg: '中にいません' }; cabin.leave(); put(back || c.v.p, back ? back.yaw : c.v.yaw); back = null; black(); if (drive) rides().enter(c.v); return { ok: true }; },
    /** 広げる・たたむ（移動要塞だけ） */
    toggle(v = pick()) {
      if (!v || !INFO[v.type].slides) return { ok: false, msg: '広げられる乗り物が近くにありません' }; const o = slot(v); if (o.to) { o.to = 0; return { ok: true, open: false }; } if (!stopped(v)) return bad('停まってから広げてください');
      const f = fit(v, X.solids() || []), w = widthOf(f);
      if (w < 5) return bad('ここは狭いので、外側は広がりません（中の部屋は 18 m のままです）'); o.fit = f; o.to = 1; toast(w > 17.5 ? 'いっぱいに広がる…（幅 18 m）' : `広げられる分だけ広がる…（幅 ${Math.round(w)} m。中の部屋は 18 m）`); return { ok: true, open: true, width: w };
    },
    /** 車中泊。夕方〜夜だけ。追われている間は寝られない */
    sleep() {
      const c = cabin.inside, v = c ? c.v : pick(), l = life(); if (!v || !l) return { ok: false, msg: '寝られる乗り物が近くにありません' }; if (!c && INFO[v.type].bed !== 'seat') return { ok: false, msg: '中に入って、ベッドで寝てください' };
      if (!c && !stopped(v)) return bad('停まってから寝てください'); if (G.chased) return bad('追われている間は寝られません'); const r = l.sleep({ free: true }); if (!r.ok) toast(r.msg); return r;
    },
    act(id) { if (id === 'in') return api.enter(); if (id === 'open') return api.toggle(target || undefined); if (id === 'seat' || id === 'sleep') return api.sleep(); if (id === 'out') return api.exit(); if (id === 'drive') return api.exit({ drive: true }); if (id === 'rack') { const p = phone(); if (p && p.openGarage) p.openGarage(); return { ok: true }; } return { ok: false }; },
    buttons() {
      const c = cabin.inside; if (c) { const n = cabin.near(P()), out = []; if (n.bed) out.push(['sleep', '😴 寝る']); if (n.rack) out.push(['rack', '🔫 武器の棚']); if (n.drive) out.push(['drive', c.type === 'jet' ? '✈ 操縦席へ' : '🚚 運転席へ']); out.push(['out', '🚪 外に出る']); return out; }
      const v = (target = pick()); if (!v) return []; const h = home(); return actions({ type: v.type, stopped: stopped(v), deep: X.deepOn(), atHome: !!(h && h.atHome()), open: slot(v).to });
    },
    tick(dt) {
      for (const [v, o] of open) {   // 広がる部屋の動き。走り出したら自動でたたむ（たたむまで進まない）
        if (o.to && Math.abs(v.speed) > 0.6) o.to = 0; if (o.t > 0.25 && !o.to) v.speed = 0; if (o.t === o.to) continue; o.t = o.to ? Math.min(1, o.t + dt / 1.8) : Math.max(0, o.t - dt / 1.1); const e = o.t * o.t * (3 - 2 * o.t); for (const s of v.model.slides) { s.g.visible = o.t > 0.02 && s.step < o.fit[s.side < 0 ? 0 : 1]; s.g.position.x = s.x0 + (s.x1 - s.x0) * e; }
      }
      for (const v of rides().garage.values()) if (v.type === 'jet') for (const s of v.model.slides) s.g.visible = v !== rides().driving;   // 停めている間は階段を出す
      if (cabin.inside) { if (!cabin.has(P(), 1.5) || G.hp <= 0) { cabin.leave(); back = null; } else { let day = 1; try { day = X.ls(); } catch { /* 無視 */ } cabin.tick(day, performance.now() / 1000); const h = home(), L = h ? h.store.weapons : [], key = L.map((w) => w.type + w.grade).join() + (doc.defaultView.__nrWeap ? doc.defaultView.__nrWeap.stat.waiting : 0); if (key !== rackKey) { rackKey = key; cabin.arrange(L); } } }
      acc += dt; if (acc < 0.15) return; acc = 0; const p = phone(); ui.show(p && p.open ? [] : api.buttons(), !rides().driving);
    },
    dispose() { cabin.dispose(); ui.dispose(); if (fade) fade.remove(); },
  };
  const ui = createRideUi({ doc, onAct: (id) => api.act(id) });
  return api;
}
