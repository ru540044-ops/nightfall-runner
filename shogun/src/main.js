// 配線: 素材の読み込み → 状態・描画・指の操作・画面をつなぐ
import * as THREE from 'three';
import { newGame, tick } from './play/game.js';
import { createDemo, tickDemo } from './play/demo.js';
import { order, recruit, nearestFoe } from './play/army.js';
import { decide } from './play/captives.js';
import { sendWorker } from './play/workers.js';
import { place, upgrade } from './world/build.js';
import { CENTER, tileAt, FOREST, ROCK } from './world/map.js';
import { RECRUIT_RICE } from './core/config.js';
import { save, load, clear } from './core/save.js';
import { loadAssets } from './render/assets.js';
import { createStage } from './render/stage.js';
import { takeThumbs } from './render/thumbs.js';
import { bindTouch } from './input/touch.js';
import { createHud } from './ui/hud.js';
import { createCommand } from './ui/command.js';
import { createScreens } from './ui/screens.js';
import { createMinimap } from './ui/minimap.js';
import { createMarkers } from './ui/markers.js';
import { announce } from './ui/news.js';
import * as sound from './audio/sound.js';
import { battleSound } from './audio/battle.js';

const canvas = document.getElementById('view'), root = document.getElementById('ui'), screens = createScreens(root);
const params = new URLSearchParams(location.search), debug = params.has('debug');
window.addEventListener('pointerdown', sound.unlock, { capture: true });
window.addEventListener('keydown', sound.unlock);
screens.loading();
loadAssets().then(start).catch((e) => { console.error(e); screens.failed(() => location.reload()); });

