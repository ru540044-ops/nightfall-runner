// ゲーム側のライブ設定: 管理サイトから届く値を安全に受け取り、倍率を返す
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVE_BOUNDS, LYNEL_RUSH_SEC, sanitizeLive, createLive } from '../addons/live-config.js';
import { LIVE_RANGE, LIVE_DEFAULT } from '../../../backend/shared/live-config.js';
import { createScaler } from '../addons/level-scale.js';

const NOW = 1_800_000_000_000, H = 3600_000;
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('ゲームの範囲は管理サイト（backend/shared）と同じ', () => {
  assert.deepEqual(LIVE_BOUNDS, LIVE_RANGE);
  assert.deepEqual(Object.keys(LIVE_BOUNDS).sort(), Object.keys(LIVE_DEFAULT).sort());
});
test('届いた値を丸める。変な値や null は既定に戻す', () => {
  assert.deepEqual(sanitizeLive(null).mul, { enemy: 1, drop: 1, exp: 1, screws: 1 });
  assert.deepEqual(sanitizeLive('x').events, []);
  const s = sanitizeLive({ mul: { enemy: 99, drop: -1, exp: 'a', screws: 2 }, lynelRush: 1,
    events: [{ id: 'a', kind: 'k', title: 'T', ends_at: NOW + H }, { bad: 1 }, { id: 'b', title: 5, ends_at: 'x' }] });
  assert.equal(s.mul.enemy, LIVE_RANGE.enemy[1]);
  assert.equal(s.mul.drop, LIVE_RANGE.drop[0]);
  assert.equal(s.mul.exp, 1);
  assert.equal(s.mul.screws, 2);
  assert.equal(s.lynelRush, true);
  assert.deepEqual(s.events.map((e) => e.id), ['a']);   // 形が合わないものは捨てる
});
test('倍率を返す。届く前・サーバー無応答のときは 1 倍', () => {
  const live = createLive({ G: { toast() {} }, storage: mem(), now: () => NOW });
  assert.equal(live.mul('exp'), 1);
  assert.equal(live.mul('nope'), 1);
  assert.equal(live.lynelRespawn(600), 600);
  live.set({ mul: { exp: 2, enemy: 1.5, drop: 1, screws: 3 }, lynelRush: true, events: [] });
  assert.equal(live.mul('exp'), 2);
  assert.equal(live.lynelRespawn(600), LYNEL_RUSH_SEC);
  live.set(null);   // BAN 中・設定なし
  assert.equal(live.mul('exp'), 1);
});
test('ネジの上乗せ: 増えた分にだけ倍率をかける', () => {
  let scrap = 100; const gained = [];
  const G = { toast() {}, gear: { data: () => ({ scrap }), gain: (v) => { gained.push(v); scrap += v; } } };
  const live = createLive({ G, storage: mem(), now: () => NOW });
  live.loot(() => { scrap += 10; });
  assert.deepEqual(gained, []);                        // 1 倍なら何もしない
  live.set({ mul: { screws: 3, enemy: 1, drop: 1, exp: 1 }, events: [] });
  live.loot(() => { scrap += 10; });
  assert.deepEqual(gained, [20]);                      // +10 に対して +20（合計 3 倍）
  live.loot(() => {});                                 // 増えなければ上乗せなし
  assert.deepEqual(gained, [20]);
  live.set({ mul: { screws: 0.5, enemy: 1, drop: 1, exp: 1 }, events: [] });
  live.loot(() => { scrap += 10; });
  assert.deepEqual(gained, [20]);                      // 1 未満は減らさない（元の仕様を壊さない）
});
test('経験値は整数で、最低 1', () => {
  const live = createLive({ G: { toast() {} }, storage: mem(), now: () => NOW });
  assert.equal(live.exp(12), 12);
  live.set({ mul: { exp: 1.5, enemy: 1, drop: 1, screws: 1 }, events: [] });
  assert.equal(live.exp(12), 18);
  live.set({ mul: { exp: 0.5, enemy: 1, drop: 1, screws: 1 }, events: [] });
  assert.equal(live.exp(1), 1);
});
test('ドロップ率は元の確率に倍率をかける', () => {
  const live = createLive({ G: { toast() {} }, storage: mem(), now: () => NOW });
  assert.equal(live.drop(0.2), 0.2);
  live.set({ mul: { drop: 2, enemy: 1, exp: 1, screws: 1 }, events: [] });
  assert.equal(live.drop(0.2), 0.4);
});
test('新しいイベントは 1 回だけ画面に知らせる', () => {
  const msgs = []; const G = { toast: (m) => msgs.push(m) };
  const live = createLive({ G, storage: mem(), now: () => NOW });
  const ev = { id: 'a', kind: 'screws2', title: 'ネジ 2 倍', ends_at: NOW + 2 * H };
  const s = { mul: { screws: 2, enemy: 1, drop: 1, exp: 1 }, events: [ev] };
  live.set(s); live.set(s); live.set(s);
  assert.equal(msgs.length, 1);
  assert.match(msgs[0], /ネジ 2 倍/);
  assert.match(msgs[0], /2 時間/);
  live.set({ ...s, events: [ev, { ...ev, id: 'b', title: '経験値 2 倍' }] });
  assert.equal(msgs.length, 2);
});
test('端末に控えた値を起動直後に使う（期限が切れたイベントは外す）', () => {
  const st = mem();
  const a = createLive({ G: { toast() {} }, storage: st, now: () => NOW });
  a.set({ mul: { exp: 2, enemy: 1, drop: 1, screws: 1 }, events: [{ id: 'a', kind: 'k', title: 'T', ends_at: NOW + H }] });
  const b = createLive({ G: { toast() {} }, storage: st, now: () => NOW });
  assert.equal(b.mul('exp'), 2);
  const c = createLive({ G: { toast() {} }, storage: st, now: () => NOW + 2 * H });   // 2 時間後
  assert.equal(c.mul('exp'), 1);                       // イベント終了後は、控えた倍率も使わない
  assert.deepEqual(c.events(), []);
  const bad = mem(); bad.setItem('nr-live', '{not json');
  assert.equal(createLive({ G: { toast() {} }, storage: bad, now: () => NOW }).mul('exp'), 1);
});
test('敵の強さはレベル倍率に上乗せされ、戻すと元に戻る', () => {
  const sc = createScaler(), table = { walker: { hp: 3, dmg: 25 } }, agents = [{ hp: 3, full: 3 }];
  sc.sync(table, agents, 1, 1);
  assert.equal(table.walker.hp, 3);
  sc.sync(table, agents, 1, 2);
  assert.equal(table.walker.hp, 6);
  assert.equal(table.walker.dmg, 50);
  assert.equal(agents[0].hp, 6);
  sc.sync(table, agents, 1, 1);
  assert.equal(table.walker.hp, 3);
  assert.equal(agents[0].hp, 3);
  assert.equal(sc.sync(table, agents, 1, 1), false);   // 変わらなければ何もしない
});
