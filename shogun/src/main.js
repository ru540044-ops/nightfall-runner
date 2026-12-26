// 配線: 状態・描画・指の操作・画面をつなぐ
import * as THREE from 'three';
import { newGame, tick } from './play/game.js';
import { order, recruit, nearestFoe } from './play/army.js';
import { decide } from './play/captives.js';
import { sendWorker } from './play/workers.js';
import { place, upgrade } from './world/build.js';
import { CENTER, tileAt, FOREST, ROCK } from './world/map.js';
import { RECRUIT_RICE } from './core/config.js';
import { save, load, clear } from './core/save.js';
import { createStage } from './render/stage.js';
import { bindTouch } from './input/touch.js';
import { createHud } from './ui/hud.js';
import { createCommand } from './ui/command.js';
import { createScreens } from './ui/screens.js';
import * as sound from './audio/sound.js';
import { announce } from './ui/news.js';

const canvas = document.getElementById('view'), root = document.getElementById('ui');
const stage = createStage(canvas);
let s = load() || newGame(Date.now() % 100000), started = false, paused = false, tool = null, selected = null, winPending = false, lostDone = false;

const screens = createScreens(root);
const hud = createHud(root, {
  onPause: () => { paused = !paused; },
  onHelp: () => screens.help(() => screens.hide()),
});
const bar = createCommand(root, {
  tool: (t) => { tool = t; if (t) selected = null; },
  select: (id) => { selected = id; tool = null; },
  upgrade: () => { if (upgrade(s)) sound.chime(); },
  recruit: (kind) => {
    const u = recruit(s, kind);
    if (u) { sound.drum(1); hud.say('兵が集まった'); } else hud.say(s.buildings.some((b) => b.type === 'barracks') ? '米・金が足りないか、部隊がいっぱい（兵舎を増やす）' : '先に兵舎を建てる');
  },
  command: (cmd) => { const u = s.units.find((v) => v.id === selected); if (u) { order(s, u.id, { cmd }); sound.drum(1); selected = null; } },
  all: (cmd) => {
    if (!s.units.length) return hud.say('部隊がいない。兵舎を建てて兵を雇う');
    s.units.forEach((u, i) => order(s, u.id, cmd === 'back' ? { cmd: 'move', x: CENTER - 3 + (i % 4) * 2, z: CENTER + 3 + Math.floor(i / 4) * 1.5 } : { cmd }));
    selected = null; sound.drum(cmd === 'charge' ? 3 : 1);
  },
});

function onTap({ x, z }) {
  if (!started || screens.kind) return;
  const cx = Math.round(x), cz = Math.round(z);
  if (tool) { if (place(s, tool, cx, cz)) sound.tap(); else hud.say('そこには建てられないか、物資が足りない'); return; }
  const own = s.units.find((u) => Math.hypot(u.x - x, u.z - z) < 1);
  if (own && own.id !== selected) { selected = own.id; sound.tap(); return; }
  if (selected) {
    const foe = nearestFoe(s, x, z, 1.4);
    order(s, selected, foe ? { cmd: 'charge' } : { cmd: 'move', x, z });
    selected = null; sound.tap();
    return;
  }
  const t = tileAt(s, cx, cz);
  if (t !== FOREST && t !== ROCK) return;
  if (sendWorker(s, cx, cz)) { sound.tap(); hud.say(t === FOREST ? '村人が木を切りに行く' : '村人が石を切り出しに行く'); } else hud.say('手の空いた村人がいない');
}
bindTouch(canvas, stage, onTap);
window.addEventListener('pointerdown', sound.unlock, { capture: true });
window.addEventListener('keydown', sound.unlock);

function begin(fresh) {
  if (fresh) { clear(); s = newGame(Date.now() % 100000); }
  started = true; paused = false; tool = null; selected = null; winPending = false; lostDone = false;
  stage.view.x = CENTER; stage.view.z = CENTER + 1; stage.view.dist = window.innerWidth < window.innerHeight ? 36 : 27;
  bar.reset(); screens.hide();
  if (fresh) screens.help(() => screens.hide());
}
screens.title(!!load(), () => begin(true), () => begin(false));

function askCaptive() {
  const c = s.captives[0];
  screens.captive(c, s.res.rice >= RECRUIT_RICE, (choice) => {
    if (!decide(s, choice)) return;
    save(s);
    if (choice === 'seppuku') { sound.sad(); screens.scene('切腹', [`${c.name} は白装束で座し、静かに辞世の句を詠んだ。`, 'その潔さに、味方の士気は大きく上がった。'], () => screens.hide()); } else { sound.chime(); screens.hide(); hud.say(`${c.name} が家臣に加わった`); }
  });
}
function events() {
  for (const e of s.events.splice(0)) {
    if (e.type === 'win') winPending = true;
    announce(e, hud, sound);
  }
  if (s.over && !lostDone) { lostDone = true; clear(); sound.sad(); screens.lost(() => begin(true)); return; }
  if (!screens.kind && s.captives.length) askCaptive();
  else if (!screens.kind && winPending) { winPending = false; sound.horn(); screens.win(() => screens.hide()); }
}

const timer = new THREE.Timer();
let since = 0;
stage.renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 1 / 20);
  if (started && !paused && !screens.kind && !document.hidden) {
    tick(s, dt);
    if ((since += dt) > 5) { since = 0; if (!s.over) save(s); }
  }
  if (started) events();
  if (!s.units.some((u) => u.id === selected)) selected = null;
  hud.update(s, paused);
  bar.update(s, tool, selected);
  stage.draw(s, now / 1000, selected);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && started && !s.over) save(s); });
window.addEventListener('pagehide', () => { if (started && !s.over) save(s); });
if (new URLSearchParams(location.search).has('debug')) window.__sg = { get s() { return s; }, stage };
