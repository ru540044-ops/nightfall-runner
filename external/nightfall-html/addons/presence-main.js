// オンライン表示: 2 秒ごとに自分の位置を送り、近くの人を人型＋名札で出す。定型文のあいさつだけ送れる。見えるだけ（勝敗・報酬には使わない）
import { PHRASES, smooth, visibleOthers, labelText, colorOf, nextDelay, bodyOf, stride } from './presence-core.js';
import { createOutfit } from './outfit-view.js';
import { CROWD } from './outfit-core.js';

export function createPresence({ G, X, getOnline, doc, win, enabled = () => true, onResult = () => {}, people = null }) {
  const others = new Map(); let lastList = []; let busy = false, nextAt = 0, fails = 0, pendingSay = null, k = null, scene = null, outfit = null, clock = 0, crowd = null;
  const css = doc.createElement('style');
  css.textContent = `#nrSayBtn{position:fixed;left:calc(50% + 46px);bottom:calc(env(safe-area-inset-bottom,0px) + 4px);min-width:44px;min-height:44px;border:1px solid #5fe8ff88;border-radius:6px;background:#0b1118cc;color:#cfefff;font:700 16px system-ui,sans-serif;z-index:60;touch-action:manipulation}
#nrSay{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 54px);display:none;gap:6px;flex-wrap:wrap;justify-content:center;max-width:92vw;z-index:61}#nrSay.on{display:flex}
#nrSay button{min-height:44px;padding:0 12px;border:1px solid #5fe8ff88;border-radius:6px;background:#0b1118ee;color:#e6f3ff;font:600 13px system-ui,sans-serif;touch-action:manipulation}body.driving #nrSayBtn,body.building #nrSayBtn{display:none}`;
  const btn = doc.createElement('button'); btn.id = 'nrSayBtn'; btn.type = 'button'; btn.textContent = '💬'; btn.setAttribute('aria-label', '定型文であいさつ'); btn.hidden = true;
  const menu = doc.createElement('div'); menu.id = 'nrSay';
  menu.innerHTML = PHRASES.map((p, i) => `<button type="button" data-i="${i}">${p}</button>`).join('');
  doc.head.append(css); doc.body.append(btn, menu);
  const stop = (e) => e.stopPropagation(); for (const el of [btn, menu]) for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown']) el.addEventListener(ev, stop);
  btn.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('on'); });
  menu.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest && e.target.closest('button[data-i]'); if (b) { pendingSay = Number(b.dataset.i); menu.classList.remove('on'); } });

  function label(o) {
    const c = doc.createElement('canvas'); c.width = 256; c.height = 64; const t = new k.Texture(c); t.colorSpace = 'srgb';
    const m = new k.Mesh(new k.Box(2, 0.5, 0.02), new k.Basic({ map: t, transparent: true, depthWrite: false })); m.userData = { c, t, text: '' }; return m;
  }
  function paint(m, text, say) {
    const key = text + '|' + (say || ''); if (m.userData.text === key) return; m.userData.text = key;
    const g = m.userData.c.getContext('2d'); g.clearRect(0, 0, 256, 64); g.textAlign = 'center'; g.textBaseline = 'middle';
    const back = (t, y, h) => { const w = Math.min(256, g.measureText(t).width + 18); g.fillStyle = '#05080cb0'; g.fillRect(128 - w / 2, y, w, h); };   // 名前の長さに合わせた下地
    g.font = '700 20px system-ui,sans-serif'; back(text, 3, 28); g.fillStyle = '#ffffff'; g.fillText(text, 128, 17, 244);
    if (say) { g.font = '700 22px system-ui,sans-serif'; back(say, 33, 30); g.fillStyle = '#ffe9a8'; g.fillText(say, 128, 47, 244); } m.userData.t.needsUpdate = true;
  }
  // 体は住人と同じ人間の形（people-view.js）。読み込みが終わるまでと ?nopeople の時は、円柱と球の人型
  function make(o) {
    const grp = new k.Group(), mat = new k.Basic({ color: colorOf(o) });
    const body = new k.Mesh(new k.Cyl(0.18, 0.2, 1.1, 10), mat); body.position.y = 0.75; const head = new k.Mesh(new k.Sphere(0.16, 10, 8), mat); head.position.y = 1.6;
    const l = label(o); l.position.y = 2.25; grp.add(body, head, l); scene.add(grp); const e = { grp, body, head, l, mat, cur: null, fit: { tier: null, crowded: null, items: [] } }; return e;
  }
  function apply(list, me) {
    const seen = new Set(); lastList = Array.isArray(list) ? list : [];
    const vis = visibleOthers(list, me), crowded = vis.length > CROWD;
    for (const o of vis) {
      seen.add(o.id); let e = others.get(o.id); if (!e) { e = make(o); others.set(o.id, e); }
      e.target = { x: o.x, y: o.y, z: o.z, yaw: o.yaw }; e.mat.color.setHex(colorOf(o)); e.ride = o.ride; if (people && (!e.E || e.tier !== (o.tier || null))) e.E = { ...bodyOf(o, people.heights), role: 'resident', name: '', phase: e.E ? e.E.phase : 0, moving: false, x: 0, z: 0, yaw: 0 }; e.tier = o.tier || null; if (outfit) outfit.set(e.fit, e.grp, o.tier || null, crowded); paint(e.l, labelText(o), o.say);
    }
    for (const [id, e] of others) if (!seen.has(id)) { e.grp.removeFromParent(); others.delete(id); }
  }
  async function send() {
    const online = getOnline && getOnline(); if (!online || !online.enabled || !online.online.hasCreds()) return;
    const P = G.player.p, body = { x: P.x, y: P.y, z: P.z, yaw: G.player.yaw || 0, ride: !!G.driving, deep: !!X.deepOn() }; if (pendingSay !== null) { body.say = pendingSay; pendingSay = null; }
    const r = await online.online.call('POST', '/api/presence', body);
    if (r && r.ok) { fails = 0; apply(r.others, P); try { onResult(r); } catch { /* 対戦側の不具合で表示を止めない */ } } else { fails++; if (r && r.status === 403) { apply([], P); } }
  }
  return {
    tick(dt) {
      const on = enabled() && getOnline && getOnline() && getOnline().enabled; btn.hidden = !on; if (!on) { if (others.size) apply([], { x: 0, z: 0 }); if (crowd) crowd.hide(); return; }
      if (!k) { k = X.kit(); scene = X.scene(); if (!k || !scene) { k = null; return; } outfit = createOutfit({ k, colorOf }); if (people) crowd = people.make(); }
      const now = win.performance.now(); if (now >= nextAt && !busy) { busy = true; nextAt = now + nextDelay(fails, doc.hidden); send().catch(() => { fails++; }).finally(() => { busy = false; }); }
      const cam = X.camera && X.camera(); clock += dt;
      for (const e of others.values()) {
        if (!e.target) continue; const was = e.cur; e.cur = smooth(e.cur, e.target, dt); e.grp.position.set(e.cur.x, e.cur.y, e.cur.z); e.grp.rotation.y = e.cur.yaw; e.grp.visible = true; e.body.scale.y = e.ride ? 0.6 : 1; if (outfit) outfit.spin(e.fit, clock);
        if (crowd && crowd.ready && e.E) {
          const E = e.E; stride(E, was ? e.cur.x - was.x : 0, was ? e.cur.z - was.z : 0, dt, e.ride); E.x = e.cur.x; E.z = e.cur.z; E.yaw = e.cur.yaw + Math.PI;   // 人型の正面は -z、住人の体の正面は +z
          crowd.town([E], e.cur.y, G.player.p, null); e.body.visible = e.head.visible = !crowd.shows(E);
        }
        if (cam) e.l.lookAt(cam.position);
      }
      if (crowd && crowd.ready) crowd.commit(clock);
    },
    get count() { return others.size; }, get list() { return lastList; }, get others() { return others; }, get crowd() { return crowd; }, say: (i) => { pendingSay = i; },
    dispose() { for (const e of others.values()) e.grp.removeFromParent(); others.clear(); btn.remove(); menu.remove(); css.remove(); },
  };
}