function start(assets) {
  const stage = createStage(canvas, assets), fresh = () => newGame(debug ? 7 : Date.now() % 100000);
  const saved = load();
  let s = createDemo(), started = false, paused = false, tool = null, selected = null, winPending = false, lostDone = false;
  const home = () => (window.innerWidth < window.innerHeight ? 25 : 17);
  const hud = createHud(root, { onPause: () => { paused = !paused; }, onHelp: () => screens.help(() => screens.hide()) });
  const jump = (x, z) => stage.flyTo(x, z);
  const minimap = createMinimap(root, jump), markers = createMarkers(root, stage, jump);
  const bar = createCommand(root, {
    tool: (t) => { tool = t; if (t) selected = null; },
    select: (id, go) => { selected = id; tool = null; const u = go && s.units.find((v) => v.id === id); if (u) stage.flyTo(u.x, u.z); },
    upgrade: () => { if (upgrade(s)) { sound.chime(); stage.effects.burst(CENTER, CENTER, 60); stage.flyTo(CENTER, CENTER, home()); } else hud.say('物資が足りない'); },
    recruit: (kind) => { const u = recruit(s, kind); if (u) { sound.drum(1); hud.say('兵が集まった'); } else hud.say('物資が足りないか、部隊がいっぱい（兵舎を建てると増える）'); },
    command: (o) => { if (selected && order(s, selected, o)) { sound.drum(o.cmd === 'charge' ? 2 : 1); if (o.cmd === 'charge') sound.cry(); selected = null; } },
    all: (cmd) => {
      if (!s.units.length) return hud.say('部隊がいない。「兵」で雇う');
      s.units.forEach((u, i) => order(s, u.id, cmd === 'back' ? { cmd: 'move', x: CENTER - 3 + (i % 4) * 2, z: CENTER + 3 + Math.floor(i / 4) * 1.6 } : { cmd }));
      selected = null; sound.drum(cmd === 'charge' ? 3 : 1); if (cmd === 'charge') sound.cry();
    },
  }, takeThumbs(stage));

  function onTap({ x, z }) {
    if (!started || screens.kind) return;
    const cx = Math.round(x), cz = Math.round(z);
    if (tool) { if (place(s, tool, cx, cz)) { sound.tap(); stage.effects.burst(cx, cz, 7); } else hud.say('そこには建てられないか、物資が足りない'); return; }
    const own = s.units.filter((u) => Math.hypot(u.x - x, u.z - z) < 1.3).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (own && own.id !== selected) { selected = own.id; sound.tap(); return; }
    if (selected) {
      const camp = s.camp && Math.hypot(s.camp.x - x, s.camp.z - z) < 2.2, foe = nearestFoe(s, x, z, 1.6);
      order(s, selected, camp ? { cmd: 'charge', goal: 'camp' } : foe ? { cmd: 'charge' } : { cmd: 'move', x, z });
      selected = null; sound.drum(1);
      return;
    }
    const t = tileAt(s, cx, cz);
    if (t !== FOREST && t !== ROCK) return;
    if (sendWorker(s, cx, cz)) { sound.tap(); hud.say(t === FOREST ? '村人が木を切りに行く' : '村人が石を切り出しに行く'); } else hud.say('手の空いた村人がいない');
  }
  bindTouch(canvas, stage, onTap);

  /** 始まり: 敵の陣を見せてから、城へもどる */
  function opening() {
    if (!s.camp) return;
    Object.assign(stage.view, { x: s.camp.x, z: s.camp.z, dist: 13 });
    hud.say('敵の陣がある。まもなく攻めて来る！', 'big');
    setTimeout(() => stage.flyTo(CENTER, CENTER + 0.6, home()), 2600);
  }
  function begin(isNew) {
    if (isNew) clear();
    s = (!isNew && saved) || fresh();
    started = true; paused = false; tool = null; selected = null; winPending = false; lostDone = false;
    Object.assign(stage.view, { yaw: 0 }); bar.reset(); screens.hide();
    if (isNew) screens.help(() => { screens.hide(); opening(); }); else stage.flyTo(CENTER, CENTER + 0.6, home());
  }
  screens.title(!!saved, () => begin(true), () => begin(false));
  Object.assign(stage.view, { x: CENTER + 1, z: CENTER + 1.5, dist: window.innerWidth < window.innerHeight ? 27 : 19, yaw: 0.35 });

  function askCaptive() {
    const c = s.captives[0];
    screens.captive(c, s.res.rice >= RECRUIT_RICE, (choice) => {
      if (!decide(s, choice)) return;
      save(s);
      if (choice === 'seppuku') { sound.sad(); screens.scene('切腹', [`${c.name} は白装束で座し、静かに辞世の句を詠んだ。`, 'その潔さに、味方の士気は大きく上がった。'], () => screens.hide()); } else { sound.chime(); screens.hide(); hud.say(`${c.name} が家臣に加わった`, 'win'); }
    });
  }
  function events() {
    for (const e of s.events.splice(0)) {
      if (e.type === 'win') winPending = true;
      if (e.type === 'broken') stage.effects.burst(e.x, e.z, 30);
      if (e.type === 'campfall') stage.effects.burst(e.x, e.z, 70);
      announce(e, hud, sound);
    }
    if (s.over && !lostDone) { lostDone = true; clear(); sound.sad(); stage.effects.burst(CENTER, CENTER, 90); setTimeout(() => screens.lost(() => begin(true)), 1800); return; }
    if (!screens.kind && !s.over && s.captives.length) askCaptive();
    else if (!screens.kind && winPending) { winPending = false; sound.horn(); screens.win(() => screens.hide()); }
  }

  const timer = new THREE.Timer();
  let since = 0;
  const frame = (now) => {
    timer.update(now);
    const real = timer.getDelta(), dt = Math.min(real, 1 / 20), run = started && !paused && !screens.kind && !document.hidden;
    if (!started && !document.hidden) tickDemo(s, dt);
    if (run) { tick(s, dt); if ((since += dt) > 5) { since = 0; if (!s.over) save(s); } }
    if (started) events(); else stage.view.yaw += dt * 0.03;
    if (selected && !s.units.some((u) => u.id === selected)) selected = null;
    hud.update(s, paused); bar.update(s, tool, selected); minimap(s, stage.view, real); markers(s, real); battleSound(s, stage.view, run, real);
    stage.draw(s, !started || (run && !s.captives.length) ? dt : 0, dt, selected, tool);
 
  };
  stage.renderer.setAnimationLoop(frame);
  const keep = () => { if (started && !s.over) save(s); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  window.addEventListener('pagehide', keep);
  if (debug) window.__sg = { get s() { return s; }, set s(v) { s = v; }, stage, tick, frame };
}
