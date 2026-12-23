import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, originAllowed, accept, ADMIN_ORIGINS } from '../addons/admin-bridge-core.js';
import { SPEC } from '../addons/tuning.js';

const m = (o) => ({ nr: 'admin', id: 1, ...o });
const ADM = ADMIN_ORIGINS[0];

test('送り元: 管理サイトだけ許可。ローカルは ?nrdebug のときだけ', () => {
  assert.equal(originAllowed(ADM), true);
  assert.equal(originAllowed('https://evil.example.com'), false);
  assert.equal(originAllowed('https://nightfall-admin.ru540044.workers.dev.evil.com'), false);
  assert.equal(originAllowed('http://127.0.0.1:8800'), false);
  assert.equal(originAllowed('http://127.0.0.1:8800', { debug: true }), true);
  assert.equal(originAllowed('http://localhost.evil.com', { debug: true }), false);
  assert.equal(originAllowed(undefined), false);
});
test('受信: 埋め込まれていて、親から来て、許可 URL のときだけ受ける', () => {
  const parent = {}, win = { parent };
  assert.equal(accept({ source: parent, origin: ADM }, { win }), true);
  assert.equal(accept({ source: {}, origin: ADM }, { win }), false, '親以外は拒否');
  assert.equal(accept({ source: parent, origin: 'https://x.com' }, { win }), false);
  const top = {}; top.parent = top;
  assert.equal(accept({ source: top, origin: ADM }, { win: top }), false, '埋め込まれていないゲームは何も受けない');
});
test('形式が違う・知らない命令は拒否', () => {
  for (const x of [null, 'x', {}, { nr: 'other', cmd: 'ping' }, m({ cmd: 5 }), m({ cmd: 'eval', code: '1' }), m({ cmd: '__proto__' })]) assert.equal(validate(x, SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'ping' }), SPEC).ok, true);
});
test('set: SPEC にある調整値だけ、範囲内に丸める', () => {
  const r = validate(m({ cmd: 'set', key: 'run', value: 999 }), SPEC); assert.equal(r.ok, true); assert.equal(r.cmd.value, SPEC.find((s) => s[0] === 'run')[3]);
  assert.equal(validate(m({ cmd: 'set', key: 'constructor', value: 1 }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'set', key: 'run', value: 'abc' }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'set', key: 'run', value: NaN }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'set', key: 'run', value: Infinity }), SPEC).ok, false);
});
test('cheat: 値の範囲と名前の形式', () => {
  assert.equal(validate(m({ cmd: 'cheat', what: 'level', value: 500 }), SPEC).cmd.value, 50);
  assert.equal(validate(m({ cmd: 'cheat', what: 'level', value: 0 }), SPEC).cmd.value, 1);
  assert.equal(validate(m({ cmd: 'cheat', what: 'screws', value: 1e12 }), SPEC).cmd.value, 1000000);
  assert.equal(validate(m({ cmd: 'cheat', what: 'weapon', value: 'dragon' }), SPEC).cmd.value, 'dragon');
  assert.equal(validate(m({ cmd: 'cheat', what: 'weapon', value: '../x;alert(1)' }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'cheat', what: 'wipe' }), SPEC).ok, false, 'セーブ消去などは受け付けない');
  assert.equal(validate(m({ cmd: 'cheat', what: 'hour', value: 30 }), SPEC).cmd.value, 24);
  assert.equal(validate(m({ cmd: 'cheat', what: 'heal' }), SPEC).ok, true);
});
test('spawn / warp / time', () => {
  assert.deepEqual(validate(m({ cmd: 'spawn', kind: 'walker', n: 99 }), SPEC).cmd, { type: 'spawn', kind: 'walker', n: 10 });
  assert.equal(validate(m({ cmd: 'spawn', kind: '<script>' }), SPEC).ok, false);
  assert.deepEqual(validate(m({ cmd: 'warp', to: 'start' }), SPEC).cmd, { type: 'warp', to: 'start' });
  assert.equal(validate(m({ cmd: 'warp', x: 1e9, z: 0 }), SPEC).cmd.x, 5700);
  assert.deepEqual(validate(m({ cmd: 'world', to: 'jp' }), SPEC).cmd, { type: 'world', to: 'jp' }); assert.equal(validate(m({ cmd: 'world', to: 'mars' }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'warp', x: 'a', z: 0 }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'time', scale: 10 }), SPEC).cmd.scale, 3);
  assert.equal(validate(m({ cmd: 'time', scale: 0 }), SPEC).cmd.scale, 0.25);
  assert.equal(validate(m({ cmd: 'time' }), SPEC).ok, false);
  assert.equal(validate(m({ cmd: 'time', step: true }), SPEC).cmd.step, true);
});
test('deep: 地下へ / 地上へ', () => {
  assert.deepEqual(validate(m({ cmd: 'deep', on: true }), SPEC).cmd, { type: 'deep', on: true });
  assert.deepEqual(validate(m({ cmd: 'deep' }), SPEC).cmd, { type: 'deep', on: false });
});

