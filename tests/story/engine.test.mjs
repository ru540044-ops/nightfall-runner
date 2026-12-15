import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, advanceTo, stand, defend } from './helpers.mjs';

test('新規ゲームは第1章から始まり、目標が順に進む', () => {
  const s = setup(); s.story.begin({ fresh: true });
  assert.equal(s.st().chapter, 1);
  assert.equal(s.story.snapshot().objective.progress, '0/3');
  s.bus.emit('pickup', { index: 0 }); s.bus.emit('pickup', { index: 1 });
  assert.equal(s.story.snapshot().objective.progress, '2/3');
  s.bus.emit('pickup', { index: 2 });
  assert.match(s.story.snapshot().objective.text, /UVゾーン/);
  s.bus.emit('safe:enter', { zone: 1 });
  assert.match(s.story.snapshot().objective.text, /夜を越える/);
  s.bus.emit('phase', { phase: 'night' }); assert.equal(s.st().chapter, 1);
  s.bus.emit('phase', { phase: 'day' }); assert.equal(s.st().chapter, 2);
});
test('夜の途中でも夜を越える目標は朝で完了する', () => {
  const s = setup(); s.story.begin({ fresh: true });
  s.bus.emit('phase', { phase: 'night' });
  for (let i = 0; i < 3; i++) s.bus.emit('pickup', { index: i });
  s.bus.emit('safe:enter', { zone: 0 }); s.bus.emit('phase', { phase: 'day' });
  assert.equal(s.st().chapter, 2);
});
test('全6章を通して進行でき、勢力ごとに第4章の目標が変わる', () => {
  for (const [faction, re] of [['sky', /ミラ/], ['iron', /ゲン/], ['none', /UV発電機/]]) {
    const s = setup(); s.story.begin({ fresh: true }); advanceTo(s, 4, { faction });
    assert.equal(s.st().chapter, 4); assert.equal(s.st().flags.faction, faction);
    s.bus.emit('log:found', { id: 'res_saka_1' });
    assert.match(s.story.snapshot().objective.text, re);
  }
});
test('選択ダイアログは選択肢が開き、選ぶまで章は進まない', () => {
  const s = setup(); s.story.begin({ fresh: true }); advanceTo(s, 3);
  s.bus.emit('interact', { id: 'npc_gen', kind: 'talk' }); s.bus.emit('interact', { id: 'uv_a', kind: 'uv' });
  assert.ok(s.log.some(([n, d]) => n === 'story:choice' && d.id === 'faction'));
  assert.equal(s.st().chapter, 3);
  assert.equal(s.story.choose('jin', 'spare'), false, '別の選択肢は無効');
  assert.equal(s.story.choose('faction', 'iron'), true);
  assert.equal(s.st().chapter, 4);
});
test('第5章の第3目標は kana の選択で変わる', () => {
  for (const [kana, re] of [['save', /通信塔/], ['data', /研究データ/]]) {
    const s = setup(); s.story.begin({ fresh: true }); advanceTo(s, 5); defend(s);
    s.bus.emit('phase', { phase: 'night' }); s.bus.emit('phase', { phase: 'day' });
    s.story.choose('kana', kana);
    assert.match(s.story.snapshot().objective.text, re);
  }
});
test('最終選択: 解放は発電機3基未満で選べず、起動は勢力で結末が変わる', () => {
  let s = setup(); s.story.begin({ fresh: true }); advanceTo(s, 7, { gens: 1 });
  assert.equal(s.story.choose('final', 'release'), false);
  assert.equal(s.story.choose('final', 'activate'), true);
  assert.equal(s.st().ended, 'sky_dawn');
  s = setup(); s.story.begin({ fresh: true }); advanceTo(s, 7, { faction: 'none', gens: 1 });
  assert.equal(s.story.choose('final', 'activate'), false, '勢力なしは起動不可');
  assert.equal(s.story.choose('final', 'destroy'), true); assert.equal(s.st().ended, 'lone_runner');
});
test('隠しエンディング: 発電機3基 + カナ救出 + ジン見逃し + 解放', () => {
  const s = setup(); s.story.begin({ fresh: true }); advanceTo(s, 7, { gens: 4, faction: 'none' });
  assert.equal(s.story.choose('final', 'release'), true);
  assert.equal(s.st().ended, 'shared_dawn');
});
test('サイド依頼: 解禁→受注→達成→報酬と支援', () => {
  const s = setup(); s.story.begin({ fresh: true });
  assert.equal(s.story.acceptSide('supply_roof'), false, '第1章では未解禁');
  advanceTo(s, 2);
  assert.ok(s.story.snapshot().sideOffers.some((o) => o.id === 'supply_roof'));
  assert.equal(s.story.acceptSide('supply_roof'), true);
  for (const id of ['sup_1', 'sup_2', 'sup_3']) s.bus.emit('interact', { id, kind: 'supply' });
  assert.ok(s.st().side.done.supply_roof);
  const hit = s.log.find(([n, d]) => n === 'story:sideDone' && d.id === 'supply_roof'); assert.equal(hit[1].hp, 20);
  assert.equal(s.st().counters.supplies, 3);
  s.story.acceptSide('runner_cull');
  for (let i = 0; i < 3; i++) s.bus.emit('enemy:killed', { type: 'runner' });
  assert.ok(s.story.perks().staminaRegen > 1);
});
test('サイド依頼は同時3件まで、勢力専用は勢力でのみ解禁', () => {
  const s = setup(); s.story.begin({ fresh: true }); advanceTo(s, 4, { faction: 'sky' });
  const offers = s.story.snapshot().sideOffers.map((o) => o.id);
  assert.ok(offers.includes('sky_cargo')); assert.ok(!offers.includes('iron_patrol'));
  assert.ok(s.story.acceptSide('uv_a') && s.story.acceptSide('uv_b') && s.story.acceptSide('night_watch'));
  assert.equal(s.story.acceptSide('uv_c'), false);
});
test('発電機の操作は gens を増やし、同じ発電機は二重加算しない', () => {
  const s = setup(); s.story.begin({ fresh: true });
  s.bus.emit('interact', { id: 'uv_a', kind: 'uv' }); s.bus.emit('interact', { id: 'uv_a', kind: 'uv' });
  assert.equal(s.st().counters.gens, 1);
});
test('勢力の支援(perks)が選択に応じて変わる', () => {
  const s = setup(); s.story.begin({ fresh: true }); advanceTo(s, 4, { faction: 'iron' });
  const p = s.story.perks(); assert.equal(p.meleeDmg, 1.5); assert.equal(p.maxHpBonus, 25);
});
test('目標に無関係な NPC との会話は挨拶の無線になる', () => {
  const s = setup(); s.story.begin({ fresh: true }); s.log.length = 0;
  s.bus.emit('interact', { id: 'npc_mira', kind: 'talk' });
  assert.ok(s.log.some(([n, d]) => n === 'story:radio' && d.key === 'talk.npc_mira'));
});
test('ログは一度だけ解放される', () => {
  const s = setup(); s.story.begin({ fresh: true }); s.log.length = 0;
  s.bus.emit('log:found', { id: 'dia_first' }); s.bus.emit('log:found', { id: 'dia_first' });
  assert.equal(s.log.filter(([n]) => n === 'story:log').length, 1);
});
