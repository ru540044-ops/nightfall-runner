import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPAWN, TIERS, WEAPON_KEY, typeOf, tierOfType, defineTiers, isUnlocked, pickTier, pickSpawnPoint, pickAgent, planBossReward, normalizeSave, hpPercent } from '../addons/admin-boss-data.js';
import { createCongrats } from '../addons/admin-boss-ui.js';
import { readFileSync } from 'node:fs';
const weapon = JSON.parse(readFileSync(new URL('../addons/admin-boss-weapon.json', import.meta.url), 'utf8'));
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('4 階級: 強さが順に上がる。ライネル（体力 500・攻撃 90）との関係', () => {
  assert.deepEqual(TIERS.map((t) => t.id), ['petit', 'normal', 'full', 'head']);
  for (let i = 1; i < TIERS.length; i++) { assert.ok(TIERS[i].hp > TIERS[i - 1].hp); assert.ok(TIERS[i].dmg > TIERS[i - 1].dmg); assert.ok(TIERS[i].size > TIERS[i - 1].size); }
  assert.ok(TIERS[0].hp < 500 && TIERS[0].dmg < 90, 'プチはライネルより弱い');
  assert.equal(TIERS[3].hp, 1500, 'ヘッドの体力はライネルの 3 倍');
  assert.equal(new Set(TIERS.map((t) => typeOf(t))).size, 4);
  assert.equal(tierOfType('adm_full').id, 'full'); assert.equal(tierOfType('walker'), null);
});
test('敵の表に 4 体を登録する（元の表は壊さない）', () => {
  const Ne = { walker: { hp: 3 } }; defineTiers(Ne);
  assert.equal(Ne.walker.hp, 3); assert.equal(Object.keys(Ne).length, 5);
  for (const t of TIERS) { const e = Ne[typeOf(t)]; assert.equal(e.hp, t.hp); assert.equal(e.dmg, t.dmg); assert.ok(e.__nrAdmin && e.night > 1); assert.equal(e.eye.length, 3); }
});
test('解放: 前の階級を倒すと次が出る', () => {
  assert.equal(isUnlocked(0, {}), true); assert.equal(isUnlocked(1, {}), false);
  assert.equal(isUnlocked(1, { petit: 1 }), true); assert.equal(isUnlocked(3, { petit: 1, normal: 1 }), false); assert.equal(isUnlocked(3, { petit: 1, normal: 1, full: 2 }), true);
});
test('次に出す階級: 未討伐の最も低い階級。全部倒したあとは抽選。待機中は出さない', () => {
  assert.equal(pickTier({}, {}, 0), 0);
  assert.equal(pickTier({ petit: 1 }, {}, 0), 1);
  assert.equal(pickTier({ petit: 1, normal: 1, full: 1 }, {}, 0), 3);
  assert.equal(pickTier({ petit: 1 }, { normal: 100 }, 50), 0, '普通は待機中なので、討伐済みのプチを繰り返し出す');
  assert.equal(pickTier({ petit: 1 }, { normal: 100, petit: 100 }, 50), -1, '全部待機中なら出さない');
  const all = { petit: 1, normal: 1, full: 1, head: 1 };
  assert.equal(pickTier(all, {}, 0, () => 0), 0); assert.equal(pickTier(all, {}, 0, () => 0.999), 3);
  assert.equal(pickTier(all, { petit: 99, normal: 99, full: 99, head: 99 }, 0), -1);
});
test('出現位置: 同じ高さの足場・壁に埋まらない・距離の範囲・安全地帯は避ける', () => {
  const player = { x: 0, y: 5, z: 0 }, solids = [{ x: -100, X: 100, z: -100, Z: 100, Y: 5 }, { x: -100, X: 100, z: 300, Z: 400, Y: 5 }];
  const pt = pickSpawnPoint({ solids, player, solid: () => false, rnd: seq(0.1, 0.5) });
  assert.ok(pt); const d = Math.hypot(pt.x, pt.z); assert.ok(d >= SPAWN.minR && d <= SPAWN.maxR, `距離 ${d}`); assert.equal(pt.y, 5);
  assert.equal(pickSpawnPoint({ solids, player, solid: () => true }), null, '壁の中ばかりなら出さない');
  assert.equal(pickSpawnPoint({ solids, player, solid: () => false, safeAt: () => true }), null, '安全地帯には出さない');
  assert.equal(pickSpawnPoint({ solids: [{ x: -100, X: 100, z: -100, Z: 100, Y: 12 }], player, solid: () => false }), null, '高さが違う足場には出さない');
  assert.equal(pickSpawnPoint({ solids: [{ x: -100, X: 100, z: -100, Z: 100, Y: 5, soft: true }], player, solid: () => false }), null, '柔らかいものの上には出さない');
});
test('変身させる敵: 遠くの歩き回る敵。ボス・夜の敵・追跡中・死亡・管理者は選ばない', () => {
  const ag = (x, o = {}) => ({ p: { x, z: 0 }, roam: 1, type: 'walker', ...o });
  const list = [ag(10), ag(90), ag(200, { boss: true }), ag(190, { night: true }), ag(180, { hunt: true }), ag(170, { dead: true }), ag(160, { type: 'adm_petit' }), ag(150, { roam: null }), ag(140, { mutant: true })];
  assert.equal(pickAgent(list, { x: 0, z: 0 }), list[1]);
  assert.equal(pickAgent([], { x: 0, z: 0 }), null);
});
test('報酬: 階級が上ほど強い武器。ヘッドの初回は固有武器を必ず渡す', () => {
  const pools = { 5: ['a5'], 6: ['a6'], 7: ['a7'] };
  const petit = planBossReward(TIERS[0], pools, { rnd: () => 0.9 }); assert.deepEqual(petit.weapons, [{ tier: 5, type: 'a5' }]); assert.equal(petit.screws, 150);
  const petitUp = planBossReward(TIERS[0], pools, { rnd: () => 0 }); assert.equal(petitUp.weapons[0].tier, 6);
  const head = planBossReward(TIERS[3], pools, { first: true, rnd: () => 0.9 }); assert.ok(head.weapons.some((w) => w.type === WEAPON_KEY && w.tier === 8)); assert.ok(head.weapons.some((w) => w.tier === 7));
  assert.ok(!planBossReward(TIERS[3], pools, { first: false, rnd: () => 0.9 }).weapons.some((w) => w.type === WEAPON_KEY), '2 回目以降は確率');
  assert.ok(planBossReward(TIERS[3], pools, { first: false, rnd: () => 0 }).weapons.some((w) => w.type === WEAPON_KEY));
  for (let i = 1; i < TIERS.length; i++) assert.ok(TIERS[i].reward.screws > TIERS[i - 1].reward.screws);
  assert.deepEqual(planBossReward(TIERS[1], { 5: [], 6: [], 7: [] }, {}).weapons, [], '武器の候補が無くても落ちない');
});
test('固有武器: 階級 8 で通常の抽選に出ない。威力は既存の最強クラスより少し上', () => {
  assert.equal(weapon.length, 1); const w = weapon[0]; assert.equal(w.key, WEAPON_KEY); assert.equal(w.tier, 8); assert.ok(!w.opts.admin, '管理サイト限定の印は付けない');
  const dps = w.dmg / w.cool, soul = 10 / 0.28; assert.ok(dps > soul && dps < soul * 1.6, `秒間 ${dps.toFixed(1)}`);
  assert.ok(w.dur > 0 && /^[a-z][a-z0-9]*$/.test(w.key));
});
test('保存データ: 壊れた値でも落ちない・称号は討伐数から補う', () => {
  assert.deepEqual(normalizeSave(null), { killed: { petit: 0, normal: 0, full: 0, head: 0 }, titles: [] });
  assert.equal(normalizeSave('{{').titles.length, 0);
  const s = normalizeSave({ killed: { petit: 2, head: -4, full: 'x' }, titles: ['nope'] }); assert.equal(s.killed.petit, 2); assert.equal(s.killed.head, 0); assert.deepEqual(s.titles, ['petit']);
  assert.equal(hpPercent(50, 200), 25); assert.equal(hpPercent(-1, 10), 0); assert.equal(hpPercent(5, 0), 0); assert.equal(hpPercent(99, 10), 100);
});
test('おめでとう表示: 称号と報酬の文・時間で消える・部品を片付ける', async () => {
  const mk = () => { const o = { children: [], classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, contains(c) { return this.s.has(c); } }, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, remove() { o.removed = true; }, append(...n) { o.children.push(...n); } }; return o; };
  const doc = { createElement: () => mk(), head: mk(), body: mk() };
  const c = createCongrats({ doc, ms: 20 }); c.show({ title: 'プチ管理者を倒した者', name: 'プチ管理者', lines: ['ネジ +150', '【ちょい強い】鉄棒'] });
  assert.ok(c.shown); assert.match(c.el.innerHTML, /おめでとう！/); assert.match(c.el.innerHTML, /称号「プチ管理者を倒した者」/); assert.match(c.el.innerHTML, /ネジ \+150/);
  assert.equal(c.el.attrs.role, 'status');
  c.show({ title: '', name: '<b>x</b>', lines: [] }); assert.ok(!/称号/.test(c.el.innerHTML)); assert.ok(!/<b>x/.test(c.el.innerHTML), '名前は無害化する');
  await new Promise((r) => setTimeout(r, 40)); assert.ok(!c.shown);
  c.dispose(); assert.ok(c.el.removed);
});