test('攻撃アニメ: 番号 0〜119 の整数だけ。範囲外は丸める、数字でなければ拒否', () => {
  assert.deepEqual(validate(m({ cmd: 'anim', index: 7 }), SPEC).cmd, { type: 'anim', index: 7 });
  assert.equal(validate(m({ cmd: 'anim', index: 999 }), SPEC).cmd.index, 119);
  assert.equal(validate(m({ cmd: 'anim', index: -5 }), SPEC).cmd.index, 0);
  assert.equal(validate(m({ cmd: 'anim', index: 3.6 }), SPEC).cmd.index, 4);
  for (const index of ['x', null, undefined, NaN]) assert.equal(validate(m({ cmd: 'anim', index }), SPEC).ok, false);
});
test('欠損表現: normal / soft / off だけ', () => {
  for (const mode of ['normal', 'soft', 'off']) assert.deepEqual(validate(m({ cmd: 'gore', mode }), SPEC).cmd, { type: 'gore', mode });
  for (const mode of ['x', 5, null, undefined]) assert.equal(validate(m({ cmd: 'gore', mode }), SPEC).ok, false);
});
test('縄: チートで縄を増やせる（1〜20 本）。近くの敵を縛る命令もある', () => {
  assert.deepEqual(validate(m({ cmd: 'cheat', what: 'rope', value: 5 }), SPEC).cmd, { type: 'cheat', what: 'rope', value: 5 });
  assert.equal(validate(m({ cmd: 'cheat', what: 'rope', value: 99 }), SPEC).cmd.value, 20);
  assert.equal(validate(m({ cmd: 'cheat', what: 'rope', value: 'x' }), SPEC).ok, false);
  assert.deepEqual(validate(m({ cmd: 'bind' }), SPEC).cmd, { type: 'bind' });
});
test('HP: 数字・割合・最大 HP のボーナス。範囲の外は丸め、数字以外は拒否', () => {
  assert.deepEqual(validate(m({ cmd: 'cheat', what: 'hp', value: 250 }), SPEC).cmd, { type: 'cheat', what: 'hp', value: 250 });
  assert.equal(validate(m({ cmd: 'cheat', what: 'hp', value: 0 }), SPEC).cmd.value, 1);
  assert.equal(validate(m({ cmd: 'cheat', what: 'hp', value: 9e9 }), SPEC).cmd.value, 100000);
  assert.equal(validate(m({ cmd: 'cheat', what: 'hppct', value: 150 }), SPEC).cmd.value, 100);
  assert.deepEqual(validate(m({ cmd: 'cheat', what: 'hpmax', value: 2000 }), SPEC).cmd, { type: 'cheat', what: 'hpmax', value: 2000 });
  assert.equal(validate(m({ cmd: 'cheat', what: 'hpmax', value: -5 }), SPEC).cmd.value, 0);
  for (const what of ['hp', 'hppct', 'hpmax']) for (const value of ['x', null, undefined, NaN]) assert.equal(validate(m({ cmd: 'cheat', what, value }), SPEC).ok, false);
});

test('yen と home の命令: 範囲の外・形の違いは断る', async () => {
  const { validate: v } = await import('../addons/admin-bridge-core.js');
  const ok = (m) => v({ nr: 'admin', ...m }), good = [{ cmd: 'yen', add: 1 }, { cmd: 'yen', add: 99999999999 }, { cmd: 'yen', set: 0 }, { cmd: 'yen', set: 99999999999 }, { cmd: 'home', go: true }, { cmd: 'home', tier: 's' }, { cmd: 'home', tier: 'm' }, { cmd: 'home', tier: 'l' }, { cmd: 'home', tier: 'tower' }, { cmd: 'home', tier: 'shelter' }, { cmd: 'home', tier: 'secure' }];
  for (const m of good) assert.equal(ok(m).ok, true, JSON.stringify(m));
  const bad = [{ cmd: 'yen' }, { cmd: 'yen', add: '5' }, { cmd: 'yen', add: NaN }, { cmd: 'yen', set: '0' }, { cmd: 'home' }, { cmd: 'home', tier: 'xl' }, { cmd: 'home', tier: 5 }, { cmd: 'home', tier: '__proto__' }, { cmd: 'home', tier: 'castle' }];
  for (const x of bad) assert.equal(ok(x).ok, false, JSON.stringify(x));
  // ほかの命令（ネジなど）と同じく、範囲の外の数は範囲の中へ丸める（足す額は 1 以上、999,999,999 以下）
  assert.equal(ok({ cmd: 'yen', add: 0 }).cmd.add, 1); assert.equal(ok({ cmd: 'yen', add: -50 }).cmd.add, 1); assert.equal(ok({ cmd: 'yen', add: 5e9 }).cmd.add, 5e9); assert.equal(ok({ cmd: 'yen', add: 5e12 }).cmd.add, 99999999999);
  assert.equal(ok({ cmd: 'yen', set: -1 }).cmd.set, 0); assert.equal(ok({ cmd: 'yen', set: 5e12 }).cmd.set, 99999999999);
});
