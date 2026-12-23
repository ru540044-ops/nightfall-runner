import test from 'node:test';
import assert from 'node:assert/strict';
import { RUINS, SIZE, POP } from '../addons/ruin-list.js';
import { DAY, RAID_CHANCE, RENT, RUIN_KEY, createRuins } from '../addons/ruin-core.js';

const mem = (o = {}) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => { o[k] = String(v); }, removeItem: (k) => { delete o[k]; }, o });
const make = (o = {}) => { const log = []; const R = createRuins({ storage: o.storage || mem(), random: o.random || (() => 0.99), on: (e, id, v) => log.push([e, id, v]) }); return { R, log }; };
const clear = (R, id) => { for (let k = 0; k < SIZE[RUINS.find((r) => r.id === id).rank].need; k++) R.kill(id, false); R.kill(id, true); };

test('表: 10 か所。銀行 3・大 1・中 4・小 5。名前と id は重ならない', () => {
  assert.equal(RUINS.length, 10); assert.equal(RUINS.filter((r) => r.bank).length, 3); assert.equal(new Set(RUINS.map((r) => r.id)).size, 10); assert.equal(new Set(RUINS.map((r) => r.name)).size, 10);
  assert.deepEqual(['S', 'M', 'L'].map((k) => RUINS.filter((r) => r.rank === k).length), [5, 4, 1]);
  for (const r of RUINS) { assert.ok(r.cls === 'ruin' && r.pop === 0 && r.about.length > 15); if (r.bank) assert.ok(r.vault && r.posts.some((p) => p[4] === 1)); }
});

test('倒す: 決まった数のあと、大きい敵を倒すと取り返す。途中の数は残る', () => {
  const st = mem(), { R, log } = make({ storage: st }); assert.equal(R.stage('church'), 0); assert.equal(R.left('church'), 12); assert.equal(R.phase('church'), 'nest');
  R.kill('church', true); assert.equal(R.left('church'), 11, '早く出会った大きい敵も 1 体に数えるだけ'); for (let k = 0; k < 4; k++) R.kill('church', false); assert.equal(R.left('church'), 7);
  assert.equal(make({ storage: st }).R.left('church'), 7, '読み直しても残る'); for (let k = 0; k < 7; k++) R.kill('church', false); assert.equal(R.phase('church'), 'big'); assert.equal(R.left('church'), 0); R.kill('church', false); assert.equal(R.stage('church'), 0, '小さい敵では終わらない');
  R.kill('church', true); assert.equal(R.stage('church'), 1); assert.equal(R.pop('church'), POP[1]); assert.deepEqual(log.filter((q) => q[0] === 'taken'), [['taken', 'church', SIZE.S]]); R.kill('church', true); assert.equal(log.filter((q) => q[0] === 'taken').length, 1); assert.equal(R.kill('nowhere', true), false);
});

test('育つ: 1 日で暮らし、さらに 2 日で町。住人が増える', () => {
  const { R, log } = make(); clear(R, 'dorm'); const day = () => { for (let k = 0; k < 10; k++) R.tick(DAY / 10); };
  day(); assert.equal(R.stage('dorm'), 2); assert.equal(R.pop('dorm'), 14); day(); assert.equal(R.stage('dorm'), 2); day(); assert.equal(R.stage('dorm'), 3); assert.equal(R.pop('dorm'), 24); day(); assert.equal(R.stage('dorm'), 3);
  assert.deepEqual(log.filter((q) => q[0] === 'grown').map((q) => q[2]), [2, 3]); assert.equal(R.stage('church'), 0, 'ほかの跡地は変わらない');
});

test('家賃: 1 日ごと、段階に合わせて。1 か所 500 円まで', () => {
  const { R, log } = make(); clear(R, 'dorm'); clear(R, 'bankhq'); for (let k = 0; k < 4; k++) R.tick(DAY); const rent = log.filter((q) => q[0] === 'rent').map((q) => q[2]);
  assert.deepEqual(rent, [RENT[1] * 2, RENT[2] * 2, RENT[2] * 2, RENT[3] * 2].map((v, k) => (k === 0 ? rent[0] : v))); assert.equal(Math.max(...RENT), 500); assert.equal(rent.at(-1), 1000); assert.equal(make().log.length, 0);
});

test('夜の襲撃: 取り返した町だけ。守るとお礼、守れないと住人が少し減って次の日に戻る。町は無くならない', () => {
  const a = make({ random: () => 0 }); a.R.night(true); assert.equal(a.R.raid, null, '取り返した町が無ければ来ない'); clear(a.R, 'church'); clear(a.R, 'dorm'); a.R.night(false); a.R.night(true, 'dorm'); assert.equal(a.R.raid.id, 'dorm', '近い町が選ばれる'); assert.equal(a.R.raid.left, SIZE.S.raid);
  a.R.night(true); assert.equal(a.log.filter((q) => q[0] === 'raid').length, 1, '1 晩に 1 回'); for (let k = 0; k < SIZE.S.raid; k++) a.R.kill('dorm', false); assert.equal(a.R.raid, null); assert.equal(a.log.filter((q) => q[0] === 'held').length, 1);
  a.R.night(false); a.R.night(true, 'dorm'); a.R.night(false); assert.equal(a.log.filter((q) => q[0] === 'lost').length, 1); assert.equal(a.R.stage('dorm'), 1); assert.equal(a.R.pop('dorm'), 4); a.R.tick(DAY); assert.equal(a.R.pop('dorm'), 14, '次の日に戻る');
  const b = make({ random: () => RAID_CHANCE + 0.01 }); clear(b.R, 'dorm'); b.R.night(false); b.R.night(true); assert.equal(b.R.raid, null, '毎晩は来ない');
  const far = make({ random: () => 0 }); clear(far.R, 'dorm'); far.R.night(false); far.R.night(true, null); assert.equal(far.R.raid, null, '近くに町が無い夜は来ない（遠くて守れないから）');
  const c = make({ random: () => 0 }); clear(c.R, 'dorm'); c.R.night(true); assert.equal(c.R.raid, null, '夜の途中で始めても、その晩は来ない');
});

test('保存: 壊れた値でも始まる。はじめから・命令で戻せる', () => {
  for (const v of ['', '{', 'null', '[]', '5', '{"r":{"dorm":{"k":"x","s":99,"d":-4},"zz":{"s":3}}}', '{"r":{"dorm":null}}']) { const { R } = make({ storage: mem({ [RUIN_KEY]: v }) }); for (const r of RUINS) { assert.ok(R.stage(r.id) >= 0 && R.stage(r.id) <= 3); assert.ok(R.left(r.id) >= 0); } }
  const st = mem(), { R, log } = make({ storage: st }); assert.equal(R.set('dorm', 3), 3); assert.equal(make({ storage: st }).R.stage('dorm'), 3); assert.equal(R.set('dorm', 0), 0); assert.equal(R.left('dorm'), 12); assert.equal(R.set('nope', 1), null); assert.equal(R.set('dorm', 9), 3); R.wipe(); assert.equal(R.stage('dorm'), 0); assert.ok(log.some((q) => q[0] === 'set'));
  assert.equal(R.takeVault('bankhq'), false, '取り返す前は開かない'); clear(R, 'bankhq'); assert.equal(R.takeVault('bankhq'), true); assert.equal(R.takeVault('bankhq'), false, '1 回だけ'); assert.equal(make({ storage: st }).R.takeVault('bankhq'), false); clear(R, 'dorm'); assert.equal(R.takeVault('dorm'), false, '銀行だけ');
});
