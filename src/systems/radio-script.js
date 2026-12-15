import { bus } from '../core/events.js';
import { game } from '../core/state.js';
import { pickRadio } from '../story/radio.js';

// 無線プレイヤー: キーを台本(story/radio.js)で解決し、キューして順に流す。緊急(urgent)は割り込み
const URGENT = new Set(['sys.chase', 'sys.chaseUp', 'sys.lowBio', 'sys.dead']);
export function createRadio(show, getCtx) {
  let queue = [], playing = false, timer = 0, lastSafe = -99;
  function pump() {
    const l = queue.shift();
    if (!l) { playing = false; return; }
    playing = true; show(l[1], l[0]);
    timer = setTimeout(pump, 700 + l[1].length * 28 + 3600);
  }
  function play(key) {
    const lines = pickRadio(key, getCtx());
    if (!lines) return;
    if (URGENT.has(key)) { clearTimeout(timer); queue = []; playing = false; }
    if (queue.length > 6) queue.length = 6;
    queue.push(...lines);
    if (!playing) pump();
  }
  const on = (n, fn) => bus.on(n, (d) => game.status === 'playing' || game.status === 'paused' || n === 'dead' ? fn(d) : 0);
  bus.on('story:radio', ({ key }) => play(key));
  on('phase', ({ phase }) => play(phase === 'night' ? 'sys.night' : 'sys.day'));
  on('chaseStart', () => play('sys.chase')); on('chaseUp', () => play('sys.chaseUp'));
  on('safe:enter', () => { if (game.time - lastSafe > 45) { lastSafe = game.time; play('sys.safe'); } });
  on('radio:key', ({ key }) => play('sys.' + key));
  on('story:sideOffer', () => play('side.new')); on('story:uv', () => play('uv.on'));
  on('dead', () => play('sys.dead'));
  return { play };
}
