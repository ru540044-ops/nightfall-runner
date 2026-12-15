import { Scene } from 'three';
import './styles/index.css';
import { createRenderer } from './core/renderer.js';
import { startLoop } from './core/loop.js';
import { game } from './core/state.js';
import { bus } from './core/events.js';
import { buildWorld } from './world/build-world.js';
import { createAtmosphere } from './world/atmosphere.js';
import { createSafezones } from './world/safezones.js';
import { createPickups } from './world/pickups.js';
import { createPlayerController } from './player/controller.js';
import { heal } from './player/health.js';
import { createSpawner } from './enemies/spawner.js';
import { createDayNight } from './systems/daynight.js';
import { createBiomarker } from './systems/biomarker.js';
import { createChase } from './systems/chase.js';
import { bindRadio } from './systems/radio-script.js';
import { BATTERY, CHASE } from './config/systems.js';
import { input } from './input/input-state.js';
import { initStick } from './input/touch-stick.js';
import { initLook } from './input/look-drag.js';
import { initButtons } from './input/touch-buttons.js';
import { initKeyboardMouse } from './input/keyboard-mouse.js';
import { bindSfx } from './audio/sfx.js';
import { setAmbience } from './audio/synth.js';
import { createHud } from './ui/hud.js';
import { createComms } from './ui/comms.js';
import { createDebugPanel } from './ui/debug-panel.js';
import { createScreens } from './ui/screens.js';

// 起動と配線のみ。ロジックは各モジュールに置く
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('no-touch', !touch);
const canvas = document.getElementById('game');
const scene = new Scene();
const gfx = createRenderer(canvas);
const world = buildWorld(scene);
const atmosphere = createAtmosphere(scene);
const zones = createSafezones(scene);
const pickups = createPickups(scene);
scene.add(gfx.camera);

const spawner = createSpawner(scene);
const player = createPlayerController(gfx.camera, world.collision, () => spawner.alive());
const dayNight = createDayNight(), bio = createBiomarker(), chase = createChase();
const hud = createHud(), comms = createComms(), debug = createDebugPanel();
bindSfx(); bindRadio((t, k) => comms.show(t, k)); createScreens(touch);
initStick(document.getElementById('stick')); initLook(document.getElementById('look'));
initButtons(document.getElementById('actions')); initKeyboardMouse(canvas);

const p = player.p;
// 敵 AI に渡す共有コンテキスト
const ctx = {
  player: p, eye: [0, 0, 0], collision: world.collision, safezones: zones,
  night: false, inSafe: false, chaseActive: false, chaseLevel: 0, despawnDelay: CHASE.despawnDelay,
  hitPlayer: (d, x, z) => player.takeHit(d, x, z),
};
const refreshCtx = () => {
  ctx.eye = player.eyePos; ctx.night = game.phase === 'night'; ctx.inSafe = game.inSafe;
  ctx.chaseActive = game.chase > 0; ctx.chaseLevel = game.chase;
};
refreshCtx(); spawner.init(ctx);
bus.on('pickup', () => { heal(BATTERY.heal); game.bio = Math.min(game.maxBio, game.bio + BATTERY.bio); });

let wasSafe = false;
function update(dt) {
  if (game.status === 'playing') {
    dayNight.update(dt);
    player.update(dt);
    const safe = zones.contains(p.x, p.z, p.y, 0);
    if (safe !== wasSafe) { wasSafe = safe; bus.emit(safe ? 'safe:enter' : 'safe:exit'); }
    game.inSafe = safe;
    bio.update(dt); chase.update(dt);
    refreshCtx(); spawner.update(dt, ctx);
    pickups.update(game.time, p);
  }
  atmosphere.update(game.nightFactor); world.setWindowGlow(game.nightFactor);
  zones.update(p.x, p.y, p.z, game.nightFactor); setAmbience(game.nightFactor);
  hud.update(dt); debug.update(dt, { pr: gfx.pixelRatio }); gfx.adapt(dt);
  gfx.renderer.render(scene, gfx.camera);
}
startLoop(gfx.renderer, update);
// 検証用フック（?debug 付き or dev のみ）
if (import.meta.env.DEV || location.search.includes('debug')) window.__nr = { input, game, p, spawner, world, bus, gfx, player };
