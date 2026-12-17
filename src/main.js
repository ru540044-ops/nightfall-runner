import { Scene } from 'three';
import './styles/index.css';
import { createRenderer } from './core/renderer.js';
import { TIERS } from './gfx/quality.js';
import { startLoop } from './core/loop.js';
import { game } from './core/state.js';
import { bus } from './core/events.js';
import { buildWorld } from './world/build-world.js';
import { createAtmosphere } from './world/atmosphere.js';
import { createWeather } from './gfx/weather/weather.js';
import { createPhotoApply } from './gfx/photo-apply.js';
import { createSafezones } from './world/safezones.js';
import { createPickups } from './world/pickups.js';
import { createInteractables } from './world/interactables.js';
import { locate } from './world/story-layout.js';
import { createPlayerController } from './player/controller.js';
import { heal } from './player/health.js';
import { createSpawner } from './enemies/spawner.js';
import { createDayNight } from './systems/daynight.js';
import { createBiomarker } from './systems/biomarker.js';
import { createChase } from './systems/chase.js';
import { createRadio } from './systems/radio-script.js';
import { createInteract } from './systems/interact.js';
import { createStoryBridge } from './systems/story-bridge.js';
import { BATTERY, CHASE } from './config/systems.js';
import { input } from './input/input-state.js';
import { initStick } from './input/touch-stick.js';
import { initLook } from './input/look-drag.js';
import { initButtons } from './input/touch-buttons.js';
import { initKeyboardMouse } from './input/keyboard-mouse.js';
import { bindSfx } from './audio/sfx.js';
import { createAmbience } from './audio/ambient.js';
import { createHud } from './ui/hud.js';
import { createComms } from './ui/comms.js';
import { createDebugPanel } from './ui/debug-panel.js';
import { createScreens } from './ui/screens.js';
import { createStoryHud } from './ui/quest-tracker.js';
import { createStoryToasts } from './ui/story-toasts.js';
import { createJournal } from './ui/journal.js';
import { createChoiceDialog } from './ui/choice-dialog.js';
import { diff } from './core/settings.js';
import { createTutorial } from './ui/tutorial.js';
import { createSettingsScreen } from './ui/settings-screen.js';
import { createEncounterHud } from './ui/encounter-hud.js';
import { createEscort } from './systems/escort.js';
import { bindEncounters } from './enemies/encounters.js';

// 起動と配線のみ。ロジックは各モジュールに置く
const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
document.body.classList.toggle('no-touch', !touch); document.body.classList.toggle('touch', touch);
const storyOn = !location.search.includes('nostory'); // ?nostory = 従来のサンドボックス
const canvas = document.getElementById('game');
const scene = new Scene();
const gfx = createRenderer(canvas);
const world = buildWorld(scene, TIERS[gfx.tier]);
const atmosphere = createAtmosphere(scene);
const weather = createWeather(scene, gfx, world);
createPhotoApply({ world, dome: atmosphere.dome, bus, getTier: () => gfx.tier });
const zones = createSafezones(scene);
const pickups = createPickups(scene);
scene.add(gfx.camera);
let story = null; // ストーリー有効時のみ

const spawner = createSpawner(scene);
const player = createPlayerController(gfx.camera, world.collision, () => spawner.alive());
const dayNight = createDayNight(), bio = createBiomarker(), chase = createChase();
const hud = createHud(), comms = createComms(), debug = createDebugPanel();
const interactables = storyOn ? createInteractables(scene, { isUsed: (id) => !!story?.engine.isUsed(id), logFound: (l) => !!story?.engine.state.logs[l] }) : null;
const interact = interactables ? createInteract(interactables) : null;
const escort = storyOn ? createEscort({ scene, collision: world.collision, player, spawner }) : null;
if (storyOn) { bindEncounters(spawner); createEncounterHud(); }
story = storyOn ? createStoryBridge({ player, zones, pickups, interactables, escort }) : null;
const radio = createRadio((t, who) => comms.show(t, who), () => ({ chapter: story?.engine.state.chapter, faction: story?.engine.state.flags.faction }));
const ambience = createAmbience();
bindSfx(); createScreens(touch, { canContinue: !!story && story.canContinue() });
const storyHud = story ? createStoryHud({ engine: story.engine, camera: gfx.camera, locate }) : null;
if (story) { createStoryToasts(); createJournal(story.engine); createChoiceDialog(story.engine); }
if (!story) document.getElementById('btn-journal').hidden = true;
createSettingsScreen(); const tutorial = createTutorial(touch);
initStick(document.getElementById('stick')); initLook(document.getElementById('look'));
initButtons(document.getElementById('actions')); initKeyboardMouse(canvas);

const p = player.p;
// 敵 AI に渡す共有コンテキスト
const ctx = {
  player: p, eye: [0, 0, 0], collision: world.collision, safezones: zones,
  night: false, inSafe: false, chaseActive: false, chaseLevel: 0, despawnDelay: CHASE.despawnDelay,
  hitPlayer: (d, x, z) => player.takeHit(d * diff().dmg, x, z),
};
const refreshCtx = () => {
  ctx.eye = player.eyePos; ctx.night = game.phase === 'night'; ctx.inSafe = game.inSafe;
  ctx.mods = game.mods; ctx.chaseActive = game.chase > 0 || (ctx.night && game.mods.nightHunters > 0); ctx.chaseLevel = game.chase;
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
    interact?.update(p); escort?.update(dt); story?.update(dt); tutorial.update(dt);
  }
  atmosphere.update(game.nightFactor); gfx.setNight(game.nightFactor); world.setWindowGlow(game.nightFactor); weather.update(dt, game.nightFactor);
  zones.update(p.x, p.y, p.z, game.nightFactor); ambience.update(dt);
  hud.update(dt); storyHud?.update(dt, innerWidth, innerHeight); debug.update(dt, { pr: gfx.pixelRatio }); gfx.adapt(dt);
  gfx.render(dt);
}
gfx.attach(scene);
startLoop(gfx.renderer, update);
// 検証用フック（?debug 付き or dev のみ）
const dbgOn = import.meta.env.DEV || location.search.includes('debug'); document.body.classList.toggle('dbg', dbgOn);
if (dbgOn) window.__nr = { weather, input, game, p, spawner, world, bus, gfx, player, story, interactables, radio, escort };
