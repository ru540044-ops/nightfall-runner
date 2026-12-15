import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, advanceTo, defend, fakeStorage } from './helpers.mjs';
import { locate } from '../../src/world/story-layout.js';

const spawns = (s) => { const a = []; s.bus.on('story:spawn', (d) => a.push(d)); return a; };

test('護衛: 目標開始で escort が出現し、到着で完了、完了時に clear が流れる', () => {
  const s = setup(), sp = spawns(s); s.story.begin({ fresh: true }); advanceTo(s, 4, { faction: 'sky' });
  s.bus.emit('log:found', { id: 'res_saka_1' }); s.bus.emit('interact', { id: 'npc_mira', kind: 'talk' });
  assert.match(s.story.snapshot().objective.text, /護衛/);
  const esc = sp.find((d) => d.kind === 'escort'); assert.ok(esc && esc.route === 'alley_escort' && esc.objective === 'escort');
  s.story.update(0.1, { pos: [0, 0, 0], zone: -1, escort: { arrived: false, label: '1/3  HP 80' } });
  assert.equal(s.story.snapshot().objective.progress, '1/3  HP 80');
  s.story.update(0.1, { pos: [0, 0, 0], zone: -1, escort: { arrived: true } });
  assert.match(s.story.snapshot().objective.text, /ジン/);
  assert.ok(sp.some((d) => d.kind === 'clear' && d.objective === 'escort'));
});
test('護衛ルートは地上の通りに引かれ、終点は倉庫', async () => {
  const { ROUTES, POINTS } = await import('../../src/world/story-layout.js');
  for (const [x, y] of ROUTES.alley_escort) assert.equal(y, 0);
  assert.deepEqual(ROUTES.alley_escort.at(-1), POINTS.depot);
  assert.deepEqual(ROUTES.alley_escort[0], POINTS.esc_a);
});
test('防衛戦: 昼は始まらず、夜に3波が順に出て、撃破で進み完了する', () => {
  const s = setup(), sp = spawns(s); s.story.begin({ fresh: true }); advanceTo(s, 5);
  const here = { pos: locate('defend_pt'), zone: -1 };
  s.story.update(10, { ...here, night: false });
  assert.equal(sp.filter((d) => d.kind === 'wave').length, 0, '昼は出ない');
  s.bus.emit('phase', { phase: 'night' });
  s.story.update(6, { ...here, night: true });
  assert.equal(sp.filter((d) => d.kind === 'wave').length, 1); assert.match(s.story.snapshot().objective.progress, /WAVE 1\/3/);
  s.story.update(10, { ...here, night: true });
  assert.equal(sp.filter((d) => d.kind === 'wave').length, 1, '撃破するまで次の波は出ない');
  for (let i = 0; i < 5; i++) s.bus.emit('enemy:killed', { type: 'biter' });
  s.story.update(0.1, { ...here, night: true }); s.story.update(7, { ...here, night: true });
  assert.equal(sp.filter((d) => d.kind === 'wave').length, 2); assert.match(s.story.snapshot().objective.progress, /WAVE 2\/3/);
  for (let i = 0; i < 6; i++) s.bus.emit('enemy:killed', { type: 'runner' });
  s.story.update(0.1, { ...here, night: true }); s.story.update(7, { ...here, night: true });
  assert.equal(sp.filter((d) => d.kind === 'wave').length, 3);
  for (let i = 0; i < 4; i++) s.bus.emit('enemy:killed', { type: 'hunter' });
  s.story.update(0.1, { ...here, night: true });
  assert.match(s.story.snapshot().objective.text, /夜を越える|生き延び|長い夜/); assert.equal(s.st().chapter, 5);
});
test('防衛戦: 遠く離れていると波は始まらず、朝になると進行中の波はやり直し', () => {
  const s = setup(), sp = spawns(s); s.story.begin({ fresh: true }); advanceTo(s, 5); s.bus.emit('phase', { phase: 'night' });
  s.story.update(30, { pos: [200, 0, 200], zone: -1, night: true });
  assert.equal(sp.filter((d) => d.kind === 'wave').length, 0);
  const here = { pos: locate('defend_pt'), zone: -1 };
  s.story.update(6, { ...here, night: true }); assert.equal(sp.filter((d) => d.kind === 'wave').length, 1);
  s.bus.emit('phase', { phase: 'day' }); s.story.update(1, { ...here, night: false });
  s.bus.emit('phase', { phase: 'night' }); s.story.update(4, { ...here, night: true });
  assert.equal(sp.filter((d) => d.kind === 'wave').length, 2, '朝を挟むと同じ波がもう一度出る');
});
test('ボス: 第6章でボスが出現し、倒すと最終選択へ進む。復元時も再出現する', () => {
  const st = fakeStorage();
  let s = setup(st), sp = spawns(s); s.story.begin({ fresh: true }); advanceTo(s, 6);
  s.bus.emit('safe:enter', { zone: 2 }); for (let i = 0; i < 20; i++) s.story.update(1, { pos: [38, 20, -30], zone: 2 });
  assert.match(s.story.snapshot().objective.text, /アルファ/);
  const boss = sp.find((d) => d.kind === 'boss'); assert.deepEqual(boss.at, [28, 20, -36]);
  s = setup(st); sp = spawns(s); s.story.begin({ fresh: false });
  assert.ok(sp.some((d) => d.kind === 'boss'), '復元でもボスが再出現');
  s.bus.emit('enemy:killed', { type: 'hunter' }); assert.match(s.story.snapshot().objective.text, /アルファ/, 'ハンターでは倒せない');
  s.bus.emit('enemy:killed', { type: 'boss' });
  assert.equal(s.story.snapshot().objective.choice, 'final');
  assert.ok(sp.some((d) => d.kind === 'clear' && d.objective === 'boss'));
});
test('チェックポイント: 保存され、CONTINUE で復元位置になり、章が変わると消える', () => {
  const st = fakeStorage();
  let s = setup(st); s.story.begin({ fresh: true }); s.story.setCheckpoint([1.234, 20, -3.456]);
  assert.deepEqual(s.st().cp, [1.23, 20, -3.46]);
  s = setup(st); const r = s.story.begin({ fresh: false });
  assert.equal(r.restored, true); assert.deepEqual(r.spawn, [1.23, 20, -3.46]);
  advanceTo(s, 2); assert.equal(s.st().cp, null);
  s = setup(fakeStorage()); s.story.begin({ fresh: true }); assert.equal(s.st().cp, null);
});
test('旧セーブ（cp なし）も読み込める', () => {
  const st = fakeStorage(); const s0 = setup(st); s0.story.begin({ fresh: true });
  const raw = JSON.parse(st.getItem('nightfall.save.v1')); delete raw.cp; st.setItem('nightfall.save.v1', JSON.stringify(raw));
  const s = setup(st); const r = s.story.begin({ fresh: false }); assert.equal(r.restored, true); assert.deepEqual(r.spawn, [12, 18, -30]);
});
