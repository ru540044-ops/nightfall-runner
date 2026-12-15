import { bus } from '../core/events.js';
import { game } from '../core/state.js';
import { PLAYER } from '../config/player.js';
import { createStoryEngine } from '../story/engine.js';
import { CHAPTERS } from '../story/chapters.js';
import { SIDE_QUESTS } from '../story/sideQuests.js';
import { LOGS } from '../story/logs.js';
import { RADIO } from '../story/radio.js';
import { createSaveStore } from '../story/save.js';
import { locate } from '../world/story-layout.js';
import { heal } from '../player/health.js';

// ストーリーエンジンとゲーム世界の橋渡し（支援の反映・報酬・スポーン・復元・エンディング）
export function createStoryBridge({ player, zones, pickups, interactables, escort }) {
  const store = createSaveStore();
  const engine = createStoryEngine({ bus, chapters: CHAPTERS, sides: SIDE_QUESTS, logs: LOGS, locate, store, radioHas: (k) => !!RADIO[k] });
  const p = player.p;
  let maxHp = PLAYER.maxHp;

  bus.on('story:perks', (perks) => {
    game.perks = perks;
    const nm = PLAYER.maxHp + perks.maxHpBonus; game.maxHp = nm;
    if (nm > maxHp) game.hp = Math.min(nm, game.hp + (nm - maxHp)); // 最大HPが増えた分は回復
    maxHp = nm; game.hp = Math.min(game.hp, nm);
  });
  bus.on('story:chapter', ({ mods }) => { game.mods = { nightHunters: 0, ...mods }; });
  bus.on('story:sideDone', ({ hp, bio }) => { if (hp) heal(hp); if (bio) game.bio = Math.min(game.maxBio, game.bio + bio); interactables?.refresh(); });
  bus.on('story:ending', () => { game.status = 'won'; });
  bus.on('story:uv', () => interactables?.refresh());

  function teleport([x, y, z]) { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.peakY = y; p.mantle = null; }
  // チェックポイント: 目標が切り替わった時・UVゾーンに入った時（接地中のみ）。章の途中でも CONTINUE で戻れる
  let ready = false, lastCp = -99;
  function checkpoint() {
    if (!ready || game.status !== 'playing' || !p.grounded || p.mantle || game.time - lastCp < 15) return;
    lastCp = game.time; engine.setCheckpoint([p.x, p.y, p.z]);
  }
  bus.on('story:objective', () => setTimeout(checkpoint, 400));
  bus.on('safe:enter', checkpoint);
  bus.on('start', ({ fresh } = {}) => {
    ready = false;
    const r = engine.begin({ fresh: !!fresh });
    const st = engine.state;
    game.batteries = st.counters.batteries;
    pickups.restore(Object.keys(st.used).filter((k) => k.startsWith('bat')).map((k) => +k.slice(3)));
    if (r.restored) teleport(r.spawn);
    interactables?.refresh(); ready = true; lastCp = game.time;
  });
  return {
    engine, store,
    canContinue: () => { const s = store.load(); return !!s && !s.ended; },
    update(dt) { engine.update(dt, { pos: [p.x, p.y, p.z], zone: zones.zoneAt(p.x, p.z, p.y), night: game.phase === 'night', escort: escort?.ctx || null }); },
  };
}
